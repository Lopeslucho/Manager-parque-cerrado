/** Agenda: ¿en qué gasto la semana? Un planificador de papel, lo que se puede hacer y lo que queda sin atender. */
import { useMemo, useState } from 'react';
import type { AgendaActivity, AgendaSlot, GameState } from '@core/types';
import { freeSlots, raceBoosts, suggest } from '@core/mgmt/world/agenda';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run, useGame } from '@app/store';
import { addDays, dayOf, mesLargo, monthOf, weekday } from '@core/util/dates';
import { num } from '@core/util/format';
import { Button, cx, EmptyState, IconButton, Icono, Meter, Notice, Panel, say, Screen, Segmented } from '@ui/kit';
import './agenda.css';
import { chance, gpShort, plural } from '../clasificacion/comun';
import { falta, GRUPOS, lunes, mejorBlanco, MUEVE, nombre, reparto, semanas, type Opcion } from './semana';

const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], TIER: Record<string, [string, string]> = { bad: ['Salió mal', 'es-mal'], ok: ['Pasó', 'es-pasa'], good: ['Salió bien', 'es-bien'], great: ['Salió muy bien', 'es-muy'] };
const conQuien = (s: GameState, p: AgendaSlot): string => { const t = p.target; if (!t) return ''; const d = s.drivers[t]; return d ? `${d.first} ${d.last}` : s.teams[t]?.name ?? s.staff[t]?.name ?? (() => { const o = query('agendaOptions', (a) => a.agendaOptions(s), []).find((x) => x.activity === p.activity)?.targets?.find((x) => x.id === t)?.label; return o ? o.split(' · ')[0]! : ''; })(); };

function Semana({ s }: { s: GameState }) {
  const a = s.agenda, free = freeSlots(s), L = lunes(s), rondas = s.season.rounds.filter((r) => r.status !== 'cancelled'), hz = query('horizon', (x) => x.horizon(s), []).filter((h) => h.date && h.key !== 'hz.race' && h.key !== 'hz.sprint' && h.key !== 'hz.commitment' || (h.key === 'hz.commitment' && h.date)), days = [...Array(7).keys()].map((i) => addDays(a.week, i));
  const log = a.log.filter((x) => x.week === a.week);
  return (
    <section className="age-plan" data-papel aria-label="Tu semana">
      <header><h2>Semana del {dayOf(a.week)} de {mesLargo(monthOf(a.week))}</h2>
        <p className="age-ran" aria-label={`${plural(free, 'ranura libre', 'ranuras libres')} de ${a.slots}`}>{[...Array(Math.max(a.slots, a.planned.length)).keys()].map((i) => <i key={i} className={cx(i >= free && 'es-usada')} />)}<span>{free ? `${plural(free, 'ranura libre', 'ranuras libres')}` : 'Semana completa'}</span></p></header>
      <ol>{days.map((d) => {
        const past = d < s.date, hoy = d === s.date, gp = rondas.find((r) => d >= r.dates[0] && d <= r.dates[1]), it = [...log, ...a.planned].filter((p) => String(p.vars?.on ?? '') === d), ev = hz.filter((h) => h.date === d).slice(0, 2);
        return <li key={d} className={cx(past && 'es-pasado', hoy && 'es-hoy', gp && 'es-gp')}><div className="age-dia"><b>{dayOf(d)}</b><span>{DIA[weekday(d)]}</span></div>
          {gp && <p className="age-gp">{d === gp.dates[0] ? <><b>{gpShort(gp)}</b><span>{gp.sprint ? 'Libres y clasificación sprint' : 'Libres'}</span></> : <span>{d === gp.dates[1] ? 'Carrera' : gp.sprint ? 'Sprint y clasificación' : 'Clasificación'}</span>}</p>}
          {it.map((p) => <div key={p.id} className={cx('age-cita', p.done && (TIER[String(p.vars?.tier)]?.[1] ?? 'es-pasa'))}><b>{nombre(p.activity)}</b>{conQuien(s, p) && <span>{conQuien(s, p)}</span>}{p.done ? <small>{TIER[String(p.vars?.tier)]?.[0] ?? 'Hecho'}</small> : <IconButton icon="cerrar" label={`Sacar ${nombre(p.activity).toLowerCase()}`} size="s" onClick={() => run((k, g) => k.unplanAgenda(g, p.id), { ok: 'Sacado de la agenda' })} />}</div>)}
          {ev.map((h, i) => <button key={i} type="button" className="age-ev" onClick={() => h.link && navigate(h.link.screen, h.link.id)}>{say(h.key, h.vars)}</button>)}</li>;
      })}</ol>
      <footer><div className="age-ene"><span>Energía</span><div><i className="es-hoy" style={{ width: `${a.energy}%` }} /><i className="es-lim" /><i className="es-lunes" style={{ left: `${L.energy}%` }} /></div><p><b>{num(a.energy)}</b> hoy, <b>{num(L.energy)}</b> el lunes{a.energy < 25 ? '. Con menos de 25 perdés una ranura y todo te sale peor' : L.energy < 25 ? '. El lunes vas a tener una ranura menos' : ''}.</p></div></footer>
    </section>
  );
}
/** Barra de resultados: mal, pasa, bien, muy bien. */
const Reparto = ({ r, big }: { r: ReturnType<typeof reparto>; big?: boolean }) => <span className={cx('age-rep', big && 'es-big')} role="img" aria-label={`Sale mal ${chance(r.mal)}, bien ${chance(r.bien + r.muy)}`}><i className="es-mal" style={{ flexGrow: r.mal }} /><i className="es-pasa" style={{ flexGrow: r.pasa }} /><i className="es-bien" style={{ flexGrow: r.bien }} /><i className="es-muy" style={{ flexGrow: r.muy }} /></span>;

