/**
 * Acciones y consultas que la interfaz puede usar. Implementación: src/core/mgmt/api.ts (`export const api: GameApi`).
 * Las consultas devuelven datos listos para mostrar; nunca mutan. Cada dueño implementa su bloque y lo exporta desde su carpeta.
 */
import type { CarRatings, CircuitId, DriverId, PuId, SessionKey, StaffId, StaffRole, TeamId } from './data';
import type { CarSetup, SessionConfig, SessionResult, StrategyPlan } from './session';
import type {
  ActionResult, AdvanceStop, AgendaActivity, Commitment, DevProject, Driver, Explanation, FacilityKey, GameSettings, GameState, Id, IntelOp, Manager,
  Negotiation, PartDesign, PartType, ProjectFocus, RoundState, SponsorOffer, Staff, Team,
} from './game';
import type { CrewMember } from '../mgmt/people/crews';
import type { OfferReading } from '../mgmt/people/negotiation';

export interface NewGameOptions {
  mode: 'career' | 'newTeam' | 'scenario'; seed: number; saveName: string; createdOn: string;
  manager: Pick<Manager, 'name' | 'nat' | 'avatar' | 'background'>;
  team?: TeamId; scenarioId?: string; settings: GameSettings;
  newTeam?: { name: string; fullName: string; shortCode: string; nat: string; base: { city: string; country: string; lat: number; lon: number }; colors: Team['colors']; livery: string; pu: PuId; budget: 'shoestring' | 'solid' | 'billionaire'; drivers: [DriverId, DriverId] | null; specialty: 'aero' | 'mechanical' | 'operations' | 'youth' };
}

export interface PuAllowanceRow { type: import('./session').PuElementState['type']; /** elementos usados en el año */ used: number; /** cupo del año */ limit: number; /** puestos de sanción si montás uno nuevo hoy */ nextPenalty: number }

export interface CoreApi {
  newGame(o: NewGameOptions): GameState;
  listScenarios(): { id: string; title: string; brief: string; difficulty: 1 | 2 | 3; team: TeamId; goals: string[] }[];
  advanceDay(s: GameState): AdvanceStop | null;
  /** avanza hasta algo que requiera atención o hasta maxDays */
  advance(s: GameState, maxDays: number): AdvanceStop;
  nextRound(s: GameState): RoundState | null;
  startWeekend(s: GameState): ActionResult;
  buildSession(s: GameState, kind: SessionKey, geom: import('./session').TrackGeom): SessionConfig;
  applySession(s: GameState, r: SessionResult): void;
  setSetup(s: GameState, car: 0 | 1, setup: Partial<CarSetup>): ActionResult;
  chooseStrategy(s: GameState, car: 0 | 1, plan: StrategyPlan): ActionResult;
  setRookieFP1(s: GameState, driver: DriverId | null, car: 0 | 1): ActionResult;
  changePuElement(s: GameState, car: 0 | 1, element: string, poolIndex: number | 'new'): ActionResult;
  finishWeekend(s: GameState): void;
  /** hasta 3 causas en segundos o puestos, con enlace a donde se arregla */
  explainRound(s: GameState, round: number): Explanation[];
  /** I6 */ horizon(s: GameState): import('./game').HorizonItem[];
  /** I10 simulacro de muro: 12 vueltas con SC garantizado */
  buildDrill(s: GameState, geom: import('./session').TrackGeom): SessionConfig;
  /** M5 autopsia: rehace la carrera desde una vuelta con otras semillas (para un Worker) */
  autopsy(s: GameState, round: number, car: 0 | 1, change: { pitLap: number; set: string }, geom: import('./session').TrackGeom): { pos: [number, number]; likely: number; samples: number[] };
  weekendSlots(s: GameState): { activity: string; hint: string; targets?: { id: string; label: string }[] }[];
  useWeekendSlot(s: GameState, activity: string, target?: string): ActionResult;
  acceptJob(s: GameState, team: TeamId): ActionResult;
  resign(s: GameState): ActionResult;
  updateSettings(s: GameState, p: Partial<GameSettings>): void;
  /** cupo de la unidad de potencia del auto del jugador, por elemento */ puAllowance(s: GameState, car: 0 | 1): PuAllowanceRow[];
  /** rompe el parque cerrado: libera la puesta a punto a cambio de largar desde boxes */ breakParcFerme(s: GameState, car: 0 | 1): ActionResult;
  /** M6: publica el resultado definitivo y aplica las exclusiones técnicas */ finalizeResult(s: GameState): void;
  /** I10: anota un simulacro terminado */ countDrill(s: GameState): void;
  /** guarda la sesión en vivo dentro de la partida; sin dato, la borra */ setLiveSave(s: GameState, data?: unknown): void;
}

