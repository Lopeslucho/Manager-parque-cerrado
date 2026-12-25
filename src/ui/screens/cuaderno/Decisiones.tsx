/** ¿Estoy decidiendo bien? Cada punto es una decisión tuya: a la derecha salió mejor de lo que esperabas, a la izquierda peor. */
import { useState } from 'react';
import type { DecisionRecord, GameState } from '@core/types';
import { fechaCorta, fechaLarga } from '@core/util/dates';
import { cx, EmptyState, Icono, Panel, say, useCompact } from '@ui/kit';
import { cuando, plural } from '../clasificacion/comun';
import { lista } from '../auto/comun';
import { desvio, juicio, JUICIO, medida, rango, TIPO } from './punteria';

const texto = (d: DecisionRecord): string => say(d.summaryKey, d.vars);
/** Posición en la franja: el centro es lo esperado; lo muy lejano se aprieta contra el borde. */
const X = (x: number): number => 50 + (Math.abs(x) <= 1 ? x * 14 : Math.sign(x) * (14 + 32 * (1 - Math.exp(-(Math.abs(x) - 1) / 1.6))));
function Ficha({ s, d }: { s: GameState; d: DecisionRecord }) {
  const m = medida(d.expected.metric), [lo, hi] = rango(d), x = desvio(d), j = x === null ? null : juicio(x), alt = d.alternatives.filter((a) => /\s/.test(a) || s.teams[a]).map((a) => s.teams[a]?.name ?? a);
  return (
    <aside className="cua-ficha" aria-live="polite">
      <small>{TIPO[d.kind][0]}, {fechaLarga(d.date)}</small><h2>{texto(d)}</h2>
      <dl><div><dt>{m.que} que esperabas</dt><dd>{m.val(d.expected.value)}{hi - lo > 0.001 && !/commit/.test(d.expected.metric) && <span>entre {m.val(lo)} y {m.val(hi)}</span>}</dd></div>
        <div><dt>Lo que pasó</dt><dd>{d.reviewed && d.actual !== undefined ? m.val(d.actual) : d.reviewed ? 'No hay con qué comparar' : <>Se ve {cuando(s.date, d.reviewOn)}<span>{fechaLarga(d.reviewOn)}</span></>}</dd></div></dl>
      {j && <p className={cx('cua-juicio', `es-${j}`)}><b>{JUICIO[j]}.</b> {d.causeKey ? `${say(d.causeKey, d.vars)}.` : ''}</p>}
      {alt.length > 0 && <div className="cua-alt"><h3>Lo que dejaste pasar</h3><ul>{alt.map((a) => <li key={a}>{a}</li>)}</ul></div>}
    </aside>
  );
}
export function Decisiones({ s, focus }: { s: GameState; focus?: string }) {
  const compact = useCompact();
  const all = [...s.decisions].reverse(), seen = all.map((d) => ({ d, x: desvio(d) })).filter((q): q is { d: DecisionRecord; x: number } => q.x !== null), wait = all.filter((d) => !d.reviewed).sort((a, b) => a.reviewOn.localeCompare(b.reviewOn)), [id, setId] = useState(focus), sel = all.find((d) => d.id === (id ?? focus)) ?? seen[0]?.d ?? wait[0];
  if (!sel) return <EmptyState icon="lista" title="El cuaderno está en blanco">Cuando fiches, firmes o apruebes una pieza, acá queda anotado qué esperabas. Después se compara con lo que pasó.</EmptyState>;
  const n = { better: 0, asExpected: 0, worse: 0 }; for (const q of seen) n[juicio(q.x)]++;
  const kinds = [...new Set(seen.map((q) => q.d.kind))].map((k) => ({ k, l: seen.filter((q) => q.d.kind === k) })).sort((a, b) => b.l.length - a.l.length), flojo = kinds.filter((g) => g.l.length >= 3).map((g) => ({ k: g.k, bad: g.l.filter((q) => juicio(q.x) === 'worse').length / g.l.length })).filter((g) => g.bad >= 0.5).map((g) => TIPO[g.k][0].toLowerCase());
  const lead = !seen.length ? 'Todavía no se puede juzgar ninguna. Las primeras respuestas llegan en unas semanas.' : seen.length < 3 ? 'Todavía son pocas para saber cómo calculás.' : n.worse > seen.length * 0.5 ? 'Tendés a esperar de más.' : n.better > seen.length * 0.5 ? 'Tendés a esperar de menos.' : 'Tus cálculos suelen acercarse a lo que pasa.';
  return (
    <div className="cua-punteria">
      <section className="cua-franja">
        <header><h2>{lead}</h2>{seen.length > 0 && <p>{seen.length === 1 ? `La única que ya se vio salió ${n.better ? 'mejor de lo que esperabas' : n.worse ? 'peor de lo que esperabas' : 'como esperabas'}.` : <>De {plural(seen.length, 'decisión', 'decisiones')} ya vistas, {n.asExpected} salieron como esperabas, {n.better} mejor y {n.worse} peor.</>}{flojo.length > 0 && ` Donde más te equivocás es en ${lista(flojo)}.`}</p>}</header>
        {seen.length > 0 && <div className="cua-carriles"><div className="cua-eje" aria-hidden><span>Mucho peor</span><span>Como esperabas</span><span>Mucho mejor</span></div>
          {kinds.map((g) => { const put: { x: number; y: number }[] = []; const pts = g.l.map((q) => { const x = X(q.x); let y = 0; while (put.some((p) => p.y === y && Math.abs(p.x - x) < 4.6)) y++; put.push({ x, y }); return { ...q, x, y, raw: q.x }; }), rows = Math.max(...pts.map((p) => p.y)) + 1; return (
            <div key={g.k} className="cua-carril"><span><Icono n={TIPO[g.k][1]} size={17} />{TIPO[g.k][0]}</span><div style={{ height: rows * 28 + 14 }}><i />{pts.map((p) => <button key={p.d.id} type="button" className={cx('cua-punto', `es-${juicio(p.raw)}`)} aria-pressed={p.d.id === sel.id} style={{ left: `${p.x}%`, top: 7 + p.y * 28 }} onClick={() => setId(p.d.id)} aria-label={`${texto(p.d)}: ${JUICIO[juicio(p.raw)].toLowerCase()}`} title={texto(p.d)} />)}</div></div>); })}</div>}
        {compact && <Ficha s={s} d={sel} />}
        {wait.length > 0 && <Panel title="Todavía no se sabe" note="Anotaste lo que esperabas. Falta que pase."><ul className="cua-espera">{wait.slice(0, 12).map((d) => <li key={d.id}><button type="button" aria-pressed={d.id === sel.id} onClick={() => setId(d.id)}><Icono n={TIPO[d.kind][1]} size={17} /><b>{texto(d)}</b><span>se ve el {fechaCorta(d.reviewOn)}{d.reviewOn.slice(0, 4) !== s.date.slice(0, 4) ? ` de ${d.reviewOn.slice(0, 4)}` : ''}</span></button></li>)}</ul></Panel>}
      </section>
      {!compact && <Ficha s={s} d={sel} />}
    </div>
  );
}
