/** SÓLO DESARROLLO: partida de muestra a principios de abril de 2026, con tres fechas corridas y cosas pendientes. Se abre con ?muestra o ?muestra=ferrari. Los números deportivos son inventados. */
import { VOICE_NAMES } from '../content/cast';
import type { Driver, FacilityKey, GameState, InboxItem, NewsItem, PartType, StandingRow, Team } from '@core/types';
import { CALENDARS, CIRCUIT_BY_ID, DRIVERS, PUS, REGS, SPONSORS, STAFF, TEAMS } from '@core/data';
import { defaultSettings, driverFromRaw, emptyFinance, emptySlot, staffFromRaw } from '@core/mgmt/defaults';
import { Rng } from '@core/util/rng';

const PARTS: PartType[] = ['frontWing', 'rearWing', 'floor', 'sidepods', 'suspension', 'brakes', 'gearbox', 'chassis'];
const FAC: FacilityKey[] = ['windTunnel', 'cfd', 'simulator', 'factory', 'designOffice', 'pitTraining', 'academy', 'hq'];
export function devState(player = 'alpine'): GameState {
  const g = new Rng(7), me = TEAMS.some((t) => t.id === player) ? player : 'alpine', date = '2026-04-07', regs = REGS.seasons['2026']!;
  const drivers: Record<string, Driver> = Object.fromEntries(DRIVERS.map((r) => [r.id, driverFromRaw(r)]));
  const staff = Object.fromEntries(STAFF.map((r) => [r.id, staffFromRaw(r)]));
  const teams: Record<string, Team> = {};
  for (const r of TEAMS) {
    const mine = DRIVERS.filter((d) => d.team === r.id && d.contract?.role !== 'reserve' && d.series === 'F1').slice(0, 2).map((d) => d.id);
    const t: Team = {
      id: r.id, name: r.name, fullName: r.fullName, shortCode: r.shortCode, nat: r.nat, base: r.base, colors: r.colors, livery: 'real', isPlayer: r.id === me, chassis: r.chassis, reputation: r.reputation, fanbase: r.fanbase, prestige: r.reputation,
      pu: { pu: r.pu, until: 2030, costM: PUS.find((p) => p.id === r.pu)?.costM ?? 18, works: PUS.some((p) => p.worksTeam === r.id) }, drivers: [mine[0] ?? null, mine[1] ?? null], reserve: DRIVERS.find((d) => d.team === r.id && d.contract?.role === 'reserve')?.id ?? null, academy: [], staff: STAFF.filter((s) => s.team === r.id).map((s) => s.id), engineers: 320,
      facilities: Object.fromEntries(FAC.map((k) => [k, { level: r.facilities[k], condition: 90 }])) as Team['facilities'], cars: [emptySlot(mine[0] ?? null, 10), emptySlot(mine[1] ?? null, 43)], designs: [], units: [], projects: [],
      nextCar: { focusPct: 15, knowledge: {} }, atr: { pct: 90, runsLeft: 210, cfdLeft: 1400, periodEnds: '2026-04-30' }, finance: emptyFinance(r.cashM, regs.costCapM),
      pit: { skill: 62, consistency: 58, fatigue: 20, training: 'consistency', best: 2.21, history: [2.5, 2.4, 2.9, 2.3] }, relFIA: 5, relTeams: Object.fromEntries(TEAMS.map((x) => [x.id, Math.round(g.range(-40, 40))])), politicalCapital: 18,
      board: { confidence: 58, targetPos: r.boardExpectation, targetKey: 'constructorsPos', longTerm: [], history: [] }, history: [{ year: 2025, pos: r.results2025.position, points: r.results2025.points, wins: 0, podiums: 0, poles: 0, drivers: [] }], titles: r.titles,
      aiProfile: { risk: 0.5, spend: 0.5, patience: 0.5, devFocusNext: 0.3, youth: 0.5 }, teamOrders: 'situational', bankruptRisk: 0, wall: { authority: 60, overrides: [] }, curfew: { used: 1, allowed: 6 },
    };
    if (t.isPlayer) {
      for (const p of PARTS) { const id = `${p}-1`; t.designs.push({ id, type: p, name: `${p} v1`, year: 2026, version: 1, stats: {}, weightKg: 12, reliability: 88, unitCostM: 0.2, buildDays: 9, createdOn: '2026-01-05', expected: {}, correlated: true, legality: 92 }); for (let c = 0; c < 3; c++) { const u = { id: `u-${p}-${c}`, designId: id, condition: [82, 64, 100][c]!, km: [1100, 1450, 0][c]!, ...(c < 2 ? { fittedTo: c as 0 | 1 } : {}) }; if (p === 'floor' && c === 2) continue; t.units.push(u); if (c < 2) t.cars[c]!.fitted[p] = u.id; } }
      t.designs.push({ ...t.designs[2]!, id: 'floor-2', name: 'Piso v2', version: 2, createdOn: '2026-03-30' }); t.units.push({ id: 'u-f2-0', designId: 'floor-2', condition: 100, km: 0, readyOn: '2026-04-09' }, { id: 'u-f2-1', designId: 'floor-2', condition: 100, km: 0, readyOn: '2026-04-09' });
      t.projects.push({ id: 'pr1', type: 'frontWing', forYear: 2026, focus: 'peak', ambition: 'major', targetAreas: ['aeroLow', 'aeroMid'], startedOn: '2026-03-02', stage: 'tunnel', progress: 0.62, workTotal: 100, workDone: 62, atrPerWeek: 18, engineers: 60, costM: 3.4, spentM: 1.9, expected: { aeroLow: 2.1, aeroMid: 1.4 }, confidence: 0.7, eta: '2026-04-21', rush: false }, { id: 'pr2', type: 'sidepods', forYear: 2026, focus: 'balanced', ambition: 'minor', targetAreas: ['cooling'], startedOn: '2026-03-20', stage: 'cfd', progress: 0.2, workTotal: 60, workDone: 12, atrPerWeek: 6, engineers: 25, costM: 1.1, spentM: 0.2, expected: { cooling: 1.5 }, confidence: 0.6, eta: '2026-05-12', rush: false });
      t.finance.capSpentM = 58; t.finance.months = ['2026-01', '2026-02', '2026-03'].map((ym, i) => ({ ym, inM: 24 + i * 3, outM: 28 - i, cashM: r.cashM - 4 + i }));
      t.finance.offers = SPONSORS.slice(0, 2).map((p, i) => ({ id: `of${i}`, sponsorId: p.id, tier: p.tier, annualM: 6 + i * 3, from: 2026, until: 2027, objectives: [], satisfaction: 60, slot: i, expires: '2026-04-14', rounds: 0, demands: 2 }));
      t.facilities.simulator.upgrading = { to: 8, doneOn: '2026-05-20', costM: 6 };
    }
    teams[r.id] = t;
  }
  const rate = (id: string): number => { const d = drivers[id]!, t = TEAMS.find((x) => x.id === d.contract?.team); return d.attrs.racePace * 0.35 + (100 - (t?.pace2026.startGapPct ?? 3) * 14); };
  const grid = Object.values(teams).flatMap((t) => t.drivers.filter((d): d is string => !!d)), pts = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
  const row = (id: string): StandingRow => ({ id, points: 0, wins: 0, podiums: 0, poles: 0, positions: Array(22).fill(0), perRound: [], pos: 0 });
  const dr = Object.fromEntries(grid.map((d) => [d, row(d)])), tr = Object.fromEntries(TEAMS.map((t) => [t.id, row(t.id)]));
  for (let k = 0; k < 3; k++) {
    const order = grid.map((d) => ({ d, v: rate(d) + g.normal(0, 3) })).sort((a, b) => b.v - a.v), tp: Record<string, number> = {};
    order.forEach(({ d }, i) => { const p = pts[i] ?? 0, x = dr[d]!, team = drivers[d]!.contract!.team; x.points += p; x.positions[i]!++; x.perRound.push(i + 1); if (i === 0) x.wins++; if (i < 3) x.podiums++; tp[team] = (tp[team] ?? 0) + p; });
    for (const t of TEAMS) { tr[t.id]!.points += tp[t.id] ?? 0; tr[t.id]!.perRound.push(tp[t.id] ?? 0); }
  }
  const rank = (r: Record<string, StandingRow>): StandingRow[] => Object.values(r).sort((a, b) => b.points - a.points || a.perRound.reduce<number>((x, y) => x + (y ?? 0), 0) - b.perRound.reduce<number>((x, y) => x + (y ?? 0), 0)).map((x, i) => ({ ...x, pos: i + 1 }));
  const T = teams[me]!, d2 = drivers[T.drivers[1]!]!, d1 = drivers[T.drivers[0]!]!, pend = CIRCUIT_BY_ID.bahrain;
  const inbox: InboxItem[] = [
    { id: 'm1', date, kind: 'decision', from: VOICE_NAMES.chiefMechanic[0]!, fromRole: 'Jefe de mecánicos', subject: 'Un solo piso nuevo llega sano a Sakhir', body: `El molde del piso nuevo salió con una burbuja en el borde derecho. De las dos unidades, una está perfecta y la otra pasó la carga con lo justo.\n\nSi la montamos igual, ${d1.last} y ${d2.last} estrenan juntos, pero la segunda puede no terminar la carrera. Si la mandamos a rehacer, uno de los dos corre con el piso viejo.`, read: false, urgent: true, expires: '2026-04-09', choices: [{ id: 'a', label: `El piso nuevo va para ${d1.last}`, hint: `${d2.last} se va a enterar por los mecánicos.` }, { id: 'b', label: `El piso nuevo va para ${d2.last}`, hint: `${d1.last} está mejor en el campeonato y lo va a recordar.` }, { id: 'c', label: 'Montar los dos', hint: 'Si el segundo cede, son 0,3 M y un abandono.' }] },
    { id: 'm2', date: '2026-04-06', kind: 'fia', from: 'Los comisarios deportivos', fromRole: 'FIA', subject: 'Decisión: salida insegura de boxes, Japón', body: `Los comisarios revisaron el video y la telemetría y escucharon al representante del equipo.\n\nEl auto fue liberado hacia la trayectoria de otro competidor, que tuvo que frenar para evitar el contacto. Es una infracción al artículo 34.14 del Reglamento Deportivo.\n\nMulta de 5.000 euros para el competidor.`, read: false },
    { id: 'm3', date: '2026-04-06', kind: 'sponsor', from: SPONSORS[0]!.name, fromRole: 'Dirección de marketing', subject: 'Queremos estar en el alerón trasero', body: 'Vimos el crecimiento del equipo en estas tres fechas. Tenemos una propuesta por dos temporadas y nos gustaría cerrarla antes del martes.', read: false, choices: [{ id: 'ver', label: 'Ver la propuesta' }, { id: 'no', label: 'Ahora no' }], expires: '2026-04-14' },
    { id: 'm4', date: '2026-04-05', kind: 'board', from: 'El directorio', fromRole: T.fullName, subject: 'Evaluación de las tres primeras fechas', body: `El directorio repasó el arranque de la temporada.\n\nEl equipo está cerca del objetivo pactado, puesto ${T.board.targetPos} en constructores. Preocupa el gasto en choques: 2,1 M en tres carreras.\n\nEsperamos ver el piso nuevo en pista en Sakhir, como se prometió en enero.`, read: true },
    { id: 'm5', date: '2026-04-03', kind: 'report', from: 'Ingeniería de pista', fromRole: 'Rendimiento', subject: 'Por qué perdimos ritmo en Suzuka', body: 'En las eses perdimos 0,18 s por vuelta contra el promedio de los rivales directos. El balance se va al subviraje cuando sube el viento de costado.\n\nEn las rectas estamos bien: cuartos en velocidad punta.', read: true, link: { screen: 'auto' } },
    { id: 'm6', date: '2026-04-02', kind: 'driver', from: `${d2.first} ${d2.last}`, fromRole: 'Piloto', subject: 'Sobre la orden de Suzuka', body: 'Dejé pasar porque me lo pidieron. Lo hice y no me quejé por radio.\n\nQuiero saber qué va a pasar la próxima vez que sea al revés.', read: true },
  ];
  const news: NewsItem[] = [
    { id: 'n1', date, outlet: 'Paddock Hoy', headline: 'Sakhir recibe tres paquetes de mejoras y ninguna certeza', body: 'La cuarta fecha es la primera con autos evolucionados.', tone: 0, about: ['ferrari', 'mclaren'], big: true },
    { id: 'n2', date: '2026-04-06', outlet: 'Vuelta Rápida', headline: `${d2.last}, el que más puestos ganó en las primeras vueltas`, body: '', tone: 1, about: [me, d2.id] },
    { id: 'n3', date: '2026-04-05', outlet: 'La Chicana', headline: 'La FIA mira de cerca los alerones que se cierran tarde', body: '', tone: 0, about: ['mercedes'] },
    { id: 'n4', date: '2026-04-04', outlet: 'Paddock Hoy', headline: 'Un director técnico de punta estaría escuchando ofertas', body: '', tone: 0, about: [] },
  ];
  return {
    version: 1, id: 'muestra', name: 'Partida de muestra', seed: 7, rng: 7, createdOn: '2026-01-05', playedMin: 95, date, year: 2026, mode: 'career', playerTeam: me,
    manager: { name: 'Alex Moreno', nat: 'AR', avatar: '1', background: 'engineer', reputation: 45, salaryM: 2.4, contractUntil: 2028, skills: { technical: 72, negotiation: 42, media: 38, politics: 40, motivation: 48, strategy: 56 }, xp: 0, perks: [], career: [], jobOffers: [] },
    settings: defaultSettings(), teams, teamOrder: TEAMS.map((t) => t.id), drivers, staff,
    puMakers: Object.fromEntries(PUS.map((p) => [p.id, { ...p, development: { focus: 'power' as const, progress: 0 }, aduo: { eligible: false, upgradesLeft: 0, gapPct: 0 }, budgetM: 90, active: true }])),
    season: { year: 2026, rounds: CALENDARS[2026]!.map((r, i) => ({ ...r, status: i < 3 ? 'done' as const : 'future' as const, results: {}, weatherSeed: i })), drivers: rank(dr), teams: rank(tr), current: 3, phase: 'season', testing: { days: [] }, puAllocation: { ICE: 4 } },
    regs, nextRegs: REGS.seasons['2027'] ?? regs, weekend: null, archive: [], market: { negotiations: [], rumors: [], scouting: [], reports: [], transferLog: [] },
    agenda: { week: '2026-04-06', slots: 4, planned: [{ id: 'a1', activity: 'techMeeting', week: '2026-04-06', done: true }, { id: 'a2', activity: 'driverOneOnOne', target: d2.id, week: '2026-04-06', done: false }], energy: 72, log: [] },
    storylines: [], climate: { factoryMorale: 64, pressure: 38, unity: 59, leaks: 12 }, debriefs: {}, juniors: { year: 2026, f2: { rounds: [], standings: [], teams: [] }, f3: { rounds: [], standings: [], teams: [] } }, inbox, news, press: null,
    politics: { proposals: [{ id: 'pp1', key: 'x', title: 'Más límite de recarga en clasificación', body: '', proposer: 'ferrari', openedOn: '2026-04-01', votesOn: '2026-04-28', effectiveYear: 2027, stances: {}, lobby: {}, status: 'open', impact: {}, threshold: 8 }], investigations: [], intel: [], directives: [], concorde: { until: 2030, shares: [] } },
    achievements: [], events: [], flags: { pend: pend ? 1 : 0 }, records: {}, nextId: 100, decisions: [], commitments: [], moments: [], odds: { buckets: [] }, voices: [],
  };
}

