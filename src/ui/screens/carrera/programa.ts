/** Programa de prácticas: las tandas que hace cada auto. Se arma en el fin de semana, se corre y se toca en vivo. Queda como plantilla para la próxima fecha. */
import type { RunProgram, SessionKey, TyreSet, TyreSetState } from '@core/types';

export interface Tanda { id: string; program: RunProgram; kind: TyreSet; laps: number }
export type Programa = [Tanda[], Tanda[]];
const LLAVE = 'pc-programa'; let n = 0;
export const tanda = (program: RunProgram, kind: TyreSet, laps: number): Tanda => ({ id: `t${Date.now().toString(36)}${n++}`, program, kind, laps });
export const claveDe = (k: SessionKey, sprint: boolean): string => (sprint && k === 'FP1' ? 'FP1s' : k);
/** lo que propondría el ingeniero: cada auto hace una parte distinta para aprender el doble */
export function sugerido(k: string, vuelta = 0): Programa { const p = base(k); return vuelta ? [entra(p[0], vuelta), entra(p[1], vuelta)] : p; }
/** recorta vueltas, y si hace falta tandas, hasta que el programa entre en la hora */
function entra(l: Tanda[], vuelta: number): Tanda[] {
  const o = l.map((x) => ({ ...x })), total = (): number => o.reduce((n, x) => n + dura(x, vuelta), 0), min = (x: Tanda): number => (x.program === 'longRun' ? 6 : 3);
  for (let q = 0; q < 60 && total() > 3560; q++) { const g = o.filter((x) => x.laps > min(x)).sort((a, b) => b.laps - a.laps)[0]; if (g) { g.laps--; continue; } const s = o.map((x) => x.program).lastIndexOf('setup'); if (s < 0) break; o.splice(s, 1); }
  return o;
}
function base(k: string): Programa {
  const t = tanda;
  if (k === 'FP1s') return [[t('setup', 'M', 5), t('setup', 'M', 4), t('longRun', 'M', 9), t('qualiSim', 'S', 1)], [t('setup', 'H', 5), t('longRun', 'H', 9), t('setup', 'M', 4), t('qualiSim', 'S', 1)]];
  if (k === 'FP1') return [[t('installation', 'H', 1), t('aeroTest', 'H', 4), t('setup', 'M', 5), t('setup', 'M', 5), t('qualiSim', 'S', 1), t('longRun', 'M', 7)], [t('installation', 'H', 1), t('setup', 'H', 5), t('aeroTest', 'M', 3), t('setup', 'M', 5), t('qualiSim', 'S', 1), t('longRun', 'H', 7)]];
  if (k === 'FP2') return [[t('setup', 'M', 5), t('setup', 'M', 4), t('qualiSim', 'S', 1), t('longRun', 'M', 12)], [t('setup', 'M', 5), t('qualiSim', 'S', 1), t('longRun', 'H', 12), t('longRun', 'S', 5)]];
  return [[t('setup', 'M', 5), t('qualiSim', 'S', 1), t('setup', 'S', 3), t('qualiSim', 'S', 1), t('startPractice', 'S', 1)], [t('longRun', 'H', 6), t('qualiSim', 'S', 1), t('setup', 'S', 3), t('qualiSim', 'S', 1), t('startPractice', 'S', 1)]];
}
const todo = (): Record<string, Programa> => { try { return JSON.parse(localStorage.getItem(LLAVE) ?? '{}') as Record<string, Programa>; } catch { return {}; } };
export const leerPrograma = (k: string, vuelta = 0): Programa => { const p = todo()[k]; return p && Array.isArray(p[0]) && Array.isArray(p[1]) ? p : sugerido(k, vuelta); };
export const guardarPrograma = (k: string, p: Programa | null): void => { const t = todo(); if (p) t[k] = p; else delete t[k]; try { localStorage.setItem(LLAVE, JSON.stringify(t)); } catch { /* sin espacio: vale por ahora */ } };
/** segundos que ocupa una tanda contando salida, vuelta a boxes y trabajo en el garaje */
export const dura = (t: Tanda, vuelta: number): number => (t.program === 'installation' ? 2.3 : t.laps * (t.program === 'qualiSim' ? 1.1 : 1.02) + 2.4) * vuelta + 150;
/** juego para una tanda: gasta primero los usados y cuida los blandos nuevos del sábado */
export function juegoPara(l: TyreSetState[], kind: TyreSet, program: RunProgram, sesion: SessionKey): TyreSetState | null {
  const ok = l.filter((x) => !x.returned && (!x.reservedFor || x.reservedFor === sesion) && x.wear < 0.72), de = (k: TyreSet): TyreSetState[] => ok.filter((x) => x.kind === k).sort((a, b) => a.wear - b.wear);
  const a = de(kind), nuevos = a.filter((x) => !x.used), usados = a.filter((x) => x.used), guardar = kind === 'S' ? (sesion === 'FP1' ? 6 : sesion === 'FP2' ? 5 : 4) : 1;
  if (program === 'qualiSim') return nuevos.length > guardar ? nuevos[0]! : usados[0] ?? nuevos[0] ?? ok[0] ?? null;
  return usados.find((x) => x.wear < 0.45) ?? (nuevos.length > guardar || !usados.length ? nuevos[0] : usados[0]) ?? ok.find((x) => x.kind !== 'I' && x.kind !== 'W') ?? null;
}
