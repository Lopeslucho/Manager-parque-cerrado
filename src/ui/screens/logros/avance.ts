/** Cuánto falta para cada logro. Las cuentas son las mismas de `core/mgmt/world/achievements.ts`; acá sólo se leen para mostrarlas. */
import { CIRCUIT_BY_ID } from '@core/data';
import type { GameState } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import type { IconName } from '@ui/kit';
import { flagN, gpShort, mio, plural, togo } from '../clasificacion/comun';

export type Pieza = { copa: number; alto: number; oro?: boolean } | { placa: IconName };
export interface Avance { v: number; de: number; t: string }
const n = (s: GameState, k: string): number => flagN(s, `world:n.${k}`), sk = (s: GameState): number[] => Object.values(s.manager.skills);
const cuenta = (v: number, de: number, uno: string, varios: string): Avance => ({ v, de, t: `Llevás ${plural(v, uno, varios)} de ${de}.` });
const llega = (v: number, de: number, que: string): Avance => ({ v: Math.max(0, v - de / 2), de: de / 2, t: `Hoy ${que} ${Math.round(v)}; hace falta ${de}.` });

export const ESTANTES: { id: string; title: string; ids: string[] }[] = [
  { id: 'pista', title: 'En la pista', ids: ['firstPoint', 'firstPodium', 'firstWin', 'oneTwo', 'hatTrick', 'grandSlam', 'rainWin', 'comeback', 'winMonaco', 'winMonza', 'winSpa', 'homeWin', 'winBuenosAires', 'streak3', 'streak7', 'wins10', 'wins50', 'rookieWin', 'academyWin', 'veteranPodium', 'teenPoints', 'climb12', 'lastToPoints', 'tenOvertakes', 'double5', 'pit2', 'pit18'] },
  { id: 'titulos', title: 'Campeonatos', ids: ['champTeams', 'champDriver', 'champDouble', 'champ3', 'champ5', 'overTarget', 'smallGiant', 'fullFinish'] },
  { id: 'gente', title: 'Tu gente', ids: ['promoted', 'factoryHappy', 'unity', 'voices', 'mates', 'word10', 'wordClean'] },
  { id: 'oficio', title: 'Tu oficio', ids: ['years5', 'years10', 'loyal', 'nomad', 'secondChance', 'perk1', 'perks8', 'skill90', 'allRound', 'agenda100', 'great20', 'paddock40', 'press25', 'burnout'] },
  { id: 'poder', title: 'Fábrica y política', ids: ['upgrades5', 'ownPu', 'copied', 'rescue', 'voteWon', 'ownRule', 'baReturn', 'protestWon', 'cleared', 'appealWon', 'friends', 'enemies'] },
];
/** Copas: perfil torneado (0 a 7) y alto relativo. Lo que no se gana en un podio es una placa con su herramienta. */
export const PIEZA: Record<string, Pieza> = {
  firstPoint: { placa: 'pizarra' }, firstPodium: { copa: 4, alto: 0.62 }, firstWin: { copa: 0, alto: 0.8 }, oneTwo: { copa: 5, alto: 0.82 }, hatTrick: { copa: 2, alto: 0.84 }, grandSlam: { copa: 3, alto: 0.96 }, rainWin: { copa: 6, alto: 0.74 }, comeback: { copa: 1, alto: 0.78 }, winMonaco: { copa: 7, alto: 0.86 }, winMonza: { copa: 2, alto: 0.9 }, winSpa: { copa: 5, alto: 0.88 }, homeWin: { copa: 0, alto: 0.86 }, winBuenosAires: { copa: 6, alto: 0.88 }, streak3: { copa: 1, alto: 0.7 }, streak7: { copa: 1, alto: 0.95 }, wins10: { copa: 3, alto: 0.78 }, wins50: { copa: 3, alto: 1 }, rookieWin: { copa: 4, alto: 0.76 }, academyWin: { copa: 0, alto: 0.72 }, veteranPodium: { copa: 4, alto: 0.7 },
  teenPoints: { placa: 'casco' }, climb12: { placa: 'sube' }, lastToPoints: { placa: 'parrilla' }, tenOvertakes: { placa: 'rivales' }, double5: { placa: 'auto' }, pit2: { placa: 'pistola' }, pit18: { placa: 'neumatico' },
  champTeams: { copa: 7, alto: 1, oro: true }, champDriver: { copa: 3, alto: 0.98, oro: true }, champDouble: { copa: 5, alto: 1, oro: true }, champ3: { copa: 0, alto: 0.98, oro: true }, champ5: { copa: 6, alto: 1, oro: true }, overTarget: { placa: 'estrella' }, smallGiant: { copa: 2, alto: 0.6 }, fullFinish: { placa: 'llave' },
  promoted: { placa: 'academia' }, factoryHappy: { placa: 'fabrica' }, unity: { placa: 'gente' }, voices: { placa: 'mensaje' }, mates: { placa: 'acuerdo' }, word10: { placa: 'tilde' }, wordClean: { placa: 'escudo' },
  years5: { placa: 'dias' }, years10: { placa: 'historia' }, loyal: { placa: 'corazon' }, nomad: { placa: 'lugar' }, secondChance: { placa: 'repetir' }, perk1: { placa: 'volante' }, perks8: { placa: 'ajustes' }, skill90: { placa: 'medalla' }, allRound: { placa: 'tablero' }, agenda100: { placa: 'agenda' }, great20: { placa: 'sol' }, paddock40: { placa: 'semaforo' }, press25: { placa: 'microfono' }, burnout: { placa: 'alerta' },
  upgrades5: { placa: 'tunel' }, ownPu: { placa: 'motor' }, copied: { placa: 'ojo' }, rescue: { placa: 'finanzas' }, voteWon: { placa: 'politica' }, ownRule: { placa: 'editar' }, baReturn: { placa: 'bandera' }, protestWon: { placa: 'balanza' }, cleared: { placa: 'precinto' }, appealWon: { placa: 'fia' }, friends: { placa: 'personal' }, enemies: { placa: 'muro' },
};
const next = (s: GameState, ok: (c: string) => boolean): Avance | null => { const r = togo(s).find((x) => ok(x.circuit)); return r ? { v: 0, de: 1, t: `Próxima chance: ${gpShort(r)}, el ${fechaCorta(r.dates[1])}.` } : null; };
const camp = (s: GameState, k: 'teams' | 'drivers'): Avance | null => {
  const T = s.season[k], me = k === 'teams' ? T.find((r) => r.id === s.playerTeam) : T.filter((r) => mio(s).drivers.includes(r.id)).sort((a, b) => a.pos - b.pos)[0], top = T.find((r) => r.pos === 1);
  if (!me || !top?.points) return null; const who = k === 'teams' ? 'El equipo va' : `${s.drivers[me.id]?.last} va`;
  return { v: me.pos === 1 ? 0.5 : (me.points / top.points) * 0.5, de: 1, t: me.pos === 1 ? `${who} primero. Falta que termine el año.` : `${who} ${me.pos}.º, a ${plural(top.points - me.points, 'punto', 'puntos')} de la punta.` };
};
const LEE: Record<string, (s: GameState) => Avance | null> = {
  streak3: (s) => cuenta(n(s, 'winRun'), 3, 'victoria seguida', 'victorias seguidas'), streak7: (s) => cuenta(n(s, 'winRun'), 7, 'victoria seguida', 'victorias seguidas'), wins10: (s) => cuenta(n(s, 'wins'), 10, 'victoria', 'victorias'), wins50: (s) => cuenta(n(s, 'wins'), 50, 'victoria', 'victorias'), double5: (s) => cuenta(n(s, 'doubleRun'), 5, 'fecha seguida', 'fechas seguidas'),
  winMonaco: (s) => next(s, (c) => c === 'monaco'), winMonza: (s) => next(s, (c) => c === 'monza'), winSpa: (s) => next(s, (c) => c === 'spa'), winBuenosAires: (s) => next(s, (c) => c === 'buenos-aires') ?? { v: 0, de: 1, t: 'Buenos Aires no está en el calendario. Se vota en la Comisión.' }, homeWin: (s) => next(s, (c) => CIRCUIT_BY_ID[c]?.country === mio(s).base.country),
  champTeams: (s) => camp(s, 'teams'), champDriver: (s) => camp(s, 'drivers'), champ3: (s) => cuenta(s.manager.career.filter((c) => c.pos === 1).length, 3, 'título', 'títulos'), champ5: (s) => cuenta(s.manager.career.filter((c) => c.pos === 1).length, 5, 'título', 'títulos'),
  overTarget: (s) => { const p = s.season.teams.find((r) => r.id === s.playerTeam)?.pos, w = mio(s).board.targetPos; return p && w > 3 ? { v: Math.max(0, 3 + (w - 3) - p + (p <= w ? 1 : 0)), de: Math.max(1, w), t: `Pidieron ${w}.º y vas ${p}.º: hay que terminar ${w - 3}.º o mejor.` } : p ? { v: 0, de: 1, t: `Este año pidieron ${w}.º: no hay tres puestos para mejorar.` } : null; },
  factoryHappy: (s) => llega(s.climate.factoryMorale, 88, 'el ánimo está en'), unity: (s) => llega(s.climate.unity, 88, 'la unidad está en'), voices: (s) => cuenta(s.voices.filter((v) => !v.gone && v.bond >= 68).length, 8, 'voz', 'voces'), mates: (s) => { const l = mio(s).drivers.map((d) => (d ? s.drivers[d]?.relMate ?? 0 : 0)), m = Math.min(...l); return { v: Math.max(0, m), de: 60, t: m < 0 ? 'Hoy se llevan mal.' : m < 25 ? 'Hoy se tratan lo justo.' : 'Se llevan bien. Falta un poco.' }; },
  word10: (s) => cuenta(n(s, 'kept'), 10, 'compromiso cumplido', 'compromisos cumplidos'), wordClean: (s) => cuenta(n(s, 'keptRun'), 5, 'seguido', 'seguidos'),
  years5: (s) => cuenta(s.manager.career.length, 5, 'temporada', 'temporadas'), years10: (s) => cuenta(s.manager.career.length, 10, 'temporada', 'temporadas'), loyal: (s) => cuenta(s.manager.career.filter((c) => c.team === s.playerTeam).length, 5, 'temporada', 'temporadas'), nomad: (s) => cuenta(new Set([...s.manager.career.map((c) => c.team), s.playerTeam]).size, 3, 'equipo', 'equipos'),
  perks8: (s) => cuenta(s.manager.perks.length, 8, 'rasgo', 'rasgos'), skill90: (s) => llega(Math.max(...sk(s)), 90, 'tu mejor habilidad está en'), allRound: (s) => { const l = sk(s).filter((v) => v >= 65).length; return { v: l, de: 6, t: `${l === 0 ? 'Todavía ninguna llega' : l === 1 ? 'Una de seis ya llegó' : `${l} de seis ya llegaron`} a 65.` }; },
  agenda100: (s) => cuenta(n(s, 'agenda'), 100, 'actividad', 'actividades'), great20: (s) => cuenta(n(s, 'great'), 20, 'día redondo', 'días redondos'), paddock40: (s) => cuenta(n(s, 'weekendSlots'), 40, 'hueco', 'huecos'), press25: (s) => cuenta(n(s, 'press'), 25, 'rueda de prensa', 'ruedas de prensa'),
  upgrades5: (s) => cuenta(n(s, 'upgradeHit'), 5, 'mejora acertada', 'mejoras acertadas'), friends: (s) => cuenta(Object.values(mio(s).relTeams).filter((v) => v >= 40).length, 5, 'equipo amigo', 'equipos amigos'), enemies: (s) => cuenta(Object.values(mio(s).relTeams).filter((v) => v <= -40).length, 5, 'equipo en contra', 'equipos en contra'),
};
export const avance = (s: GameState, id: string): Avance | null => { if (s.manager.unemployed && !['years5', 'years10', 'perks8', 'skill90', 'allRound', 'wins10', 'wins50', 'champ3', 'champ5'].includes(id)) return null; try { const a = LEE[id]?.(s) ?? null; return a && a.v >= a.de ? { ...a, v: a.de * 0.98 } : a; } catch { return null; } };
/** los que están más cerca, sin contar los que recién arrancan ni los que nadie busca */
export const cerca = (s: GameState, faltan: string[]): { id: string; a: Avance }[] => faltan.filter((id) => id !== 'enemies' && id !== 'burnout').map((id) => ({ id, a: avance(s, id) })).filter((x): x is { id: string; a: Avance } => !!x.a && x.a.v / x.a.de >= 0.3).sort((x, y) => y.a.v / y.a.de - x.a.v / x.a.de).slice(0, 4);
