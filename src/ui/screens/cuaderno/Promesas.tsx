/** El libro de compromisos: qué prometiste, a quién, cuánto falta y si hoy lo estás cumpliendo. */
import type { Commitment, GameState } from '@core/types';
import { bossName } from '@core/mgmt/world/vars';
import { run } from '@app/store';
import { diffDays, fechaCorta, fechaLarga } from '@core/util/dates';
import { ask as preguntar, Button, cx, EmptyState, Icono, Panel, say, type IconName } from '@ui/kit';
import { plural } from '../clasificacion/comun';
import { corrido, vaBien } from './punteria';

const A: Record<Commitment['to']['kind'], [string, IconName]> = { driver: ['Piloto', 'casco' as IconName], staff: ['Tu gente', 'gente'], board: ['Los dueños', 'directorio'], sponsor: ['Patrocinador', 'maletin'], press: ['La prensa', 'microfono'], team: ['Otro equipo', 'acuerdo'] };
const quien = (s: GameState, c: Commitment): string => { const { kind, id } = c.to; return kind === 'driver' ? s.drivers[id]?.last ?? 'Un piloto' : kind === 'staff' ? s.staff[id]?.name ?? 'Alguien del equipo' : kind === 'team' ? bossName(s, id) : kind === 'sponsor' ? String(c.vars.patrocinador ?? 'Un patrocinador') : A[kind][0]; };
const RIESGO: Record<Commitment['to']['kind'], string> = { driver: 'Si no cumplís, se enoja y puede pedir irse', staff: 'Si no cumplís, pierde las ganas', board: 'Si no cumplís, baja la confianza de los dueños', sponsor: 'Si no cumplís, la marca queda molesta', press: 'Si no cumplís, sale publicado', team: 'Si no cumplís, se acuerdan en la próxima votación' };
const FIN: Record<string, [string, string]> = { kept: ['Cumpliste', 'es-bien'], broken: ['No cumpliste', 'es-mal'], renegotiated: ['La cambiaste', ''], void: ['Quedó sin efecto', ''] };
const fijo = (c: Commitment): string | undefined => (c.metric === 'world.vote' ? 'La palabra de un voto se cumple o se rompe' : c.metric === 'biz:pointsSince' ? 'Un ultimátum no se negocia' : c.vars.renegociado ? 'Ya la cambiaste una vez' : undefined);
export function Promesas({ s, focus }: { s: GameState; focus?: string }) {
  const open = s.commitments.filter((c) => c.status === 'open').sort((a, b) => a.due.localeCompare(b.due)), old = s.commitments.filter((c) => c.status !== 'open' && c.status !== 'void').reverse(), kept = old.filter((c) => c.status === 'kept').length, broken = old.filter((c) => c.status === 'broken').length;
  const change = async (c: Commitment): Promise<void> => { if (await preguntar({ title: '¿Pedir que te la cambien?', body: <p>{say(c.textKey, c.vars)}. Pueden aceptar algo más liviano o más tarde, pero sólo se pide una vez y si no hay un motivo de fuerza mayor les va a caer mal.</p>, options: [{ id: 'si', label: 'Pedirlo', kind: 'primary' }, { id: 'no', label: 'Voy a cumplir' }] }) === 'si') run((a, g) => a.renegotiate(g, c.id)); };
  return (
    <div className="cua-libro">
      <header><h2>{!open.length ? 'No le debés nada a nadie.' : open.every(vaBien) ? 'Hoy las estás cumpliendo todas.' : `Hoy no estarías cumpliendo ${open.filter((c) => !vaBien(c)).length} de ${open.length}.`}</h2>{kept + broken > 0 && <p>Hasta acá cumpliste {kept} de {plural(kept + broken, 'promesa', 'promesas')}.</p>}</header>
      {open.length > 0 && <ol className="cua-prom">{open.map((c) => { const ok = vaBien(c), why = fijo(c) ?? (s.flags[`world:reneg.${c.id}`] ? 'Ya la cambiaste una vez' : undefined); return (
        <li key={c.id} className={cx(c.id === focus && 'es-on')}><span className="cua-a"><Icono n={A[c.to.kind][1]} size={20} /><b>{quien(s, c)}</b></span>
          <div><h3>{say(c.textKey, c.vars)}</h3><p>{RIESGO[c.to.kind]}.</p><div className="cua-plazo"><i><b style={{ width: `${corrido(s, c) * 100}%` }} /></i><span>Prometido el {fechaCorta(c.madeOn)}</span><span>Vence el {fechaLarga(c.due)}. {diffDays(s.date, c.due) <= 0 ? 'Es hoy' : `Faltan ${plural(diffDays(s.date, c.due), 'día', 'días')}`}</span></div></div>
          <strong className={ok ? 'es-bien' : 'es-mal'}>{ok ? 'Hoy se cumple' : 'Hoy no se cumple'}</strong><Button size="s" kind="ghost" disabled={!!why} why={why} onClick={() => void change(c)}>Pedir un cambio</Button></li>); })}</ol>}
      {!open.length && !old.length && <EmptyState icon="acuerdo" title="Sin promesas">Lo que le prometas a un piloto, a los dueños, a una marca o a la prensa se anota acá con fecha.</EmptyState>}
      {old.length > 0 && <Panel title="Las que ya se cerraron"><ul className="cua-viejas">{old.slice(0, 24).map((c) => <li key={c.id} className={cx(c.id === focus && 'es-on')}><strong className={FIN[c.status]?.[1]}>{FIN[c.status]?.[0]}</strong><b>{say(c.textKey, c.vars)}</b><span>{quien(s, c)}</span><time>{fechaCorta(c.due)} de {c.due.slice(0, 4)}</time></li>)}</ul></Panel>}
    </div>
  );
}
