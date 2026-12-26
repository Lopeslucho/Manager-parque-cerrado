/**
 * Puerta de entrada de los textos (src/content). El motor no importa los bancos directo: los recibe acá, así las pruebas usan bancos chicos
 * y el juego los completos (ver wire.ts).
 */
import type { Actors, EventDef, PressQuestionDef, StorylineDef, Vars } from '../../../content/types';
import type { AgendaActivity, EffectSpec, FactoryVoice, GameState } from '../../types';

export type PressContext = PressQuestionDef['context'][number];
export interface PressPick {
  def: { id: string }; actors: Actors; vars: Vars; outlet: string; text: string;
  options: { id: string; tone: 'calm' | 'bold' | 'honest' | 'evasive' | 'attack'; text: string; effects: EffectSpec[] }[];
}
export interface WrittenNews { outlet: string; headline: string; body: string; tone: number; big: boolean; variant: number; reactions: { user: string; text: string; likes: number }[] }
export interface AgendaText { name: string; hint: string; good: string[]; ok: string[]; bad: string[] }

export interface ContentBank {
  events: EventDef[]; storylines: StorylineDef[];
  pickPress: ((s: GameState, ctx: PressContext, n: number, rnd: () => number, avoid?: string[]) => PressPick[]) | null;
  pressHeadline: ((def: PressPick['def'], optionId: string, vars: Vars, rnd: () => number) => string | null) | null;
  pressArticle: ((headline: string, tone: number, vars: Vars, rnd: () => number) => { outlet: string; headline: string; body: string; tone: number }) | null;
  writeNews: ((key: string, vars: Vars, rnd: () => number, last?: number) => WrittenNews | null) | null;
  /** variables ricas del guion; pisan a las básicas de vars.ts */
  actorVars: ((s: GameState, a: Actors) => Vars) | null;
  agenda: Partial<Record<AgendaActivity, AgendaText>>;
  achievements: Record<string, { title: string; desc: string }>;
  /** M1: correos de las voces fijas. Plantillas con {hecho}: lo que recuerdan, en minúscula y sin punto */
  voices: Partial<Record<FactoryVoice['role'], { good: string[]; bad: string[] }>>;
  /** M1: frase escrita para un hecho concreto (win, pitError, absent…); null si esa voz no lo comenta o falta una variable */
  voiceLine: ((role: FactoryVoice['role'], trigger: string, vars: Vars, rnd: () => number, mem?: GameState['flags']) => string | null) | null;
  /** Variantes de los correos que se repiten: el asunto i va con el texto i. El texto propio del motor cuenta como una más */
  mails: Record<string, { subject: string[]; body: string[] }>;
  /** M12: texto de cada escena del documental, por clave de momento */
  moments: Record<string, string[]>;
}
const bank: ContentBank = {
  events: [], storylines: [], pickPress: null, pressHeadline: null, pressArticle: null, writeNews: null, actorVars: null, agenda: {}, achievements: {}, voices: {}, voiceLine: null, mails: {}, moments: {},
};
export const content = (): ContentBank => bank;
export function setContent(p: Partial<ContentBank>): void { Object.assign(bank, p); }
