/** La escalera hacia la salida, el pulso de la confianza y lo que vale cada puesto final. */
import type { GameState } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { cx, say, useSize } from '@ui/kit';
import { mio, plural, togo } from '../clasificacion/comun';
import { chances, cierre, escalones } from './trato';

/** Escalera vertical: dónde estás parado y qué hay debajo. */
export function Escalera({ s }: { s: GameState }) {
  const c = mio(s).board.confidence, E = escalones(s), w = s.biz?.warnings[s.playerTeam], u = s.biz?.ultimatums[s.playerTeam], got = u ? (s.season.teams.find((x) => x.id === s.playerTeam)?.points ?? 0) - u.from : 0, y = (v: number): string => `${100 - v}%`;
  const paso = u ? 2 : w ? 1 : 0, P = [{ n: 'Confianza', d: w || u ? 'Se recupera con resultados, no con palabras.' : `Mientras estés arriba de ${num(E.aviso)}, nadie habla de vos.` }, { n: 'Aviso', d: w ? `Te avisaron el ${fechaCorta(w.on)}: ${say(w.reason).toLowerCase()}. Se retira si pasás ${num(E.aviso + 14)}.` : `Por debajo de ${num(E.aviso)} te lo dicen en la cara, con el motivo.` }, { n: 'Plazo', d: u ? `${u.needPoints} puntos antes del ${fechaCorta(u.by)}. Llevás ${got}.` : `Por debajo de ${num(E.plazo)}, y al menos cuatro semanas después del aviso, ponen una meta y una fecha.` }, { n: 'Afuera', d: 'Sólo si vence el plazo sin llegar. Antes no te pueden echar.' }];
  return (
    <section className="dir-esc" aria-label="Qué tan firme estás en el puesto">
      <div className="dir-tubo"><i className="es-ok" style={{ height: y(E.aviso) }} /><i className="es-av" style={{ top: y(E.aviso), height: `${E.aviso - E.plazo}%` }} /><i className="es-pl" style={{ top: y(E.plazo), bottom: 0 }} /><b style={{ top: y(c) }}><span>{num(c)}</span></b><em style={{ top: y(E.aviso) }}>{num(E.aviso)}</em><em style={{ top: y(E.plazo) }}>{num(E.plazo)}</em></div>
      <ol>{P.map((p, i) => <li key={p.n} className={cx(i === paso && 'es-aca', i < paso && 'es-paso')}><b>{p.n}{i === paso && <small>Estás acá</small>}</b><p>{p.d}</p>{i === 2 && u && <div className="dir-plazo"><i style={{ width: `${Math.min(100, (got / u.needPoints) * 100)}%` }} /></div>}</li>)}</ol>
    </section>
  );
}
/** Cada golpe a la confianza, a su fecha. */
export function Pulso({ s }: { s: GameState }) {
  const [ref, { w }] = useSize<HTMLDivElement>(), h = [...mio(s).board.history].filter((x) => Math.abs(x.delta) >= 0.2).slice(0, 30).reverse(); if (h.length < 2) return <p className="u-2">Todavía no pasó nada que los haga cambiar de idea.</p>;
  const from = h[0]!.date, span = Math.max(20, diffDays(from, s.date)), big = Math.max(...h.map((x) => Math.abs(x.delta)), 2), H = 150, X = (d: string): number => 8 + (diffDays(from, d) / span) * (w - 24), Y = 76, same = new Map<string, number>(), top = new Set<(typeof h)[number]>(), caja: { l: number; r: number; up: boolean }[] = [];
  // las más fuertes llevan rótulo, sólo si entra sin pisar a otro ni repetir el motivo
  for (const x of [...h].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))) { if (top.size >= (w > 700 ? 4 : 2)) break; const px = X(x.date), ancho = say(x.reasonKey).length * 7 + 14, end = px > w * 0.62, l = end ? px - ancho : px, r = end ? px : px + ancho, up = x.delta > 0; if (caja.some((c) => c.up === up && l < c.r && r > c.l) || [...top].some((y) => y.reasonKey === x.reasonKey)) continue; caja.push({ l, r, up }); top.add(x); }
  return <div className="dir-pulso" ref={ref}>{w > 0 && <svg width={w} height={H} role="img" aria-label="Subas y bajas de la confianza"><path d={`M0 ${Y}H${w}`} className="dir-eje" />{h.map((x, i) => { const k = (same.get(x.date) ?? 0); same.set(x.date, k + 1); const px = X(x.date) + k * 7, l = (Math.abs(x.delta) / big) * 50, up = x.delta > 0, tag = top.has(x), end = px > w * 0.62; return <g key={i} className={up ? 'es-sube' : 'es-baja'}><rect x={px - 2.5} width="5" y={up ? Y - l : Y} height={Math.max(1.5, l)}><title>{`${fechaCorta(x.date)}: ${say(x.reasonKey)}, ${up ? '+' : '−'}${num(Math.abs(x.delta), 1)}`}</title></rect>{tag && <text x={px + (end ? -5 : 5)} y={up ? Math.max(12, Y - l - 5) : Math.min(H - 4, Y + l + 13)} textAnchor={end ? 'end' : 'start'}>{say(x.reasonKey)}</text>}</g>; })}</svg>}<p><span>{fechaCorta(from)}</span><span>Hoy</span></p></div>;
}
/** Si el año termina en tal puesto: qué chance hay y qué hacen los dueños. */
export function Cierre({ s }: { s: GameState }) {
  const P = chances(s), b = mio(s).board, n = s.teamOrder.length, big = Math.max(...P, 0.01), pos = s.season.teams.find((x) => x.id === s.playerTeam)?.pos, ok = P.slice(0, b.targetPos).reduce((a, x) => a + x, 0), left = togo(s).length;
  return (
    <div className="dir-cierre"><p>{left ? <>Quedan {plural(left, 'carrera', 'carreras')}. </> : null}{P.length ? <>Al ritmo de hoy, cumplís la meta <b>{ok > 0.92 ? 'casi seguro' : ok < 0.05 ? 'casi en ningún caso' : `${Math.round(ok * 10)} de cada 10 veces`}</b>.</> : 'Todavía no se corrió nada: esto es lo que se juega según dónde termines.'}</p>
      <ol style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{[...Array(n).keys()].map((i) => { const d = cierre(s, i + 1), p = P[i] ?? 0; return <li key={i} className={cx(i + 1 <= b.targetPos ? 'es-cumple' : 'es-falla', P.length > 0 && i + 1 === pos && 'es-hoy')}>{P.length > 0 && <div><i style={{ height: `${(p / big) * 100}%` }} />{p >= 0.03 && <small className="u-dato">{Math.round(p * 100)} %</small>}</div>}<b>{i + 1}.º</b><span className="u-dato">{d > 0 ? '+' : '−'}{num(Math.abs(d))}</span>{i + 1 === b.targetPos && <em>Meta</em>}{P.length > 0 && i + 1 === pos && <em className="es-vas">Hoy</em>}</li>; })}</ol>
      <p className="u-3 u-chico">{P.length > 0 ? 'Barra, qué tan probable es terminar ahí. Abajo, lo' : 'Lo'} que suma o resta de confianza al cerrar el año.</p></div>
  );
}
