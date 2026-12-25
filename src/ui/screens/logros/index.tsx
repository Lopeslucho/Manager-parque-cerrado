/** Logros: ¿qué me falta ganar? Una vitrina: lo ganado brilla, lo que falta queda en silueta con lo que pide. */
import { useMemo } from 'react';
import { ACHIEVEMENTS, achievementsList } from '@core/mgmt/world/achievements';
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { fechaCorta, fechaLarga } from '@core/util/dates';
import { cx, Icono, Meter, Modal, Screen, useMobile } from '@ui/kit';
import './logros.css';
import { avance, cerca, ESTANTES, PIEZA } from './avance';
import { Trofeo } from './Trofeo';

type A = ReturnType<typeof achievementsList>[number];
/** los que el juego tenga y esta vitrina todavía no conozca van al último estante */
const sueltos = ACHIEVEMENTS.map((a) => a.id).filter((id) => !ESTANTES.some((e) => e.ids.includes(id)));
export default function Logros({ param }: { param?: string }) {
  const s = useGame(), mobile = useMobile(), L = useMemo(() => achievementsList(s), [s]), by = new Map(L.map((a) => [a.id, a])), won = L.filter((a) => a.done).sort((a, b) => (a.date! < b.date! ? 1 : -1)), near = useMemo(() => cerca(s, L.filter((a) => !a.done).map((a) => a.id)), [s, L]);
  const sel = (param ? by.get(param) : undefined) ?? (mobile ? undefined : (won[0] ?? by.get(near[0]?.id ?? 'firstPoint'))), pick = (id?: string): void => navigate('logros', id, { replace: true });
  const lead = !won.length ? 'La vitrina está vacía. Todos empezaron así, hasta los que hoy no saben dónde poner las copas.' : won.length === L.length ? 'No queda nada por ganar. Habría que inventar algo.' : `Ganaste ${won.length} de ${L.length}. El último: «${won[0]!.title}», el ${fechaLarga(won[0]!.date!).replace(/^\S+ /, '')}.`;
  const ficha = (a: A) => { const av = a.done ? null : avance(s, a.id); return <><div className="log-luz"><Trofeo p={PIEZA[a.id] ?? { placa: 'medalla' }} done={a.done} size={mobile ? 150 : 210} /></div><h2>{a.title}</h2><p>{a.desc}</p>{a.done ? <p className="log-fecha"><Icono n="tilde" size={18} /> Ganado el {fechaLarga(a.date!).replace(/^\S+ /, '')}.</p> : av ? <div className="log-av">{av.v > 0 && <Meter value={(av.v / av.de) * 100} />}<p>{av.t}</p></div> : <p className="u-2">Todavía no.</p>}</>; };
  return (
    <Screen className="log" title="Logros" lead={lead}>
      <div className="log-dos">
        <div>
          {near.length > 0 && <section className="log-cerca"><h2>Lo que tenés más cerca</h2><ul>{near.map(({ id, a }) => <li key={id}><button type="button" className={cx(sel?.id === id && 'es-on')} onClick={() => pick(id)}><b>{by.get(id)!.title}</b><Meter value={(a.v / a.de) * 100} /><span>{a.t}</span></button></li>)}</ul></section>}
          {ESTANTES.map((e, k) => { const ids = [...e.ids, ...(k === ESTANTES.length - 1 ? sueltos : [])].map((id) => by.get(id)).filter((a): a is A => !!a), got = ids.filter((a) => a.done).length; return (
            <section key={e.id} className={cx('log-est', !ids.some((a) => 'copa' in (PIEZA[a.id] ?? {})) && 'es-bajo')}><h2>{e.title} <small>{got} de {ids.length}</small></h2>
              <ul>{ids.map((a) => <li key={a.id}><button type="button" className={cx(a.done && 'es-ganado', sel?.id === a.id && 'es-on')} aria-pressed={sel?.id === a.id} aria-label={`${a.title}. ${a.done ? `Ganado el ${fechaLarga(a.date!)}` : 'Te falta'}`} onClick={() => pick(a.id)}><span className="log-pie"><Trofeo p={PIEZA[a.id] ?? { placa: 'medalla' }} done={a.done} /></span><b>{a.title}</b>{a.done && <small>{fechaCorta(a.date!)} de {a.date!.slice(0, 4)}</small>}</button></li>)}</ul>
            </section>
          ); })}
        </div>
        {!mobile && sel && <aside className="log-ficha" aria-live="polite" key={sel.id}>{ficha(sel)}</aside>}
      </div>
      {mobile && <Modal open={!!sel} onClose={() => pick()} label={sel?.title}><div className="log-ficha">{sel && ficha(sel)}</div></Modal>}
    </Screen>
  );
}
