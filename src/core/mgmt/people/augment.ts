/** Consultas y acciones de gente que la interfaz lee por `api` y que todavía no están en types/api.ts. Si main las suma al tipo oficial, este archivo se borra. */
import type { ActionResult, Commitment, Driver, DriverId, GameState, Id, Staff, StaffId, StaffRole, Team, TeamId } from '../../types';
import type { CrewMember } from './crews';
import type { OfferReading } from './negotiation';

declare module '../../types/api' {
  interface PeopleApi {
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
}
