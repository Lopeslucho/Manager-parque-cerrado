/**
 * Motor de dibujo: renderer, tamaño, niveles, resolución dinámica, posproceso y pérdida de contexto.
 * No sabe nada de autos ni de circuitos: dibuja `scene` con `camera`.
 */
import { type Color, HalfFloatType, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three';
import { BloomEffect, DepthOfFieldEffect, EffectComposer, EffectPass, KernelSize, RenderPass, SMAAEffect, SMAAPreset } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { GradeEffect } from './grade';
import { detectQuality, QUALITIES, SPEC, type Quality, type QualitySpec } from './quality';
import { patchShaderChunks } from './sun';

export interface EngineOptions { quality?: Quality | 'auto'; /** conservar el dibujo para capturas */ keepBuffer?: boolean; /** tope de resolución dinámica: false la apaga */ dynamic?: boolean }
export interface RenderStats { calls: number; triangles: number; textures: number; geometries: number; programs: number; width: number; height: number; quality: Quality; ratio: number }

export class RenderEngine {
  readonly renderer: WebGLRenderer; readonly scene = new Scene(); readonly camera = new PerspectiveCamera(35, 1.78, 0.3, 9000); readonly grade = new GradeEffect();
  quality: Quality; spec: QualitySpec; private composer!: EffectComposer; private ao: { enabled: boolean; configuration: Record<string, unknown>; setQualityMode(m: string): void; setSize(w: number, h: number): void } | null = null; private dof: DepthOfFieldEffect | null = null; private bloom: BloomEffect | null = null;
  private w = 1; private h = 1; ratio = 1; private auto: boolean; private slow = 0; private fast = 0; private ema = 16; private last = 0; private lost = false; private wait = 2;
  /** avisa cuando cambia el nivel (también solo, por tiempos) */
  onQuality: ((q: Quality) => void) | null = null; onLost: ((lost: boolean) => void) | null = null;
  stats: RenderStats;
  constructor(readonly canvas: HTMLCanvasElement, private o: EngineOptions = {}) {
    patchShaderChunks(); this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: !!o.keepBuffer }); const r = this.renderer;
    r.outputColorSpace = SRGBColorSpace; r.toneMapping = NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.info.autoReset = false; this.auto = !o.quality || o.quality === 'auto'; this.quality = this.auto ? detectQuality(r) : (o.quality as Quality); this.spec = SPEC[this.quality];
    canvas.addEventListener('webglcontextlost', this.lose); canvas.addEventListener('webglcontextrestored', this.back); this.stats = { calls: 0, triangles: 0, textures: 0, geometries: 0, programs: 0, width: 0, height: 0, quality: this.quality, ratio: 1 }; this.build();
  }
  private lose = (e: Event): void => { e.preventDefault(); this.lost = true; this.onLost?.(true); };
  private back = (): void => { this.lost = false; this.build(); this.onLost?.(false); };
  private build(): void {
    this.composer?.dispose(); const q = this.spec, r = this.renderer; const c = (this.composer = new EffectComposer(r, { frameBufferType: HalfFloatType, multisampling: Math.min(q.msaa, r.capabilities.maxSamples) })); this.ao = null; this.dof = null; this.bloom = null; c.addPass(new RenderPass(this.scene, this.camera));
    if (q.ao !== 'no') { const a = new N8AOPostPass(this.scene, this.camera, 16, 16) as unknown as NonNullable<RenderEngine['ao']>; Object.assign(a.configuration, { aoRadius: 2.2, distanceFalloff: 1, intensity: 2.6, gammaCorrection: false, halfRes: q.ao === 'media', transparencyAware: false, screenSpaceRadius: false }); a.setQualityMode(q.ao === 'alta' ? 'High' : 'Medium'); c.addPass(a as never); this.ao = a; }
    if (q.dof) { this.dof = new DepthOfFieldEffect(this.camera, { bokehScale: 0, resolutionScale: 0.5 }); const p = new EffectPass(this.camera, this.dof); p.enabled = false; this.dofPass = p; c.addPass(p); } else this.dofPass = null;
    if (q.bloom) { this.bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 4.2, luminanceSmoothing: 1.2, intensity: 0.55, radius: 0.72, kernelSize: KernelSize.MEDIUM }); c.addPass(new EffectPass(this.camera, this.bloom)); }
    c.addPass(new EffectPass(this.camera, this.grade)); if (q.smaa) c.addPass(new EffectPass(this.camera, new SMAAEffect({ preset: SMAAPreset.HIGH })));
    this.ratio = Math.min(q.ratio, Math.max(1, window.devicePixelRatio || 1)); this.apply();
  }
  private dofPass: EffectPass | null = null;
  setQuality(q: Quality | 'auto'): void { this.auto = q === 'auto'; const n = q === 'auto' ? detectQuality(this.renderer) : q; if (n === this.quality) return; this.quality = n; this.spec = SPEC[n]; this.build(); this.onQuality?.(n); }
  /** umbral de brillo relativo a la exposición: de día sólo florecen reflejos y luces */
  setLook(exposure: number, bloomAt: number, blur = 0, vignette = 0.22, tint?: Color): void { if (tint) (this.grade.u('uTint').value as Color).copy(tint); this.grade.u('uExp').value = exposure; this.grade.u('uBlur').value = blur; this.grade.u('uVig').value = vignette; if (this.bloom) this.bloom.luminanceMaterial.threshold = bloomAt / Math.max(1e-3, exposure); }
  setFocus(dist: number, aperture: number): void { if (!this.dof || !this.dofPass) return; this.dofPass.enabled = aperture > 0.02; this.dof.bokehScale = aperture * 5; this.dof.cocMaterial.worldFocusDistance = dist; this.dof.cocMaterial.worldFocusRange = Math.max(1.5, dist * 0.35); }
  resize(w: number, h: number): void { this.w = Math.max(1, Math.round(w)); this.h = Math.max(1, Math.round(h)); this.apply(); }
  private apply(): void { this.renderer.setPixelRatio(this.ratio); this.composer.setSize(this.w, this.h, false); this.camera.aspect = this.w / this.h; this.camera.updateProjectionMatrix(); this.stats.ratio = this.ratio; }
  get pixelHeight(): number { return this.h * this.ratio; }
  get aspect(): number { return this.w / this.h; }
  render(dt: number): void {
    if (this.lost) return; const r = this.renderer; r.info.reset(); this.composer.render(dt); const i = r.info; Object.assign(this.stats, { calls: i.render.calls, triangles: i.render.triangles, textures: i.memory.textures, geometries: i.memory.geometries, programs: i.programs?.length ?? 0, width: Math.round(this.w * this.ratio), height: Math.round(this.h * this.ratio), quality: this.quality });
    if (this.o.dynamic !== false) this.pace();
  }
  /** resolución dinámica: baja rápido, sube despacio; si ni con el piso alcanza, baja un nivel (sólo en automático) */
  private pace(): void {
    const n = performance.now(), d = n - this.last; this.last = n; if (d > 400 || d <= 0) return; this.ema += (d - this.ema) * 0.05; const s = this.spec, top = Math.min(s.ratio, Math.max(1, window.devicePixelRatio || 1)); this.wait -= d / 1000; if (this.wait > 0) return;
    if (this.ema > 21) { this.fast = 0; this.slow += d; if (this.slow > 1200) { this.slow = 0; this.wait = 2; if (this.ratio > s.ratioMin + 0.02) { this.ratio = Math.max(s.ratioMin, this.ratio * 0.87); this.apply(); } else if (this.auto && this.ema > 27) { const k = QUALITIES.indexOf(this.quality); if (k > 0) { this.quality = QUALITIES[k - 1]!; this.spec = SPEC[this.quality]; this.build(); this.onQuality?.(this.quality); this.wait = 5; } } } }
    else if (this.ema < 14) { this.slow = 0; this.fast += d; if (this.fast > 6000 && this.ratio < top - 0.02) { this.fast = 0; this.wait = 3; this.ratio = Math.min(top, this.ratio * 1.1); this.apply(); } } else this.slow = this.fast = 0;
  }
  dispose(): void { this.canvas.removeEventListener('webglcontextlost', this.lose); this.canvas.removeEventListener('webglcontextrestored', this.back); this.composer.dispose(); this.renderer.dispose(); }
}
