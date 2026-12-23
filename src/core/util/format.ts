/** Formato para mostrar, en español. */
export const dinero = (m: number, d?: number): string => {
  const a = Math.abs(m), s = m < 0 ? '-' : '';
  if (a >= 1000) return `${s}US$ ${(a / 1000).toFixed(2).replace('.', ',')} MM`;
  if (a >= 1) return `${s}US$ ${a.toFixed(d ?? (a >= 100 ? 0 : 1)).replace('.', ',')} M`;
  return `${s}US$ ${Math.round(a * 1000)} mil`;
};
/** 83.456 -> 1:23.456 */
export const tiempo = (t: number, dec = 3): string => {
  if (!isFinite(t) || t <= 0) return '–';
  const f = 10 ** dec, total = Math.round(t * f), m = Math.floor(total / (60 * f)), s = (total - m * 60 * f) / f;
  return m > 0 ? `${m}:${s.toFixed(dec).padStart(dec + 3, '0')}` : s.toFixed(dec);
};
export const tiempoCarrera = (t: number): string => {
  const h = Math.floor(t / 3600), r = t - h * 3600;
  return h > 0 ? `${h}:${String(Math.floor(r / 60)).padStart(2, '0')}:${(r % 60).toFixed(3).padStart(6, '0')}` : tiempo(t);
};
export const diferencia = (g: number, dec = 3): string => (g < 0 ? `+${-g} v` : `+${g.toFixed(dec)}`);
export const pct = (v: number, d = 0): string => `${(v * 100).toFixed(d).replace('.', ',')} %`;
export const num = (v: number, d = 0): string => v.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const ordinal = (p: number): string => `${p}.º`;
export const signo = (v: number, d = 0): string => `${v > 0 ? '+' : ''}${v.toFixed(d).replace('.', ',')}`;