function Fila({ s, o, open, onOpen }: { s: GameState; o: Opcion; open: boolean; onOpen: () => void }) {
  const best = useMemo(() => mejorBlanco(s, o), [s, s.date, o.activity, o.targets?.length]), [t, setT] = useState<string | undefined>(best), tg = o.targets?.some((x) => x.id === t) ? t : best, r = reparto(s, o.activity, tg), on = s.agenda.planned.some((p) => p.activity === o.activity && !p.done), E = lunes(s, o.activity);
  const plan = (): void => { if (run((k, g) => k.planAgenda(g, o.activity, tg), { ok: `${nombre(o.activity)}: anotado` }).ok) onOpen(); };
  return (
    <li className={cx('age-op', open && 'es-abierta', !o.available && 'es-no', on && 'es-anotada')}>
      <button type="button" aria-expanded={open} onClick={onOpen}><span className="age-op-n"><b>{nombre(o.activity)}</b><small>{on ? 'Anotada esta semana' : !o.available && o.reason ? o.reason : MUEVE[o.activity][0]}</small></span><em className={cx(r.need >= 0.7 && 'es-urge', r.need < 0.25 && 'es-espera')}>{falta(r.need)}</em><Reparto r={r} /></button>
      {open && <div className="age-det">
        <p>{o.hint}</p>
        {o.targets && o.targets.length > 0 && (o.targets.length <= 3 ? <Segmented label="Con quién" value={tg ?? ''} onChange={setT} block options={o.targets.map((x) => ({ value: x.id, label: x.label.split(' · ')[0]! }))} /> : <ul className="age-quien u-scroll" role="radiogroup" aria-label="Con quién">{o.targets.map((x) => { const [n, extra] = x.label.split(' · '), q = reparto(s, o.activity, x.id); return <li key={x.id}><button type="button" role="radio" aria-checked={x.id === tg} onClick={() => setT(x.id)}><span>{n}<small>{extra}</small></span><em>{falta(q.need)}</em></button></li>; })}</ul>)}
        <div className="age-prev"><Reparto r={r} big /><p>Sale bien <b>{chance(r.bien + r.muy)}</b>, mal <b>{chance(r.mal)}</b>.{r.fresh < 0.6 ? ' Lo hiciste hace poco, por eso rinde menos.' : ''}{s.agenda.energy < 45 ? ' Tu cansancio le resta.' : ''}</p>
          <dl><div><dt>Ranuras</dt><dd>{o.cost}</dd></div><div><dt>Energía</dt><dd>{o.activity === 'rest' ? '+10 a +22' : `−${r.energy}`}</dd></div><div><dt>El lunes quedás con</dt><dd>{num(E.energy)}</dd></div></dl></div>
        <Button kind="primary" size="s" disabled={!o.available} why={o.reason} onClick={plan}>Anotarla</Button>
      </div>}
    </li>
  );
}
function Afuera({ s, opts }: { s: GameState; opts: Opcion[] }) {
  const taken = new Set([...s.agenda.planned, ...s.agenda.log.filter((x) => x.week === s.agenda.week)].map((p) => p.activity)), rest = opts.filter((o) => o.activity !== 'rest' && !taken.has(o.activity) && (o.available || /ranura/.test(o.reason ?? ''))).map((o) => ({ o, r: reparto(s, o.activity, mejorBlanco(s, o)) })).filter((x) => x.r.need * x.r.fresh > 0.22).sort((a, b) => b.r.need * b.r.fresh - a.r.need * a.r.fresh).slice(0, 5);
  return <Panel title="Lo que dejás para otra semana" note="Lo que más falta hace y no está anotado."><ul className="age-fuera">{rest.map(({ o, r }) => <li key={o.activity}><b>{nombre(o.activity)}</b><span>{MUEVE[o.activity][1]}.</span><em className={cx(r.need >= 0.7 && 'es-urge')}>{falta(r.need)}</em></li>)}{!rest.length && <li><span>Nada importante queda afuera.</span></li>}</ul></Panel>;
}
/** Lo que tus horas ya le sumaron a la próxima carrera: se gasta ahí. */
function Ventaja({ s }: { s: GameState }) {
  const b = raceBoosts(s), r = s.season.rounds.find((x) => x.status !== 'done' && x.status !== 'cancelled'), l = [[b.setup, 'Puesta a punto', 'Tus ingenieros llegan mejor preparados al viernes'], [b.strategy, 'Estrategia', 'El muro llega con más escenarios estudiados']].filter((x) => (x[0] as number) >= 0.5) as [number, string, string][];
  if (!r || !l.length) return null;
  return <Panel title={`Lo que ya sumaste para ${gpShort(r)}`}><div className="age-ven">{l.map(([v, n, d]) => <div key={n}><Meter label={n} value={v * 10} right={`${num(v, 1)} de 10`} /><p className="u-3 u-chico">{d}</p></div>)}</div></Panel>;
}
function Hechas({ s }: { s: GameState }) {
  const [all, setAll] = useState(false), l = s.agenda.log.slice(0, all ? 40 : 6);
  if (!l.length) return null;
  const n = s.agenda.log.length, ok = s.agenda.log.filter((x) => x.vars?.tier === 'good' || x.vars?.tier === 'great').length;
  return <Panel title="Cómo te fue" note={`De las últimas ${n}, ${ok} salieron bien.`}><ol className="age-log">{l.map((p) => <li key={p.id} className={TIER[String(p.vars?.tier)]?.[1]}><time>{dayOf(String(p.vars?.on ?? p.week))} {mesLargo(monthOf(String(p.vars?.on ?? p.week))).slice(0, 3)}</time><div><b>{nombre(p.activity)}</b><p>{String(p.vars?.text ?? '')}</p></div></li>)}</ol>{n > 6 && <Button kind="ghost" size="s" onClick={() => setAll(!all)}>{all ? 'Ver menos' : 'Ver las anteriores'}</Button>}</Panel>;
}
export default function Agenda({ param }: { param?: string }) {
  const s = useGame(), [open, setOpen] = useState<AgendaActivity | null>((param as AgendaActivity) || null), opts = query('agendaOptions', (a) => a.agendaOptions(s), []), sug = suggest(s), free = freeSlots(s), next = semanas(s);
  if (s.manager.unemployed) return <Screen title="Agenda"><EmptyState icon="agenda" title="Tenés la agenda vacía">Cuando vuelvas a dirigir un equipo, cada semana vas a repartir pocas horas entre mucha gente.</EmptyState></Screen>;
  const lead = s.weekend ? 'El fin de semana tenés cuatro huecos en la pista. El resto espera al lunes.' : s.agenda.energy < 25 ? 'Llegás sin energía: todo sale peor. Una semana de descanso rinde más que otra reunión.' : free ? 'Cada cosa te cuesta horas y energía. Lo que no hagas, alguien lo va a notar.' : 'Podés cambiar lo que todavía no pasó.';
  return (
    <Screen className="age" title={s.weekend ? 'Esta semana se corre' : free ? `Te ${free === 1 ? 'queda' : 'quedan'} ${plural(free, 'hueco', 'huecos')} esta semana` : 'Tu semana está completa'} lead={lead}>
      <Semana s={s} />
      {s.weekend && <Notice action={<Button size="s" onClick={() => navigate('finde')}>Ir al fin de semana</Button>}>Hay carrera: lo que hagas entre jueves y domingo se decide en la pista.</Notice>}
      <div className="age-cuerpo">
        <section className="age-ops" aria-labelledby="age-ops-t"><header><h2 id="age-ops-t">¿Con quién la pasás?</h2><p>La barra es cómo puede salir: <i className="es-mal" /> mal, <i className="es-pasa" /> sin pena ni gloria, <i className="es-bien" /> bien, <i className="es-muy" /> muy bien.</p></header>
          {sug && free > 0 && <button type="button" className="age-sug" onClick={() => setOpen(sug.activity)}><Icono n="gente" size={18} /><span><b>Tu jefa de gabinete</b> haría esto: {nombre(sug.activity).toLowerCase()}.</span><Icono n="chevDer" size={16} /></button>}
          <div className="age-grupos">{GRUPOS.map((g) => <div key={g.id}><h3>{g.name}</h3><ul>{g.list.map((a) => opts.find((o) => o.activity === a)).filter((o): o is Opcion => !!o).map((o) => <Fila key={o.activity} s={s} o={o} open={open === o.activity} onOpen={() => setOpen(open === o.activity ? null : o.activity)} />)}</ul></div>)}</div>
        </section>
        <aside>
          <Afuera s={s} opts={opts} />
          <Ventaja s={s} />
          <Panel title="Las que vienen"><ol className="age-sem">{next.map((w) => <li key={w.monday}><time>{dayOf(w.monday)} {mesLargo(monthOf(w.monday)).slice(0, 3)}</time><span>{w.race ?? w.kind}</span><em>{plural(w.slots, 'ranura', 'ranuras')}</em></li>)}</ol></Panel>
          <Hechas s={s} />
        </aside>
      </div>
    </Screen>
  );
}
