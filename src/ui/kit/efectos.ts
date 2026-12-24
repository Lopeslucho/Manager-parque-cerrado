/** Quién gana y quién pierde con cada opción, dicho en palabras y sin números: el tamaño exacto se conoce después de decidir. */
import type { Choice, EffectSpec, GameState, InboxItem } from '@core/types';
import { SPONSORS } from '@core/data';
import { dinero } from '@core/util/format';

const CLIMA: Record<string, [string, boolean]> = { pressure: ['la presión sobre el equipo', false], unity: ['la unión del equipo', true], leaks: ['las filtraciones', false], factoryMorale: ['la fábrica', true] };
const y = (l: string[]): string => (l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} ${/^(i|hi)[^ae]/i.test(l.at(-1)!) ? 'e' : 'y'} ${l.at(-1)}`);
const actor = (tg: string | undefined, vars: InboxItem['vars']): string | undefined => (tg?.startsWith('$') ? (vars?.[`_a.${tg.slice(1)}`] as string | undefined) : tg);

/** nombre de lo que se mueve, y si subir es bueno */
function what(s: GameState, e: EffectSpec, vars: InboxItem['vars']): [string, boolean] | null {
  const id = actor(e.target, vars), d = id ? s.drivers[id] : undefined, both = !e.target || e.target === 'both' || e.target === 'mates';
  switch (e.type) {
    case 'morale': case 'confidence': return d ? [d.last, true] : both ? ['tus dos pilotos', true] : null;
    case 'relDriver': return e.target === 'mates' ? ['la relación entre tus pilotos', true] : d ? [d.last, true] : both ? ['tus dos pilotos', true] : null;
    case 'cash': return [`${dinero(Math.abs(e.value))} de caja`, true];
    case 'board': return ['el directorio', true];
    case 'reputation': return [e.target === 'team' ? 'el nombre del equipo' : 'tu reputación', true];
    case 'fanbase': return ['la hinchada', true];
    case 'relTeam': return id && s.teams[id] ? [s.teams[id]!.name, true] : null;
    case 'relFIA': return ['la FIA', true];
    case 'politicalCapital': return ['tu peso político', true];
    case 'staffMorale': return id && s.staff[id] ? [s.staff[id]!.name, true] : ['la fábrica', true];
    case 'sponsorSat': { const x = SPONSORS.find((q) => q.id === id || q.id === s.teams[s.playerTeam]!.finance.deals.find((g) => g.id === id)?.sponsorId); return [x?.name ?? 'los patrocinadores', true]; }
    case 'devBoost': return [e.target === 'nextCar' ? 'el auto del año que viene' : 'el desarrollo', true];
    case 'legality': return ['el margen reglamentario', true];
    case 'pitSkill': return ['el equipo de boxes', true];
    case 'fatigue': return [e.target === 'manager' ? 'tu energía' : e.target === 'pit' ? 'el descanso de boxes' : d ? `el descanso de ${d.last}` : 'el descanso de tus pilotos', false];
    case 'flag': return e.target?.startsWith('climate.') ? (CLIMA[e.target.slice(8)] ?? null) : e.target?.startsWith('facility.') ? ['las instalaciones', true] : e.target === 'atr' ? ['tus horas de túnel', true] : null;
  }
}
export function sides(s: GameState, c: Pick<Choice, 'effects'>, vars?: InboxItem['vars']): { gains?: string; loses?: string } {
  const up = new Set<string>(), down = new Set<string>();
  for (const e of c.effects ?? []) { const w = e.value ? what(s, e, vars) : null; if (w) (e.value > 0 === w[1] ? up : down).add(w[0]); }
  return { ...(up.size ? { gains: y([...up]) } : {}), ...(down.size ? { loses: y([...down]) } : {}) };
}
/** opciones de un correo listas para `ChoiceList` */
export const mailChoices = (s: GameState, m: InboxItem): (Choice & { gains?: string; loses?: string })[] => (m.choices ?? []).map((c) => ({ ...c, ...sides(s, c, m.vars) }));
/** lo que se hace si vence sin respuesta: la opción marcada o, si no hay, la primera (igual que el motor) */
export const fallbackChoice = (m: InboxItem): Choice | undefined => m.choices?.find((c) => c.id === m.defaultChoice) ?? m.choices?.[0];
