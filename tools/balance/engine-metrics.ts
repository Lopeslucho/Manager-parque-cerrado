/** Medidas de una carrera simulada comparables con calib2026.json. Las usan engine-report y engine-batch. */
import type { SessionResult } from '../../src/core/types/session';

export const avg = (x: number[]): number => (x.length ? x.reduce((p, q) => p + q, 0) / x.length : 0);
export const med = (x: number[]): number => { const s = [...x].sort((p, q) => p - q); return s.length ? s[s.length >> 1]! : 0; };
/** cambios netos de orden entre cruces de meta, sin contar vuelta 1, boxes ni autos con problemas (igual que calib2026) */
export function netOvertakes(r: SessionResult): number {
  const cars = r.classification.map((c) => { let t = 0; const cum = c.lapTimes.map((x) => (t += x)); const pit = new Set<number>(); c.stints.slice(1).forEach((s) => { pit.add(s.from - 1); pit.add(s.from); }); return { cum, pit, lt: c.lapTimes }; });
  const n = Math.max(...cars.map((c) => c.cum.length)); let ov = 0;
  // sólo vueltas verdes: con SC, VSC o roja el orden cambia por dirección de carrera, no por pases
  const ms = Array.from({ length: n }, (_, l) => med(cars.filter((c) => c.lt.length > l).map((c) => c.lt[l]!))); const ref = med(ms) * 1.07; let green = 0;
  for (let l = 1; l < n; l++) {
    const m = ms[l]!; if (m > ref || ms[l - 1]! > ref) continue; green++;
    const ok = cars.filter((c) => c.cum.length > l && !c.pit.has(l) && !c.pit.has(l + 1) && c.lt[l]! < m * 1.12);
    for (let i = 0; i < ok.length; i++) for (let j = i + 1; j < ok.length; j++) if ((ok[i]!.cum[l - 1]! - ok[j]!.cum[l - 1]!) * (ok[i]!.cum[l]! - ok[j]!.cum[l]!) < 0) ov++;
  }
  return green ? (ov * n) / green : 0; // llevado a la distancia completa, como calib2026
}
