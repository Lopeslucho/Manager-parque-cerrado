/**
 * Formato de los textos y sucesos del juego. Las plantillas usan {var} y admiten variantes:
 * un banco es `Record<clave, string[]>`; se elige una variante con el RNG de la partida y se evita repetir la última.
 * Variables habituales: {piloto} {pilotoApellido} {companero} {equipo} {rival} {gp} {circuito} {pos} {n} {monto} {fecha} {jefe} {motorista} {staff} {rol}
 */
import type { EffectSpec, GameState, ISODate, InboxKind } from '../core/types/game';
import type { DriverId, StaffId, TeamId } from '../core/types/data';

export type TextBank = Record<string, string[]>;
export type Vars = Record<string, string | number>;

export interface Actors { driver?: DriverId; driver2?: DriverId; staff?: StaffId; team?: TeamId; sponsor?: string; pu?: string }

export interface ChoiceDef {
  id: string; label: string;
  /** pista honesta de lo que implica; nunca el número exacto */
  hint?: string;
  effects: EffectSpec[];                    // target admite '$driver','$driver2','$staff','$team','$sponsor'
  /** etapa siguiente de la historia (o varias con peso) */
  next?: string | { stage: string; weight: number }[];
  /** gancho de código propio en mgmt/world/hooks.ts, p. ej. 'fireStaff', 'openNegotiation', 'swapDrivers' */
  action?: string;
  /** sólo aparece si se cumple */
  when?: (s: GameState, a: Actors) => boolean;
  /** respuesta que llega como correo o noticia */
  reply?: string[];
}
export interface MessageDef {
  kind: InboxKind; from: string; fromRole: string;   // admiten plantillas
  subject: string[]; body: string[]; urgent?: boolean;
  choices?: ChoiceDef[]; expiresDays?: number; defaultChoice?: string;
  /** se aplican al llegar el mensaje */
  effects?: EffectSpec[];
  /** gancho de mgmt/world/hooks.ts al llegar el mensaje */
  action?: string;
  news?: { outlet?: string; headline: string[]; body: string[]; tone: number; big?: boolean };
}
export interface EventDef extends MessageDef {
  id: string; cooldownDays: number; maxPerSeason?: number;
  /** peso relativo hoy; 0 = no puede salir */
  weight: (s: GameState) => number;
  actors?: (s: GameState, rnd: () => number) => Actors | null;
  vars?: (s: GameState, a: Actors) => Vars;
}
export interface StageDef extends MessageDef { delayDays: [number, number]; when?: (s: GameState, a: Actors) => boolean; elseStage?: string; /** sigue sola si no hay choices */ next?: string | { stage: string; weight: number }[]; end?: boolean; outcome?: string }
export interface StorylineDef {
  id: string; title: string; cooldownDays: number; weight: (s: GameState) => number;
  actors: (s: GameState, rnd: () => number) => Actors | null; vars?: (s: GameState, a: Actors) => Vars;
  first: string; stages: Record<string, StageDef>;
}

export interface PressQuestionDef {
  id: string; context: ('prerace' | 'postQuali' | 'postRace' | 'season' | 'launch' | 'silly' | 'crisis' | 'title')[];
  weight: (s: GameState, a: Actors) => number; text: string[]; vars?: (s: GameState, a: Actors) => Vars;
  options: { id: string; tone: 'calm' | 'bold' | 'honest' | 'evasive' | 'attack'; text: string; effects: EffectSpec[]; headline?: string[] }[];
}
export type { EffectSpec, GameState, ISODate };
