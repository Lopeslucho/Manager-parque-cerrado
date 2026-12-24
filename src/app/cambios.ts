/** Qué cambió desde hace unos días: una foto de lo que importa y la diferencia, con el motivo cuando se conoce. */
import type { GameState, LedgerEntry } from '@core/types';
import { diffDays } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from './api';

export interface Change { key: string; label: string; from: string; to: string; good: boolean; why?: string; weight: number; link: { screen: string; id?: string } }
interface Photo { game: string; team: string; date: string; cash: number; trust: number; pos: number | null; car: number | null; rep: number; morale: Record<string, number> }

const CAT: Partial<Record<LedgerEntry['cat'], string>> = {
  prize: 'los premios', sponsor: 'los patrocinadores', owner: 'el aporte de los dueños', merch: 'la venta de productos', engineSales: 'la venta de motores', driverSales: 'el pase de un piloto', salDrivers: 'los sueldos de los pilotos', salStaff: 'los sueldos', salEngineers: 'los sueldos de ingeniería', development: 'el desarrollo', manufacture: 'la fabricación de piezas', pu: 'el motor',
  facilities: 'el mantenimiento de la fábrica', facilityBuild: 'las obras', logistics: 'los viajes', hospitality: 'la atención a invitados', entryFee: 'la inscripción', crash: 'los accidentes', academy: 'la academia', scouting: 'los ojeadores', fines: 'las multas', interest: 'los intereses', marketing: 'el marketing', politics: 'la política',
};
const photo = (s: GameState): Photo => {
  const t = s.teams[s.playerTeam]!, rk = query('ranking', (a) => a.ranking(s), []), i = rk.findIndex((r) => r.team === t.id), raced = s.season.rounds.some((r) => r.status === 'done');
  return { game: s.id, team: t.id, date: s.date, cash: t.finance.cashM, trust: t.board.confidence, pos: raced ? (s.season.teams.find((x) => x.id === t.id)?.pos ?? null) : null, car: i < 0 ? null : i + 1, rep: s.manager.reputation, morale: Object.fromEntries(t.drivers.flatMap((d) => (d ? [[d, s.drivers[d]!.morale]] : []))) };
};
let base: Photo | null = null;
/** Se llama antes de mover el calendario. La foto dura una semana: avanzar de a un día no borra la comparación. */
export const markBefore = (s: GameState): void => { if (!base || base.game !== s.id || base.team !== s.playerTeam || diffDays(base.date, s.date) >= 7) base = photo(s); };
export const since = (s: GameState): string | null => (base?.game === s.id && base.team === s.playerTeam && base.date < s.date ? base.date : null);

const mood = (v: number): string => (v >= 80 ? 'muy bien' : v >= 60 ? 'bien' : v >= 40 ? 'normal' : v >= 20 ? 'mal' : 'muy mal');
export function changes(s: GameState): Change[] {
  if (!since(s) || !base) return [];
  const a = base, b = photo(s), out: Change[] = [], ord = (n: number): string => `${n}.º`;
  const cash = b.cash - a.cash;
  if (Math.abs(cash) >= 0.1) {
    const by = new Map<string, number>();
    for (const l of s.teams[s.playerTeam]!.finance.ledger) if (l.date > a.date && l.date <= s.date) by.set(l.cat, (by.get(l.cat) ?? 0) + l.amountM);
    const [cat, m] = [...by].filter(([, v]) => v < 0 === cash < 0).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0] ?? [];
    out.push({ key: 'cash', label: 'Caja', from: dinero(a.cash), to: dinero(b.cash), good: cash > 0, why: cat && CAT[cat as LedgerEntry['cat']] ? `Lo más grande: ${CAT[cat as LedgerEntry['cat']]}, ${dinero(Math.abs(m!))}` : undefined, weight: 40 + Math.min(40, Math.abs(cash) * 2), link: { screen: 'finanzas' } });
  }
  if (a.pos && b.pos && a.pos !== b.pos) out.push({ key: 'pos', label: 'Constructores', from: ord(a.pos), to: ord(b.pos), good: b.pos < a.pos, weight: 95, link: { screen: 'clasificacion' } });
  if (a.car && b.car && a.car !== b.car) out.push({ key: 'car', label: 'Tu auto en la parrilla', from: ord(a.car), to: ord(b.car), good: b.car < a.car, why: b.car < a.car ? 'Por ritmo puro' : 'Alguien mejoró más que vos', weight: 90, link: { screen: 'auto' } });
  const tr = b.trust - a.trust;
  if (Math.abs(tr) >= 1.5) out.push({ key: 'trust', label: 'Confianza del directorio', from: num(a.trust), to: num(b.trust), good: tr > 0, weight: 60 + Math.min(30, Math.abs(tr) * 2), link: { screen: 'directorio' } });
  for (const [id, v] of Object.entries(b.morale)) { const was = a.morale[id]; if (was !== undefined && Math.abs(v - was) >= 4) out.push({ key: `m${id}`, label: `Ánimo de ${s.drivers[id]!.last}`, from: num(was), to: num(v), good: v > was, why: mood(v) === mood(was) ? undefined : `Pasó de ${mood(was)} a ${mood(v)}`, weight: 45 + Math.min(35, Math.abs(v - was) * 2), link: { screen: 'pilotos', id } }); }
  if (Math.abs(b.rep - a.rep) >= 1) out.push({ key: 'rep', label: 'Tu reputación', from: num(a.rep), to: num(b.rep), good: b.rep > a.rep, weight: 50, link: { screen: 'historia' } });
  return out.sort((x, y) => y.weight - x.weight);
}