export interface TechApi {
  carRatings(s: GameState, team: TeamId, car: 0 | 1): CarRatings;
  /** estimación pública (con error) del auto rival según ojos externos */
  estimatedRatings(s: GameState, team: TeamId): CarRatings;
  /** posición relativa 1..n por área y ventaja estimada en s/vuelta */
  ranking(s: GameState): { team: TeamId; overall: number; paceGapS: number; areas: Record<string, number> }[];
  previewProject(s: GameState, p: { type: PartType; forYear: number; focus: ProjectFocus; ambition: DevProject['ambition']; trackType?: 'high' | 'low'; atrPerWeek: number; engineers: number; rush: boolean; legalityRisk: number }): { expected: PartDesign['stats']; costM: number; days: number; confidence: number; lapGainS: number; capAfterM: number; warnings: string[] };
  startProject(s: GameState, p: Parameters<TechApi['previewProject']>[1]): ActionResult<Id>;
  updateProject(s: GameState, id: Id, p: Partial<Pick<DevProject, 'atrPerWeek' | 'engineers' | 'rush'>>): ActionResult;
  cancelProject(s: GameState, id: Id): ActionResult;
  manufacture(s: GameState, designId: Id, qty: number, rush: boolean): ActionResult;
  fitPart(s: GameState, car: 0 | 1, unitId: Id): ActionResult;
  autoFit(s: GameState): void;
  repairUnit(s: GameState, unitId: Id): ActionResult;
  setNextCarFocus(s: GameState, pct: number): ActionResult;
  upgradeFacility(s: GameState, key: FacilityKey): ActionResult;
  facilityInfo(s: GameState, key: FacilityKey): { level: number; next?: { costM: number; days: number; inCap: boolean; /** amortización que suma al tope cada año */ capYearM: number; effectKeys: string[] }; upkeepM: number; effect: string };
  /** I5 auditoría de la parrilla */
  gridAudit(s: GameState): { team: TeamId; partsIntroduced: number; atrPct: number; spendEstM: [number, number]; capLimitM: number; penalties: number; lastUpdates: { round: number; part: PartType; reasonKey: string }[] }[];
  /** I7 */ conceptOptions(s: GameState): { id: 'bold' | 'balanced' | 'safe'; titleKey: string; upside: number; risk: number; costM: number; weeks: number; noteKeys: string[] }[];
  chooseConcept(s: GameState, id: 'bold' | 'balanced' | 'safe'): ActionResult;
  puOptions(s: GameState): { pu: PuId; costM: number; available: boolean; reason?: string; forYear: number }[];
  signPu(s: GameState, pu: PuId, years: number): ActionResult;
  startOwnPuProgram(s: GameState): ActionResult;
  hireEngineers(s: GameState, delta: number): ActionResult;
}

