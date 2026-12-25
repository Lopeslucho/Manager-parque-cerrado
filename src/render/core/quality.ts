/** Niveles de calidad: qué se prende en cada uno y cómo se elige solo. */
import type { WebGLRenderer } from 'three';
export type Quality = 'baja' | 'media' | 'alta' | 'ultra';
export const QUALITIES: Quality[] = ['baja', 'media', 'alta', 'ultra'];
export interface QualitySpec {
  /** lado de cada cascada de sombra, px */ shadow: number; shadowRadius: number;
  /** tope de píxeles por píxel CSS y piso de la resolución dinámica */ ratio: number; ratioMin: number;
  msaa: number; ao: 'no' | 'media' | 'alta'; bloom: boolean; smaa: boolean; dof: boolean;
  sky: number; skySteps: number; skyPasses: number;
  aniso: number;
  /** alcance en m de la malla cercana de árboles y del público en 3D; densidad 0-1 de público, pasto y utilería */
  trees: number; crowd: number; density: number; grass: number;
  /** paso en m de la malla de pista y de barreras */ step: number;
  /** reflejo real del piso mojado: fracción de la resolución, 0 = sólo cielo */ mirror: number;
  /** luces de torre con sombra propia */ lights: number;
}
export const SPEC: Record<Quality, QualitySpec> = {
  baja: { shadow: 1024, shadowRadius: 1.4, ratio: 1, ratioMin: 0.6, msaa: 0, ao: 'no', bloom: false, smaa: true, dof: false, sky: 384, skySteps: 28, skyPasses: 6, aniso: 4, trees: 0, crowd: 60, density: 0.35, grass: 0, step: 4.5, mirror: 0, lights: 0 },
  media: { shadow: 1536, shadowRadius: 1.8, ratio: 1.25, ratioMin: 0.7, msaa: 0, ao: 'no', bloom: true, smaa: true, dof: false, sky: 512, skySteps: 36, skyPasses: 8, aniso: 8, trees: 60, crowd: 120, density: 0.65, grass: 0, step: 3, mirror: 0, lights: 0 },
  alta: { shadow: 2048, shadowRadius: 2.2, ratio: 1.5, ratioMin: 0.75, msaa: 4, ao: 'media', bloom: true, smaa: false, dof: false, sky: 768, skySteps: 48, skyPasses: 10, aniso: 16, trees: 120, crowd: 220, density: 1, grass: 45, step: 2.25, mirror: 0.5, lights: 1 },
  ultra: { shadow: 4096, shadowRadius: 2.6, ratio: 2, ratioMin: 1, msaa: 4, ao: 'alta', bloom: true, smaa: false, dof: true, sky: 1024, skySteps: 64, skyPasses: 14, aniso: 16, trees: 220, crowd: 400, density: 1, grass: 75, step: 1.5, mirror: 0.75, lights: 1 },
};
export function gpuName(r: WebGLRenderer): string { const gl = r.getContext(); const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''); }
/** Primera estimación por placa; el motor después corrige con los tiempos medidos. */
export function detectQuality(r: WebGLRenderer): Quality {
  const g = gpuName(r).toLowerCase(), mobile = /android|iphone|ipad|mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 2 && Math.min(screen.width, screen.height) < 820); const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) return 'baja';
  if (mobile) return /adreno \(tm\) (7[4-9]|8)|apple (a1[7-9]|a2|m\d)|immortalis|mali-g7[2-9]\d/.test(g) && mem >= 6 ? 'media' : 'baja';
  if (/rtx (30[7-9]|40[7-9]|50[6-9])|rx (69|79|90)\d\d|apple m\d (max|ultra|pro)|arc.*b5[78]0/.test(g)) return 'ultra';
  if (/rtx|gtx (1[06][678]0|2)|rx (5[67]|6|7|9)\d\d|radeon pro|apple m\d|arc|quadro/.test(g)) return 'alta';
  if (/intel|uhd|iris|vega|radeon\(tm\) graphics|mali|adreno/.test(g)) return /iris|xe|vega|780m|890m|arc/.test(g) ? 'media' : 'baja';
  return mem >= 8 ? 'alta' : 'media';
}
