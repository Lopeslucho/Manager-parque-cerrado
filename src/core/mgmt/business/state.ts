/**
 * Rama propia del negocio dentro de GameState. Es JSON puro.
 * Se agrega por ampliación de tipos (`biz?`) para no tocar types/game.ts; si main la suma al tipo oficial, se borra el `declare module`.
 */
import type { GameState, Id, ISODate, LedgerCat, TeamId } from '../../types';

export type OwnerKind = 'manufacturer' | 'fund' | 'tycoon' | 'family' | 'energyDrink' | 'corporate' | 'founder';
export interface OwnerState {
  kind: OwnerKind; name: string;
  /** 0-100 */
  wealth: number; ambition: number; patience: number; interference: number; frugality: number;
  /** aporte máximo por año que está dispuesto a poner */
  commitM: number;
  since: ISODate; askedYear: number; askedM: number; lastDemand: ISODate; missedYears: number;
}
export interface DealMeta { events: number; eventsDone: number; eventsDue: number; signedPos: number; warned?: boolean; satLog: { date: ISODate; delta: number; key: string }[] }
export interface OfferMeta { reserveM: number; mood: number; events: number; renewalOf?: Id; counter?: boolean }
export interface PrizeBook { year: number; pos: number; totalM: number; positionM: number; heritageM: number; paidM: number; advancedM: number }
export interface PartsDeal { seller: TeamId; buyer: TeamId; annualM: number; until: number }
export interface CapCase { team: TeamId; year: number; overM: number; pct: number; verdict: 'procedural' | 'minor' | 'material'; stage: 'rumor' | 'offer' | 'closed'; fineM: number; atrPct: number; pointsOff: number; capCutM: number }
export interface CrisisState { stage: 'tight' | 'arrears' | 'admin'; since: ISODate; monthsUnpaid: number; owedM: number; lastPlan?: ISODate; adminUntil?: ISODate; buyerTries: number }
export interface Demand { id: Id; team: TeamId; key: DemandKey; date: ISODate; due?: ISODate; vars: Record<string, string | number>; status: 'asked' | 'promised' | 'kept' | 'broken' | 'refused' }
export type DemandKey = 'seat' | 'cut' | 'sellParts' | 'ownSponsor' | 'fireStaff' | 'showRun' | 'dividend';
export interface SaleState { team: TeamId; stage: 'rumor' | 'talks' | 'signed'; kind: OwnerKind; name: string; priceM: number; next: ISODate; forced: boolean }
export interface Ultimatum { from: number; needPoints: number; by: ISODate; reason: string; rounds: number }
export interface Warning { on: ISODate; reason: string }
export interface JobTerms { salaryM: number; until: number; targetPos: number; from: 'now' | 'nextYear' }
export type YearBook = { year: number; byCat: Partial<Record<LedgerCat, number>>; capM: number; limitM: number; endCashM: number; pos: number };

export interface BizState {
  v: 1;
  owners: Record<TeamId, OwnerState>;
  prizes: Record<TeamId, PrizeBook>;
  heritage: { year: number; top3: TeamId[] }[];
  deals: Record<Id, DealMeta>; offers: Record<Id, OfferMeta>;
  parts: PartsDeal[];
  cases: CapCase[]; carryM: Record<TeamId, number>; capCutM: Record<TeamId, number>;
  /** obras del equipamiento que se amortizan dentro del tope */
  assets: { team: TeamId; year: number; annualM: number }[];
  crisis: Record<TeamId, CrisisState>;
  demands: Demand[]; sales: SaleState[]; ultimatums: Record<TeamId, Ultimatum>; warnings: Record<TeamId, Warning>;
  jobTerms: Record<TeamId, JobTerms>; pendingJob?: { team: TeamId; on: ISODate };
  /** último puesto de constructores de cada equipo: referencia comercial y del directorio */
  lastPos: Record<TeamId, number>;
  /** desde cuándo está el jefe actual en cada equipo (para el período de gracia) */
  bossSince: Record<TeamId, ISODate>;
  books: Record<TeamId, YearBook[]>; openCash: Record<TeamId, number>;
  /** sumas del mes en curso y del año en curso por categoría */
  ytd: Record<TeamId, Partial<Record<LedgerCat, number>>>; seen: Record<TeamId, number>;
  /** Piezas compradas a otro equipo ya facturadas este año: van en `manufacture`, pero son gasto fijo y no salen del presupuesto técnico. */
  partsPaid?: Record<TeamId, number>;
  month: Record<TeamId, { inM: number; outM: number }>;
  mailWeek: { week: ISODate; n: number };
  /** ciclo del mercado publicitario, ~0,85-1,15 */
  market: number;
}

declare module '../../types/game' { interface GameState { biz?: BizState } }

export const emptyBiz = (): BizState => ({
  v: 1, owners: {}, prizes: {}, heritage: [], deals: {}, offers: {}, parts: [], cases: [], carryM: {}, capCutM: {}, assets: [], crisis: {}, demands: [], sales: [], ultimatums: {}, warnings: {},
  jobTerms: {}, lastPos: {}, bossSince: {}, books: {}, openCash: {}, ytd: {}, seen: {}, month: {}, mailWeek: { week: '', n: 0 }, market: 1,
});
/** Rama del negocio; se crea vacía si la partida es vieja. */
export const biz = (s: GameState): BizState => (s.biz ??= emptyBiz());
