/** Por qué salió así: explicación de cada carrera calculada con los datos de la sesión, en puestos y segundos ganados o perdidos. */
import type { DriverId, Explanation, GameState, RoundState, SessionCarResult, SessionResult, TeamId } from '../types';
import { CIRCUIT_BY_ID } from '../data';
import { avg, clamp, round } from '../util/math';
import { allTeams, driverName } from './common';
import { carRatings, puRatings } from './bridge';
import { carScore, DRIVER_PCT, PCT_PER_POINT, puPower, raceSkill } from './quickResult';

/** Orden esperado por ritmo puro (auto + motor + piloto) en ese circuito. */
export function expectedOrder(s: GameState, circuitId: string): { driver: DriverId; team: TeamId; pct: number; pos: number }[] {
  const c = CIRCUIT_BY_ID[circuitId]!, l: { driver: DriverId; team: TeamId; pct: number; pos: number }[] = [];
  for (const t of allTeams(s)) for (const k of [0, 1] as const) { const id = t.cars[k].driverId; if (id && s.drivers[id]) l.push({ driver: id, team: t.id, pct: -carScore(carRatings(s, t.id, k), puRatings(s, t.id, k), c) * PCT_PER_POINT - raceSkill(s.drivers[id]!.attrs) * DRIVER_PCT, pos: 0 }); }
  l.sort((a, b) => a.pct - b.pct); l.forEach((x, i) => { x.pos = i + 1; }); return l;
}
const median = (a: number[]): number => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]!; };
/** Vueltas limpias: sin la primera, sin paradas ni neutralizaciones. */
function cleanLaps(c: SessionCarResult): number[] {
  const all = c.lapTimes.filter((t, i) => i > 0 && t > 0), m = median(all); return all.filter(t => t < m * 1.035);
}
function neutralLaps(r: SessionResult): Set<number> {
  const out = new Set<number>(); let from = -1;
  for (const e of r.events) {
    if (e.type === 'scStart' || e.type === 'vscStart') from = e.lap;
    if (e.type === 'vscStart') { out.add(e.lap); out.add(e.lap + 1); }
    if ((e.type === 'scIn' || e.type === 'vscEnd') && from >= 0) { for (let l = from; l <= e.lap; l++) out.add(l); from = -1; }
  }
  return out;
}

/** Pantalla donde se arregla cada causa. */
const LINK: [string, string][] = [
  ['res.pace', 'auto'], ['res.quali', 'finde'], ['res.gridPenalty', 'motor'], ['res.start', 'pilotos'], ['res.crash', 'pilotos'], ['res.collision', 'pilotos'], ['res.mechanical', 'auto'], ['res.reliability', 'auto'], ['res.pit', 'boxes'],
  ['res.strategy', 'personal'], ['res.sc', 'personal'], ['res.tyres', 'auto'], ['res.traffic', 'finde'], ['res.errors', 'pilotos'], ['res.penalty', 'pilotos'], ['res.overtakes', 'pilotos'], ['res.setup', 'finde'], ['res.rain', 'pilotos'], ['res.power', 'motor'], ['res.heat', 'auto'], ['res.driver', 'pilotos'],
];
const linkOf = (key: string, id?: string): Explanation['link'] => { const l = LINK.find(x => key.startsWith(x[0])); return l ? { screen: l[1], ...(l[1] === 'pilotos' && id ? { id } : {}) } : undefined; };

