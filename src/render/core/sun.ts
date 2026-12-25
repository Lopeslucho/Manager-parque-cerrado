/**
 * Sol: posición real por fecha, hora local y lugar; color por transmitancia de la atmósfera; sombras en cascada con foco en lo que mira la cámara.
 * Se apoya en SunLight de three (atlas único). El shader elige la cascada por contención y no por profundidad:
 * así un teleobjetivo a 300 m tiene sombras tan nítidas como una cámara a bordo.
 */
import { Color, Frustum, LightShadow, Matrix4, OrthographicCamera, ShaderChunk, Vector3, Vector4, type Camera } from 'three';
import { SunLight } from 'three/addons/lights/SunLight.js';

export const CASCADES = 3;
let patched = false;
/** Cambia dos trozos de shader comunes: cascadas de SunLight y niebla con el color real del cielo en cada dirección. Idempotente. */
export function patchShaderChunks(): void {
  if (patched) return; patched = true;
  const C = ShaderChunk as unknown as Record<string, string>; let s = C.shadowmap_pars_fragment!;
  s = s.replace('#define SUN_LIGHT_CASCADES 2', `#define SUN_LIGHT_CASCADES ${CASCADES}`);
  const a = s.indexOf('vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition'), b = s.indexOf('return shadow;', a); if (a < 0 || b < 0) throw new Error('three cambió getSunShadow: revisar core/sun.ts');
  s = s.slice(0, a) + /* glsl */ `
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES; float shadow = 0.0, rem = 1.0;
			for ( int i = 0; i < SUN_LIGHT_CASCADES; i ++ ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ]; // x texel en m, y margen, z cuadro del atlas en x, w en y
				vec4 wp = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias * cascade.x, 1.0 );
				vec4 sc = sunShadowMatrix[ cascadeOffset + i ] * wp; vec2 q = sc.xy * 2.0 - cascade.zw; vec2 e = min( q, 1.0 - q ); float m = min( e.x, e.y ) - cascade.y;
				if ( m <= 0.0 || sc.z >= 1.0 || sc.z <= 0.0 ) continue;
				float w = i == SUN_LIGHT_CASCADES - 1 ? smoothstep( 0.0, 0.12, m ) : smoothstep( 0.0, 0.07, m );
				shadow += rem * w * getShadow( shadowMap, sunLightShadow.shadowMapSize, sunLightShadow.shadowIntensity, sunLightShadow.shadowBias, sunLightShadow.shadowRadius, sc ); rem *= 1.0 - w; if ( rem < 0.004 ) break;
			}
			shadow += rem;
			` + s.slice(b);
  C.shadowmap_pars_fragment = s;
  // Perspectiva aérea: exponencial, con el cielo como color. envMap es el PMREM cúbico del cielo.
  C.fog_fragment = /* glsl */ `
#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	vec3 fogTint = fogColor;
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM ) && defined( FOG_EXP2 )
		{ vec3 fd = transformDirectionByInverseViewMatrix( - normalize( vViewPosition ), viewMatrix ); fd.y = max( fd.y, 0.0 ) + 0.03; fogTint = textureLod( envMap, normalize( fd ), 3.0 ).rgb * fogColor; }
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogTint, fogFactor );
#endif
`;
}

