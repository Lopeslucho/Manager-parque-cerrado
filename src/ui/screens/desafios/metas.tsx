/** Objetivos de un desafío en palabras: qué pide, cómo venís y qué medalla te toca. Lo usan esta pantalla y el escritorio. */
import type { GameState } from '@core/types';
import { SCENARIOS, type ScenarioDef } from '@core/mgmt/scenarios';
import { fechaLarga, yearOf } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import type { Medal } from '@app/prefs';
import { cx, Icono, Meter } from '@ui/kit';

export const MEDAL: Record<Medal, string> = { gold: 'Oro', silver: 'Plata', bronze: 'Bronce' };
export const challenge = (id: string | undefined): ScenarioDef | undefined => SCENARIOS.find((x) => x.id === id);
/** Medalla dibujada: anillo y cinta. Vacía mientras no se ganó. */
export function MedalMark({ m, size = 26 }: { m?: Medal; size?: number }) {
  return <svg className={cx('medalla', m ? `es-${m}` : 'es-vacia')} width={size} height={size * 1.2} viewBox="0 0 20 24" role="img" aria-label={m ? `Medalla de ${MEDAL[m].toLowerCase()}` : 'Sin medalla'}><path d="M5.500 1h9l-2.200 8.500H7.700z" className="medalla-cinta" /><circle cx="10" cy="15.500" r="7" className="medalla-disco" />{m && <circle cx="10" cy="15.500" r="4.600" className="medalla-filo" />}</svg>;
}
const ord = (n: number): string => `${num(n)}.º`, base = (k: string): string => k.split(':')[0]!;
/** un valor de la métrica, como se diría en voz alta */
const amount = (k: string, v: number): string => { switch (base(k)) { case 'cash': return dinero(v); case 'capOver': return v > 0 ? `${dinero(v)} pasado` : 'dentro del tope'; case 'teamPos': return ord(v); case 'minMorale': return `moral ${num(v)}`; case 'points': return `${num(v)} ${v === 1 ? 'punto' : 'puntos'}`; case 'podiums': return `${num(v)} ${v === 1 ? 'podio' : 'podios'}`; case 'wins': case 'winAt': return `${num(v)} ${v === 1 ? 'victoria' : 'victorias'}`; default: return v > 0 ? 'hecho' : 'todavía no'; } };
/** «31 de diciembre de 2026» */
export const plazo = (d: string): string => fechaLarga(d).replace(/^\S+ /, '');
const byDate = (d: string): string => (d.endsWith('12-31') ? `antes de que termine ${d.slice(0, 4)}` : `antes del ${plazo(d)}`);
const reach = (k: string, v: number): string => { switch (base(k)) { case 'teamPos': return v === 1 ? 'ganar el campeonato' : `terminar ${ord(v)} o mejor`; case 'minMorale': return `los dos pilotos con moral ${num(v)} o más`; default: return `${amount(k, v)} o más`; } };
/** qué hay que hacer para cada medalla */
export function medalsOf(d: ScenarioDef): { m: Medal; text: string }[] {
  const x = d.medal, out: { m: Medal; text: string }[] = x.by === 'date' ? [{ m: 'gold', text: byDate(x.gold) }, { m: 'silver', text: byDate(x.silver) }] : [{ m: 'gold', text: reach(x.key, x.gold) }, { m: 'silver', text: reach(x.key, x.silver) }];
  if (x.by === 'value' || x.silver < d.deadline) out.push({ m: 'bronze', text: x.by === 'date' ? byDate(d.deadline) : 'cumplir lo pedido' });
  return out;
}
export const span = (d: ScenarioDef): string => { const n = yearOf(d.deadline) - 2025; return n === 1 ? 'una temporada' : `${['', '', 'dos', 'tres', 'cuatro', 'cinco'][n] ?? n} temporadas`; };

export function Goals({ s }: { s: GameState }) {
  const sc = s.scenario, d = challenge(sc?.id);
  if (!sc || !d) return null;
  const raced = s.season.rounds.some((r) => r.status === 'done');
  return (
    <ul className="metas">{sc.goals.map((g, i) => {
      const def = d.goals[i]!, now = def.lower ? g.progress <= g.target : g.progress >= g.target, count = !def.lower && g.target > 1;
      return <li key={g.key} className={cx(g.done && 'es-hecha')}><Icono n={g.done ? 'tilde' : 'cronometro'} size={18} /><div><b>{def.text}</b>{count && !g.done && <Meter size="s" value={Math.max(0, g.progress)} max={g.target} />}<small>{g.done ? 'Cumplido' : base(g.key) === 'teamPos' && !raced ? 'Todavía no se corrió.' : <>Hoy: {amount(g.key, g.progress)}.{def.atEnd && (now ? ' Alcanza, pero se mide al final.' : ' Se mide al final.')}</>}</small></div></li>;
    })}</ul>
  );
}