export interface PeopleApi {
  visibleAttrs(s: GameState, id: DriverId): { attrs: Record<string, [number, number]>; overall: [number, number]; potential: [number, number] };
  overall(d: Driver): number;
  marketDrivers(s: GameState, filter?: { series?: string; free?: boolean; maxSalaryM?: number; maxAge?: number }): { driver: Driver; interest: number; askSalaryM: number; reason: string }[];
  marketStaff(s: GameState, role?: StaffRole): { staff: Staff; interest: number; askSalaryM: number }[];
  openNegotiation(s: GameState, kind: 'driver' | 'staff', target: string, forYear: number, as: string): ActionResult<Id>;
  offer(s: GameState, negId: Id, terms: Record<string, number | string | boolean>): ActionResult<Negotiation>;
  closeNegotiation(s: GameState, negId: Id, accept: boolean): ActionResult;
  releaseDriver(s: GameState, id: DriverId): ActionResult<{ costM: number }>;
  releaseStaff(s: GameState, id: StaffId): ActionResult<{ costM: number }>;
  swapDrivers(s: GameState, out: DriverId, inn: DriverId): ActionResult;
  setDriverStatus(s: GameState, first: DriverId | null): ActionResult;
  signAcademy(s: GameState, id: DriverId): ActionResult;
  releaseAcademy(s: GameState, id: DriverId): ActionResult;
  placeJunior(s: GameState, id: DriverId, series: 'F2' | 'F3', team: string): ActionResult;
  /** costo por semana, plazo y costo total de cada tipo de viaje */ scoutTrips(): import('../mgmt/people/scouting').ScoutTrip[];
  assignScout(s: GameState, scout: StaffId, target: { type: 'series' | 'region' | 'driver'; id: string }): ActionResult;
  /** M2 */ seatBoard(s: GameState, year: number): { team: TeamId; seat: 0 | 1; status: 'confirmed' | 'option' | 'rumor' | 'vacant'; driver?: DriverId; until?: number; rumors: { driver: DriverId; credibility: number; sourceKey: string }[] }[];
  /** M3 */ setHouseRules(s: GameState, r: Pick<import('./game').HouseRules, 'pitPriority' | 'swapBackAfterBadStop' | 'racing' | 'newParts'>): ActionResult;
  setPitTraining(s: GameState, t: Team['pit']['training']): ActionResult;
  releaseCost(s: GameState, d: Driver): number;
  staffReleaseCost(s: GameState, p: Staff): number;
  staffBuyout(s: GameState, p: Staff): number;
  staffInterest(s: GameState, p: Staff, team: TeamId): number;
  expectedPos(s: GameState, id: DriverId): number;
  /** evaluación del equipo, -100..100 */
  evalOf(s: GameState, id: DriverId): number;
  duelHeat(s: GameState, team: TeamId): number;
  chemistry(s: GameState, driver: DriverId, staff: StaffId): number;
  engineerRating(s: GameState, team: TeamId, car: 0 | 1): number;
  staffEffect(s: GameState, team: TeamId, role: StaffRole): number;
  personEffect(s: GameState, p: Staff, role?: StaffRole): number;
  crewFor(s: GameState, team: TeamId): { stopMean: number; stopSigma: number; errorProb: number };
  /** cómo quedaría tu equipo de boxes en unas semanas con ese plan: parada típica (s), malas (%), cansancio 0-100 y carreras en el medio */
  pitForecast(s: GameState, plan: Team['pit']['training'], weeks?: number): { tipica: number; malas: number; cansancio: number; carreras: number };
  superLicenceOk(d: Driver, year: number, date?: string): { ok: boolean; reason?: string };
  superPoints(d: Driver, year: number): number;
  academySlots(t: Team): number;
  academyCost(s: GameState, d: Driver): number;
  seatPrice(s: GameState, series: 'F2' | 'F3', team: string): number;
  juniorTeamName(id: string): string;
  juniorTeamLevel(s: GameState, id: string): number;
  rookieEligible(s: GameState, id: DriverId): { ok: boolean; reason?: string };
  rookieFP1Pending(s: GameState, team: TeamId): number;
  promiseText(c: Commitment): string;
  /** un día de pista con un auto de años anteriores */
  tpcTest(s: GameState, id: DriverId): ActionResult;
  promoteStaff(s: GameState, role: StaffRole): ActionResult<{ staffId: StaffId }>;
  offerReading(s: GameState, negId: Id, terms: Record<string, number | string | boolean>): OfferReading;
  pitCrews(s: GameState, team: TeamId): { car: 0 | 1; people: CrewMember[] }[];
}

export interface BusinessApi {
  forecast(s: GameState): { month: string; inM: number; outM: number; cashM: number }[];
  capProjection(s: GameState): { spentM: number; projectedM: number; limitM: number; risk: 'ok' | 'minor' | 'material' };
  prizeEstimate(s: GameState): { pos: number; amountM: number }[];
  sponsorOffers(s: GameState): SponsorOffer[];
  counterSponsor(s: GameState, offerId: Id, askM: number): ActionResult<SponsorOffer>;
  signSponsor(s: GameState, offerId: Id): ActionResult;
  rejectSponsor(s: GameState, offerId: Id): ActionResult;
  dropSponsor(s: GameState, dealId: Id): ActionResult;
  takeLoan(s: GameState, principalM: number, years: number): ActionResult;
  askOwner(s: GameState, amountM: number): ActionResult;
  setBudget(s: GameState, plan: Partial<Record<string, number>>): ActionResult;
  boardView(s: GameState): { confidence: number; mood: string; target: string; sackRisk: number; reasons: Explanation[] };
}

export interface WorldApi {
  agendaOptions(s: GameState): { activity: AgendaActivity; cost: number; available: boolean; reason?: string; targets?: { id: string; label: string }[]; hint: string }[];
  planAgenda(s: GameState, activity: AgendaActivity, target?: string): ActionResult;
  unplanAgenda(s: GameState, id: Id): ActionResult;
  chooseInbox(s: GameState, itemId: Id, choiceId: string): ActionResult;
  markRead(s: GameState, itemId: Id): void;
  answerPress(s: GameState, questionId: Id, optionId: string): ActionResult;
  skipPress(s: GameState): ActionResult;
  vote(s: GameState, proposalId: Id, v: 'yes' | 'no' | 'abstain'): ActionResult;
  lobby(s: GameState, proposalId: Id, team: TeamId, effort: number): ActionResult;
  propose(s: GameState, key: string): ActionResult;
  protest(s: GameState, team: TeamId, part: PartType): ActionResult;
  startIntel(s: GameState, op: { type: IntelOp['type']; target: TeamId }): ActionResult;
  commitments(s: GameState): import('./game').Commitment[];
  renegotiate(s: GameState, commitmentId: Id): ActionResult;
  achievementsList(s: GameState): { id: string; title: string; desc: string; done: boolean; date?: string }[];
}

export type GameApi = CoreApi & TechApi & PeopleApi & BusinessApi & WorldApi;
export type { CircuitId };
