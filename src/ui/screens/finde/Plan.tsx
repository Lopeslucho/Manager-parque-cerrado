/** Plan del domingo: cuándo para cada auto, y qué hacemos si pasa lo que casi siempre pasa. */
import { useState } from 'react';
import type { GameState, PlanTrigger, SessionKey, StrategyPlan } from '@core/types';
import { run } from '@app/store';
import { Button, cx, EmptyState, Segmented, toast, TYRE_COLOR } from '@ui/kit';
import { gomas, n1, riesgo } from '../carrera/textos';
import { pilotoDe, SI_PASA, useConsulta } from './datos';

export const firma = (p: StrategyPlan | null | undefined): string => (p ? p.stints.map((x) => `${x.kind}${x.endLap}`).join('-') : '');
export function CintaPlan({ p, n, alto }: { p: StrategyPlan; n: number; alto?: boolean }) {
  return <div className={cx('fin-plan-cinta', alto && 'es-alta')} role="img" aria-label={p.stints.map((x) => `${gomas(x.kind)} hasta la vuelta ${x.endLap}`).join(', ')}>{p.stints.map((x, k) => { const a = k ? p.stints[k - 1]!.endLap : 0; return <i key={k} style={{ width: `${((x.endLap - a) / n) * 100}%`, background: TYRE_COLOR[x.kind] }}><b>{x.kind}</b>{k < p.stints.length - 1 && <span>{x.endLap}</span>}</i>; })}</div>;
}
const describe = (p: StrategyPlan): string => { const l = p.stints.slice(0, -1).map((x) => x.endLap); return l.length ? `${l.length === 1 ? 'Una parada' : `${['', '', 'Dos', 'Tres', 'Cuatro'][l.length] ?? l.length} paradas`}: ${l.map((x) => `vuelta ${x}`).join(' y ')}` : 'Sin parar'; };
export function Plan({ s }: { s: GameState }) {
  const w = s.weekend!, falta = w.sessions.filter((k) => k !== 'RACE' && !w.done.includes(k)), listo = !falta.length, usados = s.teams[s.playerTeam]!.cars.map((c) => c.tyreSets.filter((x) => x.returned).length).join(), c = useConsulta(s, 'RACE' as SessionKey, usados), [i, setI] = useState<0 | 1>(0);
  if (c === 'falla') return <EmptyState icon="alerta" title="El muro no pudo hacer la cuenta">Volvé a entrar a esta pantalla. En la carrera, tu jefe de estrategia arma el plan igual.</EmptyState>;
  if (!c) return <p className="fin-espera" role="status">El muro está probando planes</p>;
  const N = c.vueltas, planes = c.planes[i], puesto = w.chosen[i], base = Math.min(...planes.map((p) => p.expectedTime ?? 1e9)), actual = puesto ?? planes[0] ?? null, trig = actual?.triggers ?? [];
  const guardar = (car: 0 | 1, p: StrategyPlan): boolean => { const r = run((a, g) => a.chooseStrategy(g, car, p), { quiet: true }); return (r as { ok?: boolean } | undefined)?.ok !== false; };
  const elegir = (p: StrategyPlan): void => { if (guardar(i, { ...p, triggers: trig })) toast(`${pilotoDe(s, i)}: ${describe(p).toLowerCase()}`, { tone: 'ok' }); };
  const responder = (when: PlanTrigger['when'], optionId: string | null, tramo?: [number, number]): void => {
    if (!actual) return; const q = SI_PASA.find((x) => x.when === when)!, viejo = trig.find((t) => t.when === when), [a, b] = tramo ?? (viejo ? [viejo.fromLap, viejo.toLap] : q.tramo(N, actual).map(Math.round) as [number, number]);
    guardar(i, { ...actual, triggers: [...trig.filter((t) => t.when !== when), ...(optionId ? [{ when, fromLap: a, toLap: b, optionId }] : [])] });
  };
  return (
    <div className="fin-plan">
      <div className="fin-plan-cab"><Segmented label="Qué auto" value={i} options={[{ value: 0, label: pilotoDe(s, 0) }, { value: 1, label: pilotoDe(s, 1) }]} onChange={(x) => setI(x as 0 | 1)} />{!listo && <p>Es lo que el muro piensa hoy, con {falta.length === 1 ? 'una sesión' : `${falta.length} sesiones`} por delante. Se elige cuando termine la clasificación, con los juegos que queden.</p>}</div>
      <div className="fin-plan-cuerpo">
        <section><h2>{actual ? describe(actual) : 'Sin planes'}</h2>
          <ul className="fin-planes">{planes.map((p, k) => { const es = firma(p) === firma(actual), d = (p.expectedTime ?? base) - base; return <li key={p.id} className={cx(es && 'es-si')}><button type="button" aria-pressed={es} disabled={!listo} onClick={() => elegir(p)}><CintaPlan p={p} n={N} alto={es} /><span><b>{d < 0.5 ? 'El más rápido' : `${n1(d)} s más lento`}</b><small>{[...(p.risk !== undefined ? [riesgo(p.risk)] : []), k === 0 && !puesto ? 'es el que usa el muro si no elegís' : ''].filter(Boolean).join(' · ')}</small></span></button></li>; })}</ul>
          <div className="fin-plan-eje"><span>Largada</span><span>Vuelta {N}</span></div>
        </section>
        <section className="fin-si"><h2>Si pasa…</h2><p className="car-nota">En la carrera, la pregunta llega con tu respuesta ya marcada y la confirmás con una tecla. Nada se hace solo.</p>
          <ul>{SI_PASA.map((q) => { const t = trig.find((x) => x.when === q.when); return (
            <li key={q.when} className={cx(t && 'es-si')}><div className="fin-si-t"><b>{q.titulo}</b><small>{q.ayuda}</small></div>
              <Segmented size="s" label={q.titulo} value={t?.optionId ?? ''} options={[...q.opciones.map((o) => ({ value: o.id, label: o.texto })), { value: '', label: 'Lo decido ahí' }]} onChange={(x) => listo && responder(q.when, x || null)} />
              {t && <Tramo key={`${t.fromLap}-${t.toLap}`} n={N} a={t.fromLap} b={t.toLap} poner={(a, b) => responder(q.when, t.optionId, [a, b])} />}</li>); })}</ul>
          {listo && actual && trig.length > 0 && <Button size="s" onClick={() => { const o = (1 - i) as 0 | 1, p = w.chosen[o] ?? c.planes[o][0]; if (p && guardar(o, { ...p, triggers: trig })) toast(`Mismas respuestas para ${pilotoDe(s, o)}`, { tone: 'ok' }); }}>Usar lo mismo con {pilotoDe(s, (1 - i) as 0 | 1)}</Button>}
        </section>
      </div>
    </div>
  );
}
function Tramo({ n, a, b, poner }: { n: number; a: number; b: number; poner: (a: number, b: number) => void }) {
  const [x, setX] = useState(a), [y, setY] = useState(b), fin = (): void => { if (x !== a || y !== b) poner(Math.min(x, y), Math.max(x, y)); };
  return (
    <div className="fin-tramo"><span>Entre la <b className="u-dato">{Math.min(x, y)}</b> y la <b className="u-dato">{Math.max(x, y)}</b></span>
      <div className="fin-tramo-via" style={{ '--a': `${(Math.min(x, y) / n) * 100}%`, '--b': `${(Math.max(x, y) / n) * 100}%` } as React.CSSProperties}><i /><input type="range" aria-label="Desde la vuelta" min={1} max={n} value={x} onChange={(e) => setX(Number(e.target.value))} onPointerUp={fin} onKeyUp={fin} onBlur={fin} /><input type="range" aria-label="Hasta la vuelta" min={1} max={n} value={y} onChange={(e) => setY(Number(e.target.value))} onPointerUp={fin} onKeyUp={fin} onBlur={fin} /></div></div>
  );
}