/** Causa del abandono en palabras: el motor la manda con su clave. */
const BROKE: Record<string, string> = { engine: 'motor', turbo: 'turbo', gearbox: 'caja de cambios', brakes: 'frenos', battery: 'batería', hydraulics: 'hidráulica', suspension: 'suspensión', overheating: 'recalentamiento', electrical: 'falla eléctrica', waterPressure: 'presión de agua', waterLeak: 'pérdida de agua', fuel: 'sin combustible', mgu: 'motor eléctrico', mguk: 'motor eléctrico', oil: 'pérdida de aceite', driveshaft: 'semieje', wheel: 'rueda', cooling: 'refrigeración', clutch: 'embrague' };
/** Pistas de lo que pasó en pista, sin repartir todavía: `w` dice cuánto pesa y para qué lado. */
interface Hint { key: string; w: number; vars?: Record<string, string | number>; seconds?: number }
const MAX_CAUSES = 3, TEAM = 'El equipo';
/** Reparte `total` puestos enteros entre pesos positivos: la suma siempre da `total`. */
function shareOut(total: number, w: number[]): number[] {
  const sum = w.reduce((a, b) => a + b, 0); if (!sum) return w.map(() => 0);
  const raw = w.map(x => Math.abs(total) * x / sum), out = raw.map(Math.floor); let left = Math.abs(total) - out.reduce((a, b) => a + b, 0);
  for (const i of raw.map((x, k) => [x - Math.floor(x), k] as const).sort((x, y) => y[0] - x[0]).map(x => x[1])) { if (left <= 0) break; out[i]!++; left--; }
  return out.map(x => x * Math.sign(total));
}

/**
 * Explicación de un auto CONTRA LO ESPERADO: el puesto que daban ese día su auto, su motor y su piloto en ese circuito (`expectedOrder`).
 * Cada causa lleva `places` entero (positivo = ayudó) y la suma de todas es exactamente esperado − puesto final. La cuenta se arma por tramos que
 * encajan entre sí: esperado → clasificación → grilla → primera vuelta → bandera. El último tramo se reparte según lo que se vio en la carrera.
 */
