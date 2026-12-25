/** El organigrama: vos arriba, tres áreas, y en cada puesto quién lo sostiene y qué lugar ocupa contra los otros diez. */
import type { GameState, Staff, StaffRole } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { cx, Icono, PersonAvatar, sfx, Tip } from '@ui/kit';
import { ROL, plantel } from '../pilotos/gente';
import { area, AREAS, cupo, llamado, llegan, puestos, vence } from './datos';

function Puesto({ s, r, p, sel, onPick, jefe }: { s: GameState; r: StaffRole; p?: Staff; sel: string; onPick: (x: string) => void; jefe?: boolean }) {
  const t = s.teams[s.playerTeam]!, a = area(s, r), id = p?.id ?? r, nx = p ? undefined : llegan(s, r)[0], m = p && llamado(s, p), d = p?.engineerOf ? s.drivers[p.engineerOf] : null;
  const aviso = m ? ['bad', 'Tiene una oferta'] : p?.next ? ['warn', `Se va el ${fechaCorta(p.next.from)}`] : p && vence(s, p) ? ['warn', 'Vence en diciembre'] : p && p.morale < 42 ? ['warn', 'Está mal de ánimo'] : null;
  return (
    <button type="button" aria-pressed={sel === id} onClick={() => { sfx('tap'); onPick(id); }} className={cx('per-puesto', jefe && 'es-jefe', !p && 'es-vacio', sel === id && 'es-elegida', aviso && `es-${aviso[0]}`)}>
      {p ? <PersonAvatar name={p.name} colors={t.colors} size={jefe ? 44 : 36} /> : <span className="per-hueco"><Icono n={nx ? 'reloj' : 'sumar'} size={18} /></span>}
      <span className="per-quien"><small>{ROL[r]}</small><b>{p ? p.name : nx ? nx.name : 'Vacante'}</b>{aviso ? <em>{aviso[1]}</em> : !p ? <em>{nx ? `Llega el ${fechaCorta(nx.next!.from)}` : 'Lo cubre un interino'}</em> : d ? <small>con {d.last}</small> : null}</span>
      <Tip text={`${ROL[r]}: ${a.rank}.º de ${a.all.length} en la parrilla`}><span className={cx('per-pos u-dato', a.rank <= 3 && 'es-alto', a.rank >= 8 && 'es-bajo')}>{a.rank}.º</span></Tip>
    </button>
  );
}
export function Organigrama({ s, sel, onPick }: { s: GameState; sel: string; onPick: (x: string) => void }) {
  const t = s.teams[s.playerTeam]!, hay = puestos(s);
  const fila = (r: StaffRole, jefe?: boolean) => { const l = plantel(s, t, r); return [...l.map((p) => <li key={p.id}><Puesto s={s} r={r} p={p} sel={sel} onPick={onPick} jefe={jefe} /></li>), ...(l.length < cupo(r) ? [<li key={r}><Puesto s={s} r={r} sel={sel} onPick={onPick} jefe={jefe} /></li>] : [])]; };
  return (
    <div className="per-org">
      <div className="per-vos"><span><small>Jefatura del equipo</small><b>{s.manager.name}</b></span></div>
      <div className="per-ramas">{AREAS.map((a) => <section key={a.id}><h3>{a.n}</h3><ul className="per-cabeza">{fila(a.head, true)}</ul><ul className="per-equipo">{a.roles.filter((r) => hay.includes(r)).flatMap((r) => fila(r))}</ul></section>)}</div>
      <p className="per-ley">El número es el lugar de esa área entre los {s.teamOrder.length} equipos, según lo que rinde hoy quien la ocupa.</p>
    </div>
  );
}