/** Partida de muestra jugada por el motor de verdad: temporada nueva, proyectos en marcha y tres fechas simuladas. Si el motor está a medio hacer, cae en la armada a mano. */
export async function sampleGame(player = 'alpine', until = '2026-04-07'): Promise<GameState> {
  try {
    const [{ api }, { simulateWeekend }] = await Promise.all([import('@core/mgmt/api'), import('@core/mgmt/weekend')]);
    const s = api.newGame({ mode: 'career', seed: 7, saveName: 'Partida de muestra', createdOn: '2026-12-01', manager: { name: 'Alex Moreno', nat: 'AR', avatar: '1', background: 'engineer' }, team: TEAMS.some((t) => t.id === player) ? player : 'alpine', settings: { ...defaultSettings(), rookieHelp: false } });
    s.id = 'muestra';
    const tryIt = (f: () => unknown): void => { try { f(); } catch (e) { console.warn('muestra:', e); } };
    const plan = (type: PartType, ambition: 'minor' | 'major'): void => tryIt(() => api.startProject(s, { type, forYear: 2026, focus: 'balanced', ambition, atrPerWeek: 12, engineers: 40, rush: false, legalityRisk: 0.1 }));
    plan('floor', 'minor'); plan('frontWing', 'major');
    for (let i = 0; i < 90 && s.date < until; i++) {
      if (s.weekend) { simulateWeekend(s); continue; }
      const stop = api.advance(s, Math.min(30, Math.max(1, Math.round((Date.parse(until) - Date.parse(s.date)) / 864e5))));
      if (stop.reason === 'weekend') { if (s.date >= until) break; simulateWeekend(s); continue; }
      // los correos de los últimos días quedan sin contestar, para tener qué decidir
      if (Date.parse(until) - Date.parse(s.date) < 4 * 864e5) { if (s.date < until) api.advanceDay(s); continue; }
      for (const m of s.inbox) if (m.choices?.length && !m.chosen) tryIt(() => api.chooseInbox(s, m.id, m.choices![0]!.id));
      if (s.press && !s.press.done) tryIt(() => api.skipPress(s));
    }
    // dos correos armados a mano, para que siempre haya una decisión y un documento de los comisarios
    const extra = devState(s.playerTeam).inbox.filter((m) => m.id === 'm1' || m.id === 'm2').map((m) => ({ ...m, date: m.id === 'm1' ? s.date : m.date }));
    s.inbox.unshift(...extra);
    return s;
  } catch (e) { console.warn('muestra: el motor falló, va la armada a mano.', e); return devState(player); }
}

/** Copia ya jugada (npx tsx src/app/muestra.mts alpine ferrari…): abre al instante. Si no está, se juega en el momento. */
export async function openSample(player = 'alpine', fresh = false): Promise<GameState> {
  if (!fresh) { try { const r = await fetch(`/node_modules/.cache/parque/muestra-${player}.json`); if (r.ok && r.headers.get('content-type')?.includes('json')) return (await r.json()) as GameState; } catch { /* se juega ahora */ } }
  return sampleGame(player);
}
