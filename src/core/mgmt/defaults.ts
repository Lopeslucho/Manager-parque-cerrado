/** Valores neutros y válidos para cada rama del estado. */
import type {
  CarSetup, CarSlot, DelegateRule, Driver, DriverId, Finance, GameSettings, InboxKind, PuElementState, RawDriver, RawStaff, SetupKey, SetupKnowledge, Staff,
} from '../types';
import { hashSeed, Rng } from '../util/rng';
import { clamp } from '../util/math';

export const SETUP_KEYS: SetupKey[] = ['frontWing', 'rearWing', 'rideHeight', 'suspension', 'antiRoll', 'diff', 'brakeBias', 'cooling'];
export const PU_TYPES: PuElementState['type'][] = ['ICE', 'TC', 'EXH', 'ES', 'CE', 'MGUK'];
export const baseSetup = (v = 50): CarSetup => ({ frontWing: v, rearWing: v, rideHeight: v, suspension: v, antiRoll: v, diff: v, brakeBias: v, cooling: v });
export const openKnowledge = (lo = 0, hi = 100): SetupKnowledge => Object.fromEntries(SETUP_KEYS.map(k => [k, { lo, hi }])) as SetupKnowledge;
export const midSetup = (k: SetupKnowledge): CarSetup => Object.fromEntries(SETUP_KEYS.map(x => [x, Math.round((k[x].lo + k[x].hi) / 2)])) as unknown as CarSetup;
/** Lo sabido por haber corrido antes: ±width alrededor de lo que se usó. */
export const knowledgeAround = (c: CarSetup, width: number): SetupKnowledge =>
  Object.fromEntries(SETUP_KEYS.map(k => [k, { lo: clamp(c[k] - width, 0, 100), hi: clamp(c[k] + width, 0, 100) }])) as SetupKnowledge;

export const newPuPool = (): Pick<CarSlot, 'puPool' | 'puActive'> => ({
  puPool: PU_TYPES.map(type => ({ type, wear: 0, index: 1 })),
  puActive: Object.fromEntries(PU_TYPES.map((t, i) => [t, i])) as CarSlot['puActive'],
});
export const emptySlot = (driverId: DriverId | null, number: number): CarSlot => ({
  driverId, number, fitted: {}, ...newPuPool(), gearboxWear: 0, gridPenalty: 0, setup: baseSetup(), setupKnowledge: openKnowledge(), setupMemory: {}, tyreSets: [],
});
export const emptyFinance = (cashM: number, capLimitM: number): Finance => ({
  cashM, ledger: [], months: [], capSpentM: 0, capLimitM, capReports: [], deals: [], offers: [], ownerBudgetM: 0, budgetPlan: {},
});

export function driverFromRaw(r: RawDriver): Driver {
  const f1 = r.series === 'F1' || !!r.team, byYear = (r as { superLicenceByYear?: { year: number; points: number }[] }).superLicenceByYear; // por año, para que venzan a los tres
  return {
    id: r.id, first: r.first, last: r.last, code: r.code, ...(r.number ? { number: r.number } : {}), nat: r.nat, birth: r.birth,
    ...((r as { gender?: 'm' | 'f' }).gender ? { gender: (r as { gender?: 'm' | 'f' }).gender } : {}),
    attrs: { ...r.attrs }, potential: r.potential, aggression: r.aggression, marketability: r.marketability, traits: [...r.traits], helmet: r.helmet,
    ...((r as { fictional?: boolean }).fictional ? { fictional: true } : {}),
    series: r.team && r.contract?.role !== 'reserve' ? 'F1' : r.series, ...(r.seriesTeam ? { seriesTeam: r.seriesTeam } : {}), ...(r.academy ? { academy: r.academy } : {}),
    ...(r.team && r.contract ? { contract: { ...r.contract, team: r.team, from: 2026, signedOn: '2025-12-01' } } : {}),
    morale: 65, confidence: 60, form: 50, fatigue: 0, superLicence: byYear?.length ? byYear.map(x => ({ ...x })) : r.superLicencePoints ? [{ year: 2025, points: r.superLicencePoints }] : [], penaltyPoints: [],
    career: { ...r.career }, seasons: [], trackKnowledge: {}, relTeam: 20, relMate: 0,
    wants: { roleFirst: false, winning: 0.5, money: 0.5, loyalty: 0.5, project: 0.5 }, scouted: f1 ? 1 : 0.4, moraleLog: [], growthRate: 1, peakAge: 28, retireIntent: 0,
  };
}
export function staffFromRaw(r: RawStaff): Staff {
  const g = new Rng(hashSeed('staff', r.id));
  return {
    id: r.id, name: r.name, nat: r.nat, birth: r.birth ?? `${g.int(1965, 1988)}-${String(g.int(1, 12)).padStart(2, '0')}-${String(g.int(1, 28)).padStart(2, '0')}`, role: r.role, attrs: { ...r.attrs },
    ...(r.team ? { team: r.team, contract: { salaryM: r.salaryM, until: r.until ?? 2027, from: 2026 } } : {}), ...(r.engineerOf ? { engineerOf: r.engineerOf } : {}),
    morale: 65, traits: r.traits ? [...r.traits] : [], scouted: r.team ? 0.8 : 0.5,
  };
}

const STOP_KINDS: InboxKind[] = ['decision', 'offer', 'board', 'fia'];
const ALL_KINDS: InboxKind[] = ['info', 'decision', 'report', 'offer', 'board', 'fia', 'press', 'staff', 'driver', 'sponsor', 'academy', 'result'];
/** Con ayuda de debutante arranca delegado todo menos el auto, los pilotos y la carrera; cada área se devuelve cuando el jugador la pide. */
export function defaultDelegation(rookieHelp: boolean): GameSettings['delegate'] {
  const r = (mode: DelegateRule['mode'], maxM?: number, notIf?: DelegateRule['notIf']): DelegateRule => ({ mode, ...(maxM !== undefined ? { maxM } : {}), ...(notIf ? { notIf } : {}) });
  return rookieHelp
    ? { setup: r('consultame'), strategy: r('yo'), parts: r('yo'), pu: r('resolve', undefined, ['armonia']), sponsors: r('consultame'), press: r('yo'), scouting: r('resolve', 1), pitTraining: r('resolve'), manufacture: r('resolve', 2, ['tope']), staff: r('consultame') }
    : { setup: r('yo'), strategy: r('yo'), parts: r('yo'), pu: r('consultame'), sponsors: r('yo'), press: r('yo'), scouting: r('yo'), pitTraining: r('yo'), manufacture: r('yo'), staff: r('yo') };
}
export const defaultSettings = (): GameSettings => ({
  difficulty: 'exigente', autosave: true, rookieHelp: true, delegate: defaultDelegation(true),
  stopOn: Object.fromEntries(ALL_KINDS.map(k => [k, STOP_KINDS.includes(k)])) as GameSettings['stopOn'],
});
