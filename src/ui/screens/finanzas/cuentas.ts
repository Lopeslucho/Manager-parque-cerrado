/** Las cuentas de la pantalla: caja prevista con su franja, tope de gastos por tramos y efecto de cambiar una partida. */
import '@core/mgmt/api';
import type { GameState, LedgerCat, LedgerEntry } from '@core/types';
import { forecastFor, nextPrizeM } from '@core/mgmt/business/forecast';
import { capProjection } from '@core/mgmt/business/cap';
import { committedCapM, crashLeftM, crashSpentM, liveRounds, needs, planM, techSpentM, type PlanCat } from '@core/mgmt/business/flows';
import { ytdM } from '@core/mgmt/business/books';
import { PRIZE_MONTHS } from '@core/mgmt/business/config';
import { query } from '@app/api';
import { diffDays, mesLargo } from '@core/util/dates';
import { mio, outlook } from '../clasificacion/comun';

export interface Mes { ym: string; real: boolean; inM: number; outM: number; cashM: number; lo: number; hi: number }
export interface Duda { key: 'auto' | 'socios' | 'choques' | 'puesto'; up: number; down: number }
const DONE = (s: GameState): number => Math.max(0.02, (diffDays(`${s.year}-01-01`, s.date) + 1) / 365);
/** El motor calcula la caja como si se gastara todo el presupuesto técnico, y el tope a mitad de camino entre eso y el ritmo de hoy. Acá las dos cuentas usan ese punto medio, y los extremos van en la franja.
 *  Lo presupuestado para el auto que, al ritmo de hoy, no se va a gastar. */
