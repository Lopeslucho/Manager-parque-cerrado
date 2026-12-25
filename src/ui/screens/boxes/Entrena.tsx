/** Qué entrena la cuadrilla y qué deja cada plan en un mes. La decisión de esta pantalla. */
import type { GameState } from '@core/types';
import { num } from '@core/util/format';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { cx, LinkRow, Meter, Panel, sfx, Switch } from '@ui/kit';
import { animo, cansancio, plantel } from '../pilotos/gente';
import { Cita, Salio } from '../pilotos/Cita';
import { area } from '../personal/datos';
import { puesto } from '../fabrica/taller';
import { crew, futuro, normal, PLAN, type Plan } from './datos';

/** `real`: la parada típica medida en carrera; si todavía no hay, se usa la de la fábrica */
export function Entrena({ s, real }: { s: GameState; real?: number }) {
  const t = s.teams[s.playerTeam]!, hoy = crew(s, t.id), a0 = real || normal(hoy), base = a0 - normal(hoy), rule = s.settings.delegate.pitTraining, solo = rule.mode === 'resolve', chief = plantel(s, t, 'pitCrewChief')[0], f = (['speed', 'consistency', 'rest'] as Plan[]).map((k) => ({ k, x: ((x) => ({ ...x, tipica: x.tipica + base }))(futuro(s, k)) })), jefe = chief?.name ?? 'el interino';
  const elegir = (k: Plan): void => { sfx('tap'); if (k !== t.pit.training && !run((a, g) => a.setPitTraining(g, k), { ok: `Desde mañana: ${PLAN[k].n.toLowerCase()}`, quiet: solo }).ok) return; if (solo) run((a, g) => a.updateSettings(g, { delegate: { ...g.settings.delegate, pitTraining: { ...rule, mode: 'yo' } } }), { ok: `${PLAN[k].n}. Desde ahora lo decidís vos` }); };
  return (
    <Panel strong title="Qué entrenan" note={`Lo que cambia en un mes${f[0]!.x.carreras ? `, con ${f[0]!.x.carreras === 1 ? 'una carrera' : `${f[0]!.x.carreras} carreras`} en el medio` : ''}. Hoy: ${num(a0, 2)} s, ${num(hoy.errorProb * 100, 1)} malas cada cien.`} className="box-entrena">
      <Meter value={t.pit.fatigue} tone="neutral" warnAt={50} badAt={65} label="Cansancio de la cuadrilla" right={cansancio(t.pit.fatigue)} />
      <div role="radiogroup" aria-label="Plan de entrenamiento" className="box-planes">{f.map(({ k, x }) => { const d = x.tipica - a0, e = x.malas - hoy.errorProb * 100, on = t.pit.training === k; return (
        <button key={k} type="button" role="radio" aria-checked={on} className={cx(on && 'es-elegido')} onClick={() => elegir(k)}><b>{PLAN[k].n}{on && <em>{solo ? `lo eligió ${jefe}` : 'en marcha'}</em>}</b><small>{PLAN[k].d}</small>
          <span className="box-deja"><span><strong className={cx('u-dato', d < -0.004 ? 'u-bien' : d > 0.004 && 'u-mal')}>{num(x.tipica, 2)} s</strong><small>parada normal</small></span><span><strong className={cx('u-dato', e < -0.05 ? 'u-bien' : e > 0.05 && 'u-mal')}>{num(x.malas, 1)}</strong><small>malas cada cien</small></span><span><strong>{cansancio(x.cansancio)}</strong><small>al terminar</small></span></span></button>); })}</div>
      <Switch label={`Que lo decida ${chief ? jefe : 'la jefatura de boxes'}`} hint={solo ? 'Cambia el plan solo, según la carga. Si elegís uno, pasa a mandar el tuyo.' : 'Hoy el plan lo fijás vos: queda hasta que lo cambies.'} checked={solo} onChange={(on) => run((a, g) => a.updateSettings(g, { delegate: { ...g.settings.delegate, pitTraining: { ...rule, mode: on ? 'resolve' : 'yo' } } }), { ok: on ? 'Lo decide la jefatura de boxes' : 'Lo decidís vos' })} />
      <div className="box-ir"><p><b>Ir a una práctica.</b> Con vos mirando entrenan mejor: suma en velocidad y en prolijidad, y cansa un poco.</p><Cita s={s} act="pitStopPractice" label="Anotar una práctica" ok="Práctica de paradas: anotada" /><Salio s={s} act="pitStopPractice" que="La última práctica" /></div>
      <div>{chief ? <LinkRow icon="persona" title={chief.name} sub={`Jefatura de boxes, ${area(s, 'pitCrewChief').rank}.º de ${s.teamOrder.length}. Ánimo: ${animo(chief.morale).toLowerCase()}`} onClick={() => navigate('personal', chief.id)} /> : <LinkRow icon="alerta" title="Falta la jefatura de boxes" sub="Lo cubre un interino" onClick={() => navigate('personal', 'pitCrewChief')} />}<LinkRow icon="obra" title={`Centro de paradas, nivel ${t.facilities.pitTraining.level}`} sub={`${puesto(s, 'pitTraining')}.º de la parrilla. Marca hasta dónde pueden llegar`} onClick={() => navigate('fabrica', 'pitTraining')} /></div>
    </Panel>
  );
}
