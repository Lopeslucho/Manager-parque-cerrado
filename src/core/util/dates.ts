/** Fechas ISO 'YYYY-MM-DD' en UTC, sin horario ni zonas. */
const DAY = 86_400_000;
const toMs = (d: string): number => Date.parse(d + 'T00:00:00Z');
const fromMs = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
export const addDays = (d: string, n: number): string => fromMs(toMs(d) + n * DAY);
export const diffDays = (a: string, b: string): number => Math.round((toMs(b) - toMs(a)) / DAY); // b - a
export const weekday = (d: string): number => new Date(toMs(d)).getUTCDay(); // 0 domingo
export const isMonday = (d: string): boolean => weekday(d) === 1;
export const mondayOf = (d: string): string => addDays(d, -((weekday(d) + 6) % 7));
export const yearOf = (d: string): number => Number(d.slice(0, 4));
export const monthOf = (d: string): number => Number(d.slice(5, 7));
export const dayOf = (d: string): number => Number(d.slice(8, 10));
export const isMonthStart = (d: string): boolean => d.endsWith('-01');
export const ageAt = (birth: string, d: string): number => {
  const y = yearOf(d) - yearOf(birth);
  return d.slice(5) < birth.slice(5) ? y - 1 : y;
};
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const fechaCorta = (d: string): string => `${dayOf(d)} ${MESES[monthOf(d) - 1]!.slice(0, 3)}`;
export const fechaLarga = (d: string): string => `${DIAS[weekday(d)]} ${dayOf(d)} de ${MESES[monthOf(d) - 1]} de ${yearOf(d)}`;
export const mesLargo = (m: number): string => MESES[m - 1]!;
export const rangoFechas = (a: string, b: string): string =>
  monthOf(a) === monthOf(b) ? `${dayOf(a)}-${dayOf(b)} ${MESES[monthOf(a) - 1]!.slice(0, 3)}` : `${fechaCorta(a)} - ${fechaCorta(b)}`;