const _m = new Matrix4(), _dir = new Vector3(), _up = new Vector3(), _c = new Vector3();
/** Cascadas en un atlas de 2×2: 0 = lo que mira la cámara, 1 = alrededores, 2 = paisaje. */
export class FocusShadow extends LightShadow {
  readonly isSunLightShadow = true;
  private cams = Array.from({ length: CASCADES }, () => new OrthographicCamera()); private mats = Array.from({ length: CASCADES }, () => new Matrix4()); private frs = Array.from({ length: CASCADES }, () => new Frustum());
  readonly _cascadeData = Array.from({ length: CASCADES }, () => new Vector4());
  readonly center = Array.from({ length: CASCADES }, () => new Vector3()); readonly radius_ = [24, 120, 700];
  /** alcance hacia el sol para que lo alto (tribunas, árboles) proyecte aunque quede fuera */
  reach = 320;
  constructor() {
    super(new OrthographicCamera(-5, 5, 5, -5, 0.5, 500)); const s = this as unknown as { _viewportCount: number; _frameExtents: { set(x: number, y: number): void }; _viewports: Vector4[] };
    s._viewportCount = CASCADES; s._frameExtents.set(2, 2); while (s._viewports.length < CASCADES) s._viewports.push(new Vector4());
  }
  getCamera(i = 0): OrthographicCamera { return this.cams[i]!; }
  getMatrix(i = 0): Matrix4 { return this.mats[i]!; }
  getFrustum(i = 0): Frustum { return this.frs[i]!; }
  /** foco: punto que se mira; vis = media altura visible (m) a esa distancia */
  fit(focus: Vector3, cam: Vector3, look: Vector3, vis: number): void {
    const q = (r: number): number => 2 ** (Math.ceil(Math.log2(r) * 2) / 2); const d = cam.distanceTo(focus);
    const r0 = q(Math.min(64, Math.max(11, vis * 2.4))); this.radius_[0] = r0; this.center[0]!.copy(focus);
    const r1 = q(Math.min(260, Math.max(90, r0 * 4.5))); this.radius_[1] = r1; this.center[1]!.copy(focus).lerp(cam, d > 1 ? Math.min(0.5, (r1 * 0.55) / d) : 0);
    this.radius_[2] = 900; this.center[2]!.copy(cam).addScaledVector(look, 560);
  }
  override updateMatrices(light: never): void {
    const inset = (Math.ceil(this.radius) + 1.5) / this.mapSize.x; _dir.setFromMatrixPosition((light as unknown as SunLight).matrixWorld).normalize(); _up.set(0, 1, 0); if (Math.abs(_dir.y) > 0.99) _up.set(0, 0, 1);
    _m.lookAt(_dir, _c.set(0, 0, 0), _up); const inv = _m.clone().transpose();
    for (let i = 0; i < CASCADES; i++) {
      const r = this.radius_[i]!, vp = (this as unknown as { _viewports: Vector4[] })._viewports[i]!, u = i % 2, v = i >> 1; vp.set(u, v, 1, 1); const texel = (2 * r) / this.mapSize.x;
      _c.copy(this.center[i]!).applyMatrix4(inv); _c.x = Math.round(_c.x / texel) * texel; _c.y = Math.round(_c.y / texel) * texel; _c.z = Math.round(_c.z / 4) * 4 + r + this.reach; _c.applyMatrix4(_m);
      const k = this.cams[i]!; k.position.copy(_c); k.quaternion.setFromRotationMatrix(_m); k.left = k.bottom = -r; k.right = k.top = r; k.near = 1; k.far = 2 * r + this.reach * 2; k.updateProjectionMatrix(); k.updateMatrixWorld();
      (this as unknown as { _updateMatrix(c: Camera, m: Matrix4, f: Frustum, v: Vector4): void })._updateMatrix(k, this.mats[i]!, this.frs[i]!, vp); this._cascadeData[i]!.set(texel, inset, u, v);
    }
  }
}
export function makeSun(mapSize: number, radius: number): { light: SunLight; shadow: FocusShadow } {
  patchShaderChunks(); const light = new SunLight(0xffffff, 1), shadow = new FocusShadow(); shadow.mapSize.set(mapSize, mapSize); shadow.radius = radius; shadow.bias = -0.00012; shadow.normalBias = 0.6 + radius * 0.75; /* en téxeles: tiene que cubrir el radio del filtro */
  light.shadow.dispose(); (light as unknown as { shadow: FocusShadow }).shadow = shadow; light.castShadow = true; return { light, shadow };
}

const RAD = Math.PI / 180;
/** Dirección al sol en ejes del mundo (x este, y arriba, z sur). utcMs = instante real. NOAA simplificado, error < 0,1°. */
export function sunDirection(utcMs: number, lat: number, lon: number, out = new Vector3()): Vector3 {
  const d = utcMs / 86400000 + 2440587.5 - 2451545, g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d, l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = (23.439 - 3.6e-7 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)); const gmst = ((((18.697374558 + 24.06570982441908 * d) % 24) + 24) % 24) * 15 * RAD, H = gmst + lon * RAD - ra, la = lat * RAD;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H)); // azimut desde el norte, horario
  return out.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
}
/** hora local del circuito → instante UTC */
export function localToUtc(year: number, month: number, day: number, minutes: number, tz: string): number {
  const guess = Date.UTC(year, month - 1, day, 0, minutes); try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); const p = Object.fromEntries(f.formatToParts(guess).map((x) => [x.type, +x.value])) as Record<string, number>;
    return guess - (Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!) - guess);
  } catch { return guess; }
}

/** transmitancia desde la superficie hacia el sol (misma atmósfera que core/sky.ts), sin disco parcial */
export function sunTransmittance(sinEl: number, haze: number, out = new Color()): Color {
  const R = 6360, H = 6460, y0 = R + 0.2, b = y0 * sinEl, disc = b * b - (y0 * y0 - R * R); if (disc > 0 && b < 0) { const t = -b - Math.sqrt(disc); if (t > 0) return out.setRGB(0, 0, 0); }
  const len = -b + Math.sqrt(b * b - (y0 * y0 - H * H)), n = 48; let r = 0, m = 0, o = 0; for (let i = 0; i < n; i++) { const t = (len * (i + 0.5)) / n, h = Math.sqrt(y0 * y0 + t * t + 2 * b * t) - R; r += Math.exp(-h / 8); m += Math.exp(-h / 1.2); o += Math.max(0, 1 - Math.abs(h - 25) / 15); }
  const k = len / n; r *= k; m *= k * 0.00444 * haze; o *= k; return out.setRGB(Math.exp(-(0.005802 * r + m + 0.00065 * o)), Math.exp(-(0.013558 * r + m + 0.001881 * o)), Math.exp(-(0.0331 * r + m + 0.000085 * o)));
}
