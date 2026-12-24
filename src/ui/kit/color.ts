/** Color de equipo con contraste garantizado. Todo se calcula en OKLab para no cambiar el tono al aclarar u oscurecer. */
export interface Rgb { r: number; g: number; b: number } // 0-1
interface Lch { l: number; c: number; h: number }

export const hexToRgb = (hex: string): Rgb => {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = Number.parseInt(h.slice(0, 6) || '888888', 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
};
const byte = (v: number): string => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
export const rgbToHex = ({ r, g, b }: Rgb): string => `#${byte(r)}${byte(g)}${byte(b)}`;

const lin = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055);

const toLch = (hex: string): Lch => {
  const c = hexToRgb(hex), r = lin(c.r), g = lin(c.g), b = lin(c.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: L, c: Math.hypot(A, B), h: Math.atan2(B, A) };
};
const fromLch = ({ l: L, c, h }: Lch): Rgb => {
  const A = c * Math.cos(h), B = c * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  };
};
const inGamut = (c: Rgb): boolean => c.r >= -0.002 && c.r <= 1.002 && c.g >= -0.002 && c.g <= 1.002 && c.b >= -0.002 && c.b <= 1.002;
/** hex con esa luminosidad, bajando croma sólo lo necesario para entrar en sRGB */
const lchToHex = (v: Lch): string => {
  let c = v.c, out = fromLch(v);
  for (let i = 0; i < 24 && !inGamut(out); i++) { c *= 0.92; out = fromLch({ ...v, c }); }
  return rgbToHex(out);
};

export const luminance = (hex: string): number => {
  const c = hexToRgb(hex);
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
};
export const contrast = (a: string, b: string): number => {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Aclara u oscurece hasta llegar al contraste pedido sobre `on`, manteniendo el tono. */
export const ensureContrast = (hex: string, on: string, min: number): string => {
  if (contrast(hex, on) >= min) return hex;
  const base = toLch(hex), up = luminance(on) < 0.18;
  let best = hex;
  for (let i = 1; i <= 60; i++) {
    const l = up ? base.l + (1 - base.l) * (i / 60) : base.l * (1 - i / 60);
    best = lchToHex({ ...base, l });
    if (contrast(best, on) >= min) return best;
  }
  return up ? '#f1f2ef' : '#17191b';
};
export const mix = (a: string, b: string, t: number): string => {
  const x = hexToRgb(a), y = hexToRgb(b);
  return rgbToHex({ r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t });
};
/** tinta o blanco, el que se lea: nunca menos de 4,5:1 */
export const onColor = (fill: string): string => {
  const w = contrast('#ffffff', fill);
  return w >= 4.5 || w >= contrast('#0f1011', fill) ? '#ffffff' : '#0f1011';
};
export const alpha = (hex: string, a: number): string => `${rgbToHex(hexToRgb(hex))}${byte(a)}`;
/** diferencia perceptual aproximada (OKLab ×100) */
export const deltaE = (a: string, b: string): number => {
  const x = toLch(a), y = toLch(b);
  const ax = x.c * Math.cos(x.h), bx = x.c * Math.sin(x.h), ay = y.c * Math.cos(y.h), by = y.c * Math.sin(y.h);
  return Math.hypot(x.l - y.l, ax - ay, bx - by) * 100;
};

export const ASF = ['#0f1011', '#17191b', '#1f2224', '#2a2e31'] as const;
export const PAPEL = '#efece4';
export const TINTA = '#17191b';

export interface TeamColors { primary: string; secondary: string; accent: string; text?: string }
export interface TeamTheme {
  equipo: string; equipoTexto: string; sobreEquipo: string; equipo2: string; sobreEquipo2: string; equipoPapel: string; equipoSuave: string; equipoHover: string;
}
/**
 * `equipo` sirve de relleno (≥ 3:1 sobre asfalto), `equipoTexto` de texto y trazos finos (≥ 4,5:1),
 * `equipoPapel` de texto sobre papel claro (≥ 4,5:1).
 */
export const teamTheme = (c: TeamColors): TeamTheme => {
  // Un primario casi negro se vuelve gris apagado al aclararlo: ahí manda el segundo color del equipo
  const oscuro = contrast(c.primary, ASF[1]) < 1.35, base = oscuro ? ([c.secondary, c.accent].find((x) => contrast(x, ASF[1]) >= 2.4) ?? c.primary) : c.primary;
  const equipo = ensureContrast(base, ASF[1], 3);
  let segundo = oscuro ? c.primary : c.secondary;
  if (deltaE(segundo, equipo) < 18) segundo = c.accent;
  if (deltaE(segundo, equipo) < 18) segundo = '#f1f2ef';
  const equipo2 = ensureContrast(segundo, ASF[1], 3);
  const sobreEquipo = onColor(equipo);
  return {
    equipo, equipoTexto: ensureContrast(base, ASF[2], 5), sobreEquipo, equipo2, sobreEquipo2: onColor(equipo2),
    equipoPapel: ensureContrast(oscuro ? c.primary : base, PAPEL, 4.6), equipoSuave: mix(ASF[1], equipo, 0.16),
    equipoHover: mix(equipo, sobreEquipo === '#ffffff' ? '#ffffff' : '#0f1011', 0.12),
  };
};
export const themeVars = (c: TeamColors): Record<string, string> => {
  const t = teamTheme(c);
  return {
    '--equipo': t.equipo, '--equipo-texto': t.equipoTexto, '--sobre-equipo': t.sobreEquipo, '--equipo-2': t.equipo2, '--sobre-equipo-2': t.sobreEquipo2,
    '--equipo-papel': t.equipoPapel, '--equipo-suave': t.equipoSuave, '--equipo-hover': t.equipoHover, '--equipo-crudo': c.primary,
  };
};
export const applyTheme = (c: TeamColors | null, el: HTMLElement = document.documentElement): void => {
  for (const [k, v] of Object.entries(themeVars(c ?? NEUTRO))) el.style.setProperty(k, v);
};
/** Sin equipo (menú): blanco tiza, como la pintura de la pista. */
export const NEUTRO: TeamColors = { primary: '#e9e7df', secondary: '#7c8488', accent: '#abb1b3' };
export const TYRE_COLOR: Record<'S' | 'M' | 'H' | 'I' | 'W', string> = { S: '#ff3b30', M: '#ffd12e', H: '#f1f2ef', I: '#38c96b', W: '#3f8cff' };