export function debriefCar(s: GameState, rd: RoundState, r: SessionResult, c: SessionCarResult): Explanation[] {
  const n = r.classification.length, exp = expectedOrder(s, rd.circuit), e = exp.find(x => x.driver === c.driverId)?.pos ?? Math.round(n / 2), d0 = s.drivers[c.driverId], who = d0?.last ?? c.driverId, out: Explanation[] = [];
  const add = (key: string, places: number, vars: Record<string, string | number> = {}, seconds?: number): void => {
    const had = out.find(x => x.key === key); if (had) { had.places = (had.places ?? 0) + places; had.weight = had.places; if (had.vars && 'n' in had.vars) had.vars.n = Math.abs(had.places); return; }
    const link = linkOf(key, c.driverId); out.push({ key, weight: places, places, vs: 'expected', ...(seconds !== undefined && Number.isFinite(seconds) ? { seconds: round(seconds, 1) } : {}), vars: { piloto: who, esperado: e, final: c.pos, ...vars }, ...(link ? { link } : {}) });
  };
  const total = e - c.pos;
  if (c.status === 'dns') return [];
  if (c.status === 'dsq' || (c.status === 'dnf' && !c.points)) {
    // el abandono manda: se lleva todo lo perdido. Si aun así quedó mejor que lo esperado es porque otros abandonaron antes
    const key = c.status === 'dsq' ? 'res.penalty' : { crash: 'res.crash', collision: 'res.collision', mechanical: 'res.mechanical', puncture: 'res.puncture', retired: 'res.retired' }[c.dnfKind ?? 'retired'];
    add(key, Math.min(0, total), { causa: BROKE[c.dnfCause ?? ''] ?? '', n: c.status === 'dsq' ? 1 : Math.max(1, c.laps) }); out[0]!.weight = Math.min(total, -1); if (total > 0) add('res.rivals.out', total, { n: total }); return out;
  }
  const q = rd.results.Q?.classification.findIndex(x => x.driverId === c.driverId) ?? -1, grid = c.gridPos || n, qp = q >= 0 ? q + 1 : grid, p1 = c.positions[0] ?? grid;
  if (e !== qp) add(e > qp ? 'res.quali.good' : 'res.quali.bad', e - qp, { pos: qp });
  if (qp !== grid) { if (grid > qp) add('res.gridPenalty', qp - grid, { n: grid - qp }); else add(`${who}: largó ${qp - grid === 1 ? 'un puesto' : `${qp - grid} puestos`} más adelante por sanciones ajenas`, qp - grid, { n: qp - grid }); }
  if (grid !== p1) add(grid > p1 ? 'res.start.good' : 'res.start.bad', grid - p1, { n: Math.abs(grid - p1) });
  // de la primera vuelta a la bandera
  let left = p1 - c.pos; const others = r.classification.filter(x => x !== c), take = (key: string, places: number, vars?: Record<string, string | number>, seconds?: number): void => { if (places) { add(key, places, vars, seconds); left -= places; } };
  const gone = others.filter(x => x.status === 'dnf' && x.laps >= 1 && x.laps <= c.positions.length && (x.positions.at(-1) ?? 99) < (c.positions[Math.max(0, x.laps - 1)] ?? 0)).length; take('res.rivals.out', gone, { n: gone });
  if (c.penaltyS > 0) { const lost = others.filter(x => x.status === 'finished' && x.pos < c.pos && x.lapsDown === c.lapsDown && c.time - x.time < c.penaltyS).length; take('res.penalty', -lost, { n: c.penaltyS }, -c.penaltyS); }
  // paradas: puestos entre tres vueltas antes de la primera y diez después de la última, sin contar abandonos ajenos
  const stops = c.stints.slice(1).map(x => x.from), neutral = neutralLaps(r), hints: Hint[] = [], hint = (key: string, w: number, vars?: Hint['vars'], seconds?: number): void => { if (Number.isFinite(w) && Math.abs(w) >= 0.2) hints.push({ key, w, ...(vars ? { vars } : {}), ...(seconds !== undefined ? { seconds } : {}) }); };
  const pits = c.pitTimes.filter(x => x > 0), ref = median(others.flatMap(x => x.pitTimes).filter(x => x > 0));
  if (pits.length && ref) {
    const worst = Math.max(...pits), mean = avg(pits);
    if (worst > ref + 2.2) hint('res.pit.error', -clamp((worst - ref) * 0.5, 1, 6), { tiempo: round(worst, 1) }, ref - worst); else if (Math.abs(mean - ref) > 0.18) hint(mean < ref ? 'res.pit.fast' : 'res.pit.slow', (ref - mean) * 1.2, { tiempo: round(mean, 1) }, (ref - mean) * pits.length);
  }
  if (stops.length) {
    const s0 = stops[0]!, s1 = stops[stops.length - 1]!, a = c.positions[Math.max(0, s0 - 3)] ?? c.pos, b = c.positions[Math.min(c.positions.length - 1, s1 + 9)] ?? c.pos;
    const dead = others.filter(x => x.status === 'dnf' && x.laps >= s0 - 3 && x.laps <= s1 + 9 && (x.positions.at(-1) ?? 99) < a).length, cheap = stops.filter(l => neutral.has(l) || neutral.has(l - 1)).length, slow = hints.some(x => x.key === 'res.pit.error');
    // la mitad de lo que se mueve en esa ventana es ritmo, no estrategia; y nunca más de lo que de verdad cambió hasta la bandera
    const win = a - b - dead, net = Math.sign(win) === Math.sign(left) ? Math.sign(win) * Math.min(Math.abs(left), Math.ceil(Math.abs(win) * 0.6)) : 0;
    if (net && !(slow && net < 0)) take(cheap && net > 0 ? 'res.sc.good' : !cheap && neutral.size && net < 0 ? 'res.sc.bad' : net > 0 ? 'res.strategy.good' : 'res.strategy.bad', net, { n: Math.abs(net) }, cheap && net > 0 ? cheap * CIRCUIT_BY_ID[rd.circuit]!.pitLossGreen * 0.5 : undefined);
  }
  // relanzamientos (auto de seguridad o roja): cómo estaba al ponerse verde y cómo dos vueltas después, sin contar paradas ni abandonos
  // (el motor avisa `restart` en la vuelta que ya se corre en verde; el modelo rápido, `scIn` en la última detrás del auto de seguridad)
  let restart = 0; const live = r.events.some(x => x.type === 'restart'); for (const x of r.events) if (x.type === (live ? 'restart' : 'scIn')) { const i = Math.max(1, x.lap - (live ? 1 : 0)), a = c.positions[i - 1], b = c.positions[i + 1]; if (a && b && !stops.some(l => l >= i - 1 && l <= i + 3)) restart += a - b; }
  if (restart && Math.sign(restart) === Math.sign(left)) { const k = Math.sign(left) * Math.min(Math.abs(left), Math.abs(restart)); take(`${who}: ${k > 0 ? 'ganó' : 'perdió'} ${Math.abs(k) === 1 ? 'un puesto' : `${Math.abs(k)} puestos`} en la relargada`, k, { n: Math.abs(k) }); }
  // lo demás: indicios con signo. Los puestos que quedan sin explicar se reparten entre los que empujan para ese lado
  const mine = median(cleanLaps(c)), field = others.filter(x => x.lapTimes.length > 10).map(x => median(cleanLaps(x))).filter(x => x > 0), best = Math.min(...field, mine || 1e9);
  if (mine && field.length) {
    const rank = 1 + field.filter(x => x < mine).length, fast = e - rank, delta = median(field) - mine;
    if (fast > 0) hint(delta > 0.05 ? 'res.pace.fast' : 'res.driver.good', fast * 0.6, { delta: round(delta, 2) }, delta * c.laps); else if (fast < 0) hint(mine - best > 0.05 ? 'res.pace.slow' : 'res.driver.bad', fast * 0.6, { delta: round(mine - best, 2) }, (best - mine) * c.laps);
    const lost = c.lapTimes.reduce((a, t, i) => { const lap = i + 1; if (i < 2 || neutral.has(lap) || stops.some(x => Math.abs(x - lap) <= 1)) return a; const d = t - mine; return d > 0.35 && d < 2.2 ? a + d - 0.35 : a; }, 0);
    if (lost > 6) hint('res.traffic', -clamp(lost / 9, 0.3, 3), { tiempo: round(lost, 0) }, -lost);
  }
  const slope = (x: SessionCarResult): number => { const v = x.stints.filter(t => t.to - t.from >= 9).map(t => { const l = x.lapTimes.slice(t.from + 1, t.to - 1); if (l.length < 6) return 0; const h = Math.floor(l.length / 2); return (median(l.slice(h)) - median(l.slice(0, h))) / h; }); return v.length ? avg(v) : 0; };
  const sm = slope(c), sf = median(others.map(slope).filter(x => x !== 0)); if (sm && sf && Math.abs(sm - sf) > 0.015) hint(sm < sf ? 'res.tyres.good' : 'res.tyres.bad', clamp((sf - sm) * 40, -3, 3), {}, (sf - sm) * c.laps * 9);
  const err = r.events.filter(x => x.car === c.idx && (x.type === 'offTrack' || x.type === 'spin' || x.type === 'lockup')).length; if (err) hint('res.errors', -err * 0.6, { n: err });
  if (c.overtakes - c.overtaken >= 3) hint('res.overtakes', (c.overtakes - c.overtaken) * 0.3, { n: c.overtakes }); else if (c.overtaken - c.overtakes >= 3) hint(`${who}: lo pasaron ${c.overtaken} veces en pista`, (c.overtakes - c.overtaken) * 0.3, { n: c.overtaken });
  const team = s.teams[c.teamId]!, car = (c.idx % 2) as 0 | 1, fits = others.map(x => x.setupFit).filter(x => x > 0), df = c.setupFit - (fits.length ? median(fits) : c.setupFit); if (Math.abs(df) > 0.07) hint(df > 0 ? 'res.setup.good' : 'res.setup.bad', clamp(df * 9, -3, 3), {}, df * 0.006 * CIRCUIT_BY_ID[rd.circuit]!.refPole * c.laps);
  if (r.weatherSummary.rainShare > 0.12) { const w = d0?.attrs.wet ?? 75, m = avg(others.map(x => s.drivers[x.driverId]?.attrs.wet ?? 75)); if (Math.abs(left) >= 2) hint(left > 0 ? 'res.rain.good' : 'res.rain.bad', clamp(left * 0.3 + (w - m) * 0.04, -4, 4)); }
  if (r.red && left > 2) hint('res.redFlag.good', 0.5); if (r.weatherSummary.airAvg > 33) { const cl = carRatings(s, team.id, car).cooling; if (cl < 50) hint('res.heat', -(50 - cl) * 0.08); }
  // si el motor midió la causa, sus segundos reemplazan a los deducidos (negativo = perdido); la goma se compara con la media de los demás
  const m = c.causes; if (m) for (const [k, key] of [['traffic', 'res.traffic'], ['errors', 'res.errors'], ['damage', 'res.damage'], ['tyres', 'res.tyres']] as const) {
    const v = m[k]; if (v === undefined || !Number.isFinite(v)) continue; const sec = k === 'tyres' ? v - median(others.map(x => x.causes?.tyres ?? 0)) : v, x = hints.find(y => y.key.startsWith(key)); if (x && Math.sign(sec) === Math.sign(x.w)) x.seconds = sec; else if (!x && k === 'damage' && sec < -4) hint('res.damage', clamp(sec / 9, -4, -0.3), {}, sec);
  }
  if (left) {
    const side = hints.filter(h => Math.sign(h.w) === Math.sign(left)).sort((x, y) => Math.abs(y.w) - Math.abs(x.w)).slice(0, 3), l = side.length ? side : [{ key: left > 0 ? 'res.driver.good' : 'res.driver.bad', w: left } as Hint], k = shareOut(left, l.map(h => Math.abs(h.w)));
    l.forEach((h, i) => { if (k[i]) add(h.key, k[i]!, h.vars, h.seconds); });
  }
  const l = out.filter(x => x.places); if (!l.length) return [{ key: `${who}: terminó donde daba el auto`, weight: 0.1, places: 0, vs: 'expected', vars: { piloto: who, esperado: e, final: c.pos } }];
  return sorted(l);
}
const sorted = (l: Explanation[]): Explanation[] => l.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
/**
 * Deja como mucho `n` causas sin romper la suma: las más chicas se juntan en un renglón final. Ese renglón nunca puede ser el más grande: si lo es,
 * se muestra una causa más (hasta dos de más).
 */
