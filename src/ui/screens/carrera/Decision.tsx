/** Tarjeta de decisión: qué pasa, qué se puede hacer, qué dice el muro y cuánta pista queda para contestar. */
import { useEffect, useRef } from 'react';
import { useHotkeys } from '@app/hotkeys';
import type { Decision } from '@app/raceLoop';
import { cx, Icono, KeyHint, sfx } from '@ui/kit';
import { usePulso, useUi, useVivo } from './sesion';
import { chance, decision, rango, riesgo } from './textos';

const TECLAS = ['q', 'w', 'e'];
export function Tarjeta() {
  const v = useVivo(), d = useUi((u) => u.decision); return d ? <Abierta key={d.id} v={v} d={d} /> : null;
}
function Abierta({ v, d }: { v: ReturnType<typeof useVivo>; d: Decision }) {
  const f = usePulso(200), t = decision(v, d), quedan = Math.max(0, d.expiresAt - f.t), total = useRef(Math.max(1, d.expiresAt - d.event.t)), parado = useUi((u) => !u.playing), car = d.event.car, ref = useRef<HTMLElement>(null);
  const elegir = (id: string): void => { sfx('confirm'); v.loop.decide(d.id, id); }, rec = d.recommended;
  useEffect(() => { sfx('notify'); if (car !== undefined && v.esMio.has(car)) v.foco.setState({ car }); }, [v, car]);
  useHotkeys([...d.options.slice(0, 3).map((o, k) => ({ k: TECLAS[k]!, label: t.opciones[k]?.texto ?? '', group: 'Pantalla' as const, run: () => elegir(o.id) })), { k: 'enter', label: 'Aceptar lo que dice el muro', group: 'Pantalla' as const, run: () => { if (rec) elegir(rec); } }]);
  const segura = d.confidence ?? 0.5;
  return (
    <section ref={ref} className="car-dec" role="alertdialog" aria-label={t.titulo}>
      <i className="car-dec-mecha" style={{ scale: `${Math.min(1, quedan / total.current)} 1` }} aria-hidden />
      <header><h3>{t.titulo}</h3><p>{t.detalle}</p></header>
      <ul>
        {d.options.map((o, k) => {
          const x = t.opciones[k]!, r = o.id === rec, mio = o.id === d.planned;
          return <li key={o.id}><button type="button" className={cx(r && 'es-rec')} onClick={() => elegir(o.id)}>
            <span className="car-dec-t"><b>{x.texto}</b><KeyHint k={TECLAS[k]?.toUpperCase() ?? ''} /></span>{x.detalle && <span className="car-dec-d">{x.detalle}</span>}
            <span className="car-dec-n">{o.expectedPos && <em>Termina {rango(o.expectedPos)}</em>}{o.risk !== undefined && <em>{riesgo(o.risk)}</em>}</span>
            {(r || mio) && <span className="car-dec-q">{r && <span><Icono n="microfono" size={14} />{`${v.gente.estratega} elige esto: ${segura >= 0.95 ? 'es lo mejor casi seguro' : segura < 0.6 && segura >= 0.45 ? 'es lo mejor la mitad de las veces' : segura < 0.45 ? 'por poco, ninguna es segura' : `es lo mejor ${chance(segura)} veces`}`}</span>}{mio && <span><Icono n="lista" size={14} />Lo que dijiste en el plan</span>}</span>}
          </button></li>;
        })}
      </ul>
      <footer>{parado ? <span>El tiempo está frenado. Quedan <b className="u-dato">{Math.round(quedan)} s</b> {t.vence}.</span> : <span>Quedan <b className="u-dato">{Math.round(quedan)} s</b> {t.vence}. Si no contestás, decide el ingeniero.</span>}</footer>
    </section>
  );
}