export const ocioso = (s: GameState): number => { const id = s.playerTeam, plan = planM(s, id, 'development') + planM(s, id, 'manufacture'), sp = techSpentM(s, id), y = DONE(s); return y < 0.12 ? 0 : Math.max(0, plan - sp - (sp / y) * (1 - y)); };
/** Primas y multas que faltan definir con los patrocinadores. */
export function socios(s: GameState): [number, number] { let u = 0, d = 0; for (const x of mio(s).finance.deals) { if (x.until < s.year || x.from > s.year) continue; for (const o of x.objectives) { if (o.done) u += o.bonusM; else if (o.failed) d += o.penaltyM; else { u += o.bonusM; d += o.penaltyM; } } } return [u, d]; }
export function dudas(s: GameState): Duda[] {
  const id = s.playerTeam, [u, d] = socios(s), n = liveRounds(s).filter((r) => r.status === 'future').length, crash = crashLeftM(s, id), pz = query('prizeEstimate', (a) => a.prizeEstimate(s), []), pr = outlook(s, 'teams')?.p[id], base = nextPrizeM(s, id);
  let hi = 0, lo = 0; if (pr && pz.length) { const q = (x: number): number => { let a = 0; for (let i = 0; i < pr.length; i++) { a += pr[i]!; if (a >= x) return i; } return pr.length - 1; }; hi = Math.max(0, (pz[q(0.1)]?.amountM ?? base) - base); lo = Math.max(0, base - (pz[q(0.9)]?.amountM ?? base)); }
  const o = ocioso(s) / 2;
  return [{ key: 'auto', up: o, down: o }, { key: 'socios', up: u, down: d }, { key: 'choques', up: crash * 0.6, down: crash * 0.5 + Math.sqrt(n) * 0.55 }, { key: 'puesto', up: hi, down: lo }];
}
export function flujo(s: GameState): { meses: Mes[]; dic: Mes | null; low: Mes | null; hoy: number } {
  const f = mio(s).finance, past = f.months.filter((m) => m.ym >= `${s.year}-01`).map((m): Mes => ({ ...m, real: true, lo: m.cashM, hi: m.cashM })), fc = forecastFor(s, s.playerTeam), D = dudas(s), g = (k: Duda['key']): Duda => D.find((x) => x.key === k)!, left = fc.filter((x) => x.month.startsWith(String(s.year))).length || 1;
  const next = fc.map((x, i): Mes => {
    const same = x.month.startsWith(String(s.year)), k = same ? (i + 1) / left : 1, m = Number(x.month.slice(5)), paid = same ? 0 : PRIZE_MONTHS.filter((q) => q <= m).length / PRIZE_MONTHS.length, end = same ? (m === 12 ? 1 : 0) : 1;
    const mid = g('auto').up * k, up = mid + g('choques').up * k + g('socios').up * end + g('puesto').up * paid, dn = mid + g('choques').down * Math.sqrt(k) + g('socios').down * end + g('puesto').down * paid;
    return { ym: x.month, real: false, inM: x.inM, outM: x.outM, cashM: x.cashM + mid, lo: x.cashM + mid - dn, hi: x.cashM + mid + up };
  });
  const year = next.filter((x) => x.ym.startsWith(String(s.year)));
  return { meses: [...past, ...next], dic: next.find((x) => x.ym === `${s.year}-12`) ?? null, low: year.length ? year.reduce((a, b) => (b.lo < a.lo ? b : a)) : null, hoy: past.length };
}
export interface Tramo { key: 'gastado' | 'fijo' | 'auto' | 'choques'; m: number }
export function tope(s: GameState): { tramos: Tramo[]; limit: number; total: number; free: number; risk: 'ok' | 'minor' | 'material' } {
  const id = s.playerTeam, p = capProjection(s, id), fijo = committedCapM(s, id), ch = crashLeftM(s, id), auto = Math.max(0, p.projectedM - p.spentM - fijo - ch);
  return { tramos: [{ key: 'gastado', m: p.spentM }, { key: 'fijo', m: fijo }, { key: 'auto', m: auto }, { key: 'choques', m: ch }], limit: p.limitM, total: p.projectedM, free: p.limitM - p.projectedM, risk: p.risk };
}
/** La partida con otro presupuesto, para mirar qué cambia sin tocar nada. */
export const con = (s: GameState, plan: Partial<Record<PlanCat, number>>): GameState => { const t = mio(s); return { ...s, teams: { ...s.teams, [t.id]: { ...t, finance: { ...t.finance, budgetPlan: { ...t.finance.budgetPlan, ...plan } } } } }; };
export const pide = (s: GameState, c: PlanCat): number | null => { const n = needs(s, s.playerTeam) as Partial<Record<PlanCat, number>>; return n[c] ?? null; };
export const plan = (s: GameState, c: PlanCat): number => planM(s, s.playerTeam, c);
export const gastado = (s: GameState, c: LedgerCat): number => Math.abs(ytdM(s, s.playerTeam, c));
export const chocado = (s: GameState): number => crashSpentM(s, s.playerTeam);
export const total = (s: GameState, c: LedgerCat): number => ytdM(s, s.playerTeam, c);
export const mesNombre = (ym: string, corto = false): string => { const m = mesLargo(Number(ym.slice(5))); return corto ? m.slice(0, 3) : m; };
export const entradas = (s: GameState, c: LedgerCat): LedgerEntry[] => mio(s).finance.ledger.filter((e) => e.cat === c && e.date >= `${s.year}-01-01`).reverse();

/** Rubros del libro: nombre y de qué lado van. */
export const RUBRO: Partial<Record<LedgerCat, string>> = {
  prize: 'Premios de la F1', sponsor: 'Patrocinadores', owner: 'Aporte de los dueños', merch: 'Tienda y licencias', engineSales: 'Venta de motores', driverSales: 'Cláusulas cobradas', other_in: 'Otros ingresos',
  salEngineers: 'Ingenieros', salStaff: 'Apoyo y jefaturas', salDrivers: 'Pilotos', development: 'Desarrollo del auto', manufacture: 'Fabricar piezas', pu: 'Motor', facilities: 'Mantener la sede', facilityBuild: 'Obras', logistics: 'Llevar todo a la pista', hospitality: 'Hospitalidad', marketing: 'Marketing', crash: 'Choques y arreglos', academy: 'Academia', scouting: 'Ojeadores', politics: 'Gestión ante la FIA', entryFee: 'Inscripción', fines: 'Multas', interest: 'Intereses', other_out: 'Otros gastos',
};
export const ENTRA: LedgerCat[] = ['sponsor', 'prize', 'owner', 'merch', 'engineSales', 'driverSales', 'other_in'];
export const SALE: LedgerCat[] = ['salEngineers', 'salStaff', 'salDrivers', 'development', 'manufacture', 'pu', 'facilities', 'facilityBuild', 'logistics', 'hospitality', 'marketing', 'crash', 'academy', 'scouting', 'politics', 'entryFee', 'fines', 'interest', 'other_out'];
