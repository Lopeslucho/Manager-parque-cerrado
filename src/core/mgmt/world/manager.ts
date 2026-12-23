/** Oficio del mánager: habilidades que crecen con lo que uno hace, experiencia y rasgos que se ganan al llegar a cierto nivel. */
import type { GameState, Manager } from '../../types';
import { clamp } from '../../util/math';
import { addInbox, player } from '../common';

export type Skill = keyof Manager['skills'];
export const SKILL_LABEL: Record<Skill, string> = { technical: 'Técnica', negotiation: 'Negociación', media: 'Prensa', politics: 'Política', motivation: 'Motivación', strategy: 'Estrategia' };
export interface Perk { id: string; skill: Skill; at: number; title: string; desc: string }
/** Los efectos se consultan con hasPerk(s, id) donde corresponda. */
export const PERKS: readonly Perk[] = [
  { id: 'planos', skill: 'technical', at: 58, title: 'Lee los planos', desc: 'Las reuniones técnicas rinden más y no pisan al director técnico.' },
  { id: 'olfato', skill: 'technical', at: 72, title: 'Olfato de ingeniero', desc: 'En la recorrida por la fábrica detectás proyectos que vienen mal encaminados.' },
  { id: 'aval', skill: 'technical', at: 86, title: 'Aval técnico', desc: 'La FIA te da más margen cuando defendés una pieza.' },
  { id: 'cafe', skill: 'negotiation', at: 58, title: 'Primero un café', desc: 'Las charlas para reclutar empiezan mejor.' },
  { id: 'letraChica', skill: 'negotiation', at: 72, title: 'Letra chica', desc: 'En la revisión de cuentas aparece más plata mal gastada.' },
  { id: 'cierre', skill: 'negotiation', at: 86, title: 'Cierra tratos', desc: 'Salir a buscar patrocinador rara vez termina en nada.' },
  { id: 'titular', skill: 'media', at: 58, title: 'Da título', desc: 'Lo que decís en rueda de prensa pega más en la afición.' },
  { id: 'offRecord', skill: 'media', at: 72, title: 'Off the record', desc: 'Te perdonan una contradicción de vez en cuando.' },
  { id: 'relato', skill: 'media', at: 86, title: 'Maneja el relato', desc: 'La presión de la prensa baja más rápido después de un mal domingo.' },
  { id: 'pasillo', skill: 'politics', at: 58, title: 'Política de pasillo', desc: 'El lobby cuesta menos capital político.' },
  { id: 'memoria', skill: 'politics', at: 72, title: 'Memoria de elefante', desc: 'Los favores que te deben valen más.' },
  { id: 'reglamentista', skill: 'politics', at: 86, title: 'Reglamentista', desc: 'Una propuesta tuya entra en agenda con apoyo inicial.' },
  { id: 'vestuario', skill: 'motivation', at: 58, title: 'Maneja el vestuario', desc: 'Las cenas con pilotos casi nunca terminan mal.' },
  { id: 'calma', skill: 'motivation', at: 72, title: 'Calma en el muro', desc: 'La presión del equipo baja un poco cada semana.' },
  { id: 'resistente', skill: 'motivation', at: 86, title: 'Resistente', desc: 'Recuperás más energía cada semana.' },
  { id: 'numeros', skill: 'strategy', at: 58, title: 'Números en la mano', desc: 'El repaso de estrategia deja mejor preparado al muro.' },
  { id: 'rivalesLeidos', skill: 'strategy', at: 72, title: 'Rivales leídos', desc: 'La inteligencia sobre rivales es más precisa.' },
  { id: 'ajedrez', skill: 'strategy', at: 86, title: 'Ajedrecista', desc: 'Tenés una ranura más en las semanas sin carrera.' },
];

/** Suma práctica a una habilidad. `pts` 1 = una actividad común. Cuesta cada vez más. */
export function practice(s: GameState, skill: Skill, pts: number): void {
  const m = s.manager, cur = clamp(m.skills[skill] ?? 45, 0, 100);
  m.skills[skill] = clamp(cur + pts * 0.42 * Math.pow(1 - cur / 104, 0.9), 0, 100); m.xp += Math.max(0, Math.round(pts * 10));
  for (const p of PERKS) if (p.skill === skill && m.skills[skill] >= p.at && !m.perks.includes(p.id)) {
    m.perks.push(p.id);
    addInbox(s, { kind: 'info', from: 'Tu cuaderno', fromRole: player(s).name, subject: `Oficio: ${p.title}`, body: `${SKILL_LABEL[skill]} llegó a ${Math.floor(m.skills[skill])}. ${p.desc}` });
  }
}
/** Rasgos que ya corresponden por el punto de partida, sin correo. */
export function grantInitialPerks(s: GameState): void { for (const p of PERKS) if ((s.manager.skills[p.skill] ?? 0) >= p.at && !s.manager.perks.includes(p.id)) s.manager.perks.push(p.id); }
export const managerLevel = (m: Manager): number => 1 + Math.floor(Math.sqrt(m.xp / 120));
