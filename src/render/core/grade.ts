/** Revelado final: exposición, curva fílmica AgX con mirada de transmisión (más contraste y color), viñeta, desenfoque radial y gotas. */
import { Color, Uniform, Vector2, type WebGLRenderer } from 'three';
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing';
const F = /* glsl */ `
uniform float uExp, uVig, uSat, uCon, uGrain, uTime, uBlur; uniform vec3 uTint; uniform vec2 uFocus;
vec3 agxC(vec3 x){ vec3 a = x*x, b = a*a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + .4298 * a + .1191 * x - .00232; }
vec3 agx(vec3 c){
  const mat3 r2 = mat3(vec3(.6274, .0691, .0164), vec3(.3293, .9195, .0880), vec3(.0433, .0113, .8956)); const mat3 r709 = mat3(vec3(1.6605, -.1246, -.0182), vec3(-.5876, 1.1329, -.1006), vec3(-.0728, -.0083, 1.1187));
  const mat3 A = mat3(vec3(.856627153315983, .137318972929847, .11189821299995), vec3(.0951212405381588, .761241990602591, .0767994186031903), vec3(.0482516061458583, .101439036467562, .811302368396859)); const mat3 B = mat3(vec3(1.1271005818144368, -.1413297634984383, -.14132976349843826), vec3(-.11060664309660323, 1.157823702216272, -.11060664309660294), vec3(-.016493938717834573, -.016493938717834257, 1.2519364065950405));
  c = A * (r2 * c); c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); c = agxC(c);
  float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, 0.), vec3(uCon)); l = pow(max(l, 0.), uCon); c = max(vec3(0.), l + (c - l) * uSat);
  c = pow(max(B * c, 0.), vec3(2.2)); return clamp(r709 * c, 0., 1.); }
float g1(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void mainImage(const in vec4 i, const in vec2 uv, out vec4 o){ vec3 c = i.rgb;
  if (uBlur > .001){ vec2 d = (uv - uFocus); float r = dot(d, d); vec2 st = d * uBlur * smoothstep(.02, .5, r) * .055; float j = g1(gl_FragCoord.xy); vec3 s = c; for (int k = 1; k < 9; k++) s += texture2D(inputBuffer, uv - st * (float(k) - j)).rgb; c = s / 9.; }
  c *= uExp * uTint; vec2 q = uv - .5; q.x *= aspect * .62; c *= 1. - uVig * smoothstep(.12, .75, dot(q, q) * 1.6); c = agx(c); c += (g1(gl_FragCoord.xy * .37 + fract(uTime)) - .5) * uGrain; o = vec4(c, 1.); }`;
export class GradeEffect extends Effect {
  constructor() { super('Revelado', F, { blendFunction: BlendFunction.SRC, attributes: EffectAttribute.CONVOLUTION, uniforms: new Map<string, Uniform>([['uExp', new Uniform(1)], ['uVig', new Uniform(0.22)], ['uSat', new Uniform(1.12)], ['uCon', new Uniform(2.2)], ['uGrain', new Uniform(0.012)], ['uTime', new Uniform(0)], ['uBlur', new Uniform(0)], ['uTint', new Uniform(new Color(0.96, 1, 1.07))], ['uFocus', new Uniform(new Vector2(0.5, 0.5))]]) }); }
  u(k: string): Uniform { return this.uniforms.get(k)!; }
  override update(_r: WebGLRenderer, _i: unknown, dt?: number): void { const t = this.u('uTime'); t.value = ((t.value as number) + (dt ?? 0.016)) % 10; }
}