export function topCauses(l: Explanation[], n = MAX_CAUSES): Explanation[] {
  const all = sorted([...l]), top0 = Math.abs(all[0]?.places ?? 0), restOf = (k: number): number => Math.abs(all.slice(k - 1).reduce((a, x) => a + (x.places ?? 0), 0));
  for (let k = 0; k < 2 && n < all.length && restOf(n) > top0; k++) n++; if (all.length <= n) return all;
  const top = all.slice(0, n - 1), rest = all.slice(n - 1), places = rest.reduce((a, x) => a + (x.places ?? 0), 0); if (!places) return top;
  const names = new Set(rest.map(x => String(x.vars?.piloto ?? '')).filter(Boolean)), who = names.size > 1 ? TEAM : [...names][0] ?? '';
  return sorted([...top, { key: `${who ? `${who}: ` : ''}${places > 0 ? 'ganó' : 'perdió'} lo demás de a poco, por varias causas menores`, weight: places, places, vs: 'expected', vars: { ...rest[0]!.vars, piloto: who } }]);
}
/** Puestos ganados o perdidos contra lo esperado: la suma de las causas de ese auto (o de los dos). */
export const balanceOf = (l: Explanation[]): number => l.reduce((a, x) => a + (x.places ?? 0), 0);

/**
 * Explicación de la fecha: de un auto, o del equipo. La del equipo junta las causas que comparten los dos autos («El equipo: …»), así la suma es
 * la de ambos contra lo esperado.
 */
export function debriefRound(s: GameState, rd: RoundState, car?: 0 | 1): Explanation[] {
  const r = rd.results.RACE; if (!r) return [];
  const mine = r.classification.filter(c => c.teamId === s.playerTeam && (car === undefined || c.idx % 2 === car)); if (!mine.length) return [];
  if (car !== undefined) return mine.flatMap(c => topCauses(debriefCar(s, rd, r, c)));
  const out: Explanation[] = [], SHARED = ['res.strategy.', 'res.rivals.out', 'res.start.'];
  for (const x of mine.flatMap(c => debriefCar(s, rd, r, c))) {
    const y = SHARED.some(k => x.key.startsWith(k)) ? out.find(z => z.key === x.key) : undefined; if (!y) { out.push(x); continue; }
    y.places = (y.places ?? 0) + (x.places ?? 0); y.weight = y.places; y.vars = { ...y.vars, piloto: TEAM, n: Math.abs(y.places) }; delete y.seconds;
  }
  return sorted(out);
}
