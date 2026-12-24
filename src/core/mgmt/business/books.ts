/** Contabilidad: acumulados por categoría y mes a partir del libro diario, cierre anual y poda del libro. */
import type { GameState, LedgerCat, TeamId } from '../../types';
import { addDays, yearOf } from '../../util/dates';
import { allTeams } from '../common';
import { biz } from './state';

/** Vuelca al acumulado los asientos de días ya cerrados (los de hoy todavía pueden sumarse en el mismo renglón). */
export function sync(s: GameState, team: TeamId): void {
  const b = biz(s), l = s.teams[team]!.finance.ledger, ytd = (b.ytd[team] ??= {}), m = (b.month[team] ??= { inM: 0, outM: 0 });
  let i = Math.min(b.seen[team] ?? 0, l.length);
  for (; i < l.length && l[i]!.date < s.date; i++) {
    const e = l[i]!; ytd[e.cat] = (ytd[e.cat] ?? 0) + e.amountM;
    if (e.amountM > 0) m.inM += e.amountM; else m.outM -= e.amountM;
    if (e.cat === 'facilityBuild' && e.amountM < 0) addAsset(s, team, -e.amountM);
  }
  b.seen[team] = i;
}
function addAsset(s: GameState, team: TeamId, costM: number): void { biz(s).assets.push({ team, year: yearOf(s.date), annualM: costM }); }

/** Total del año en una categoría, con los asientos de hoy incluidos. */
export function ytdM(s: GameState, team: TeamId, cat: LedgerCat): number {
  const b = biz(s), l = s.teams[team]!.finance.ledger; let v = b.ytd[team]?.[cat] ?? 0;
  for (let i = b.seen[team] ?? 0; i < l.length; i++) if (l[i]!.cat === cat) v += l[i]!.amountM;
  return v;
}
/** Día 1: cierra el mes anterior y poda. */
export function closeMonth(s: GameState): void {
  const b = biz(s), ym = addDays(s.date, -1).slice(0, 7);
  for (const t of allTeams(s)) {
    sync(s, t.id);
    const f = t.finance, m = b.month[t.id] ?? { inM: 0, outM: 0 };
    let today = 0; for (let i = b.seen[t.id] ?? 0; i < f.ledger.length; i++) today += f.ledger[i]!.amountM;
    f.months.push({ ym, inM: m.inM, outM: m.outM, cashM: f.cashM - today }); if (f.months.length > 60) f.months.shift();
    b.month[t.id] = { inM: 0, outM: 0 };
    const limit = addDays(s.date, t.isPlayer ? -400 : -62); let n = 0;
    while (n < (b.seen[t.id] ?? 0) && f.ledger[n]!.date < limit) n++;
    if (n) { f.ledger.splice(0, n); b.seen[t.id] = b.seen[t.id]! - n; }
  }
}
/** 31 de diciembre: guarda el balance del año. El tope se toma antes de que el núcleo lo ponga en cero. */
export function closeYear(s: GameState): void {
  const b = biz(s);
  for (const t of allTeams(s)) {
    sync(s, t.id);
    const byCat = { ...(b.ytd[t.id] ?? {}) }, l = t.finance.ledger;
    for (let i = b.seen[t.id] ?? 0; i < l.length; i++) byCat[l[i]!.cat] = (byCat[l[i]!.cat] ?? 0) + l[i]!.amountM;
    const pos = s.season.teams.find(r => r.id === t.id)?.pos ?? 0;
    (b.books[t.id] ??= []).push({ year: s.year, byCat, capM: t.finance.capSpentM, limitM: t.finance.capLimitM, endCashM: t.finance.cashM, pos });
    if (b.books[t.id]!.length > 25) b.books[t.id]!.shift();
  }
}
/** 1 de enero: acumulados en cero. Lo del 31/12 ya quedó en el balance. */
export function openYear(s: GameState): void {
  const b = biz(s); b.partsPaid = {};
  for (const t of allTeams(s)) {
    sync(s, t.id); b.ytd[t.id] = {}; b.openCash[t.id] = t.finance.cashM;
  }
}
