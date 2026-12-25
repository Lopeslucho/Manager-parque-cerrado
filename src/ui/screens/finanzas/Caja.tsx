/** Las dos preguntas del año: ¿llego a diciembre? y ¿entro en el tope? Cada una con su respuesta y su dibujo. */
import { useMemo, useState, type ReactNode } from 'react';
import type { GameState } from '@core/types';
import { navigate } from '@app/router';
import { dinero, num } from '@core/util/format';
import { overdraftM } from '@core/mgmt/business/flows';
import { Ayuda, Button, cx, Notice, useMobile, useSize } from '@ui/kit';
import { cuando, gpShort, lower, mio, plural } from '../clasificacion/comun';
import { chocado, dudas, flujo, mesNombre, ocioso, tope, type Mes, type Tramo } from './cuentas';

const M = (v: number): string => dinero(v);
export function Pregunta({ q, a, tone, note, children }: { q: string; a: ReactNode; tone?: 'ok' | 'warn' | 'bad'; note?: ReactNode; children: ReactNode }) {
  return <section className="fin-preg"><div className="fin-resp"><h2>{q}</h2><strong className={cx(tone && `es-${tone}`)}>{a}</strong>{note && <p>{note}</p>}</div><div className="fin-dib">{children}</div></section>;
}
/** Qué pasa ese mes que no pasa los demás. */
function hechos(s: GameState, m: Mes): string {
  const n = Number(m.ym.slice(5)), same = m.ym.startsWith(String(s.year)), out: string[] = [], R = s.season.rounds.filter((r) => r.status !== 'cancelled' && r.dates[1].startsWith(m.ym));
  if ([1, 4, 7, 10].includes(n)) out.push('pagan los patrocinadores'); if (n >= 3) out.push('entra una cuota de premios'); if (same && R.length) out.push(R.length > 2 ? `${R.length} carreras` : R.map(gpShort).join(' y ')); if (n === 12) out.push('se paga la inscripción y se cierran los premios con cada marca');
  return out.length ? `${out[0]!.charAt(0).toUpperCase()}${out.join(', ').slice(1)}.` : 'Sin movimientos especiales.';
}
export function Curva({ s, m, dic, hoy }: { s: GameState; m: Mes[]; dic: Mes | null; hoy: number }) {
  const [box, { w }] = useSize<HTMLDivElement>(), mob = useMobile(), [at, setAt] = useState<number | null>(null), H = mob ? 210 : 250, F = 58, cash = mio(s).finance.cashM, od = -overdraftM(s, s.playerTeam);
  const hi = Math.max(...m.map((x) => x.hi), cash, 10), lo = Math.min(0, ...m.map((x) => x.lo)) , span = hi - lo || 1, L = 44, X = (i: number): number => L + ((i + 1) / m.length) * (w - L - 6), Y = (v: number): number => 14 + (1 - (v - lo) / span) * (H - 24), big = Math.max(...m.map((x) => Math.max(x.inM, x.outM)), 1), bw = Math.max(4, Math.min(13, (w - L) / m.length / 2.8));
  const now = hoy - 1 + (Number(s.date.slice(8)) / 31), xn = L + ((now + 1) / m.length) * (w - L - 6), real = m.slice(0, hoy), fut = m.slice(hoy), y0 = m.findIndex((x) => !x.ym.startsWith(String(s.year))), ticks = [0, 0.5, 1].map((k) => { const v = lo + span * k; return Math.round(v / 10) * 10; }).filter((v, i, a) => a.indexOf(v) === i);
  const start = s.biz?.openCash[s.playerTeam], sel = at !== null ? m[at] : undefined, line = (l: [number, number][]): string => l.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  return (
    <div className="fin-curva" ref={box}>
      {w > 0 && <svg width={w} height={H + F + 22} role="img" aria-label={`Caja mes a mes. Hoy ${M(cash)}. ${dic ? `A fin de año, ${M(dic.cashM)}, entre ${M(dic.lo)} y ${M(dic.hi)}` : ''}`} onMouseLeave={() => setAt(null)} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(), i = Math.floor(((e.clientX - r.left - L) / (w - L - 6)) * m.length); setAt(i >= 0 && i < m.length ? i : null); }}>
        <defs><pattern id="fin-tr" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 0V6" stroke="var(--equipo-texto)" strokeWidth="1.6" opacity=".55" /></pattern></defs>
        {ticks.map((v) => <g key={v}><path d={`M${L} ${Y(v)}H${w}`} className={cx('fin-eje', v === 0 && 'es-cero')} /><text x={L - 8} y={Y(v) + 4} textAnchor="end">{num(v)}</text></g>)}
        {y0 > 0 && <g><path d={`M${X(y0 - 1) + 1} 4V${H + F}`} className="fin-anio" /><text x={X(y0 - 1) + 7} y={12}>{s.year + 1}</text></g>}
        {sel && <rect x={X(at! - 1)} y={0} width={X(1) - X(0)} height={H + F} className="fin-sel" />}
        <path d={`${line([[xn, Y(cash)], ...fut.map((x, i): [number, number] => [X(hoy + i), Y(x.hi)])])}${[...fut].reverse().map((x, i) => `L${X(hoy + fut.length - 1 - i).toFixed(1)} ${Y(x.lo).toFixed(1)}`).join('')}Z`} fill="url(#fin-tr)" />
        <path d={line([[xn, Y(cash)], ...fut.map((x, i): [number, number] => [X(hoy + i), Y(x.cashM)])])} className="fin-prev" />
        <path d={line([...(start !== undefined ? [[L, Y(start)] as [number, number]] : []), ...real.map((x, i): [number, number] => [X(i), Y(x.cashM)]), [xn, Y(cash)]])} className="fin-real" />
        <circle cx={xn} cy={Y(cash)} r="5" className="fin-hoy" /><text x={xn} y={Y(cash) - 12} textAnchor={xn > w - 120 ? 'end' : xn < 90 ? 'start' : 'middle'} className="fin-hoy-t">Hoy {M(cash)}</text>
        {od < -0.5 && lo < od && <g><path d={`M${L} ${Y(od)}H${w}`} className="fin-lim" /><text x={w} y={Y(od) + 14} textAnchor="end" className="fin-lim-t">Acá el banco corta</text></g>}
        <path d={`M${L} ${H + F / 2}H${w}`} className="fin-eje" />
        {m.map((x, i) => { const cx0 = X(i) - (X(1) - X(0)) / 2; return <g key={x.ym} className={cx(!x.real && 'es-prev')}><rect x={cx0 - bw - 0.5} width={bw} y={H + F / 2 - (x.inM / big) * (F / 2 - 2)} height={(x.inM / big) * (F / 2 - 2)} className="fin-in" /><rect x={cx0 + 0.5} width={bw} y={H + F / 2} height={(x.outM / big) * (F / 2 - 2)} className="fin-out" /><text x={cx0} y={H + F + 16} textAnchor="middle" className={cx(i === at && 'es-sel')}>{(X(1) - X(0) >= 25 || i === at || i % Math.ceil(27 / Math.max(1, X(1) - X(0))) === 0) && !(X(1) - X(0) < 25 && i !== at && at !== null && Math.abs(i - at) === 1) ? mesNombre(x.ym, true) : ''}</text></g>; })}
      </svg>}
      <p className="fin-lee">{sel ? <><b>{mesNombre(sel.ym)}{sel.ym.startsWith(String(s.year)) ? '' : ` de ${sel.ym.slice(0, 4)}`}</b>: {sel.real ? 'entraron' : 'entran'} {M(sel.inM)}, {sel.real ? 'salieron' : 'salen'} {M(sel.outM)}, {sel.real ? 'cerró' : 'cierra'} en {M(sel.cashM)}{!sel.real && sel.hi - sel.lo > 1 ? `, entre ${M(sel.lo)} y ${M(sel.hi)}` : ''}. <span>{hechos(s, sel)}</span></> : <span>Línea llena, lo que pasó. Rayado, por dónde puede ir. Abajo, lo que entra y lo que sale cada mes: pasá el mouse por uno.</span>}</p>
    </div>
  );
}
const TR: Record<Tramo['key'], [string, string]> = { gastado: ['Ya gastado', 'Lo computable desde enero'], fijo: ['Comprometido', 'Sueldos, sede y viajes hasta diciembre'], auto: ['Previsto para el auto', 'Desarrollo y piezas que faltan'], choques: ['Choques que vienen', 'Lo esperable en las fechas que quedan'] };
export function Tope({ s }: { s: GameState }) {
  const t = tope(s), over = t.free < 0, full = Math.max(t.limit, t.total) * 1.02;
  return (
    <div className="fin-tope">
      <div className="fin-barra" role="img" aria-label={`Tope de gastos: cierre previsto ${M(t.total)} sobre ${M(t.limit)}`}>{t.tramos.map((x) => <i key={x.key} className={`es-${x.key}`} style={{ width: `${(x.m / full) * 100}%` }} />)}<b style={{ left: `${(t.limit / full) * 100}%` }}><span>Límite {M(t.limit)}</span></b></div>
      <ul>{t.tramos.map((x) => <li key={x.key}><i className={`es-${x.key}`} /><b className="u-dato">{M(x.m)}</b><span>{TR[x.key][0]}<small>{TR[x.key][1]}</small></span></li>)}</ul>
      {over && <Notice tone={t.risk === 'material' ? 'bad' : 'warn'} action={<Button size="s" onClick={() => navigate('finanzas', 'presupuesto')}>Recortar</Button>}>{t.risk === 'material' ? <><b>Vas camino a un exceso material.</b> De 2 % para arriba la FIA quita puntos del campeonato, baja el tope del año siguiente y no negocia.</> : <><b>Vas camino a un exceso menor.</b> Menos de 2 % se arregla con una multa y menos horas de túnel por un año.</>}</Notice>}
    </div>
  );
}
/** Lo que puede mover el año: cuánto suma, cuánto resta y a dónde ir para manejarlo. */
function Dudas({ s }: { s: GameState }) {
  const D = dudas(s), big = Math.max(...D.flatMap((d) => [d.up, d.down]), 1), done = s.season.rounds.filter((r) => r.results.RACE).length, T: Record<string, { n: string; d: string; b: string; to: [string, string?] }> = {
    auto: { n: 'Cuánto gastás en el auto', d: `Si seguís a este ritmo quedan ${M(ocioso(s))} del presupuesto técnico sin usar. Es plata en la caja, y décimas que no buscaste.`, b: 'Usarla en una pieza', to: ['desarrollo', 'nuevo'] },
    socios: { n: 'Objetivos de los patrocinadores', d: 'Primas si se cumplen, multas si no. Se liquidan al cerrar el campeonato.', b: 'Ver cómo vienen', to: ['patrocinadores'] },
    choques: { n: 'Choques y arreglos', d: done ? `Van ${M(chocado(s))} en ${plural(done, 'carrera', 'carreras')}. Cada golpe sale de la caja y también del tope.` : 'Un equipo rompe entre 4 y 10 millones por año.', b: 'Ver qué se rompió', to: ['finanzas', 'libro-crash'] },
    puesto: { n: `En qué puesto terminás`, d: `No mueve este año: cambia lo que cobrás durante ${s.year + 1}.`, b: 'Ver la pelea', to: ['clasificacion'] },
  };
  return (
    <section className="fin-dudas"><header><h2>De qué depende la franja</h2><span>resta</span><span>suma</span></header>
      <ul>{D.filter((d) => d.up + d.down > 0.05).map((d) => { const t = T[d.key]!; return <li key={d.key}><div><b>{t.n}</b><p>{t.d}</p></div><span className="fin-menos"><em className="u-dato">{d.down > 0.05 ? `−${M(d.down)}` : ''}</em><i style={{ width: `${(d.down / big) * 62}%` }} /></span><span className="fin-mas"><i style={{ width: `${(d.up / big) * 62}%` }} /><em className="u-dato">{d.up > 0.05 ? `+${M(d.up)}` : ''}</em></span><Button size="s" onClick={() => navigate(t.to[0], t.to[1])}>{t.b}</Button></li>; })}</ul>
    </section>
  );
}
export function Caja({ s }: { s: GameState }) {
  const f = useMemo(() => flujo(s), [s, s.date, mio(s).finance.cashM, mio(s).finance.budgetPlan, mio(s).finance.loan, mio(s).finance.ledger.length]), t = tope(s), dic = f.dic, low = f.low, crisis = s.biz?.crisis[s.playerTeam], bad = low && low.cashM < 0, tight = low && !bad && low.lo < 0;
  return <>
    {crisis && <Notice tone="bad" action={<Button size="s" onClick={() => navigate('finanzas', 'plata')}>Conseguir plata</Button>}><b>{crisis.stage === 'admin' ? 'El equipo está en administración judicial.' : crisis.stage === 'arrears' ? `Hay sueldos sin pagar: se deben ${M(crisis.owedM)}.` : 'La caja está muy justa.'}</b> {crisis.stage === 'tight' ? 'Si llega a cero, se empiezan a atrasar los sueldos y se va gente.' : 'Cada semana que pasa se va gente y hay menos salidas.'}</Notice>}
    <Pregunta q="¿Llego a diciembre?" tone={bad ? 'bad' : tight ? 'warn' : 'ok'} a={dic ? (bad ? 'No, así no' : tight ? 'Con lo justo' : 'Sí') : 'El año ya cerró'} note={dic && <>Terminás con <b>{M(dic.cashM)}</b>{dic.hi - dic.lo > 1 ? `, y puede ir de ${M(dic.lo)} a ${M(dic.hi)}` : ''}. {low && low.ym !== dic.ym ? `El mes más flaco es ${lower(mesNombre(low.ym))}, con ${M(low.cashM)}.` : ''}</>}>
      <Curva s={s} m={f.meses} dic={dic} hoy={f.hoy} />
    </Pregunta>
    <Pregunta q="¿Entro en el tope?" tone={t.risk === 'ok' ? 'ok' : t.risk === 'minor' ? 'warn' : 'bad'} a={t.free >= 0 ? 'Sí' : `Te pasás por ${M(-t.free)}`} note={t.free >= 0 ? <>Sobran <b>{M(t.free)}</b>. {t.free > 6 ? (s.year >= 2027 ? 'Al año siguiente pasan 2 M como mucho; el resto se pierde.' : 'Lo que no uses este año se pierde.') : 'Es poco margen: dos choques fuertes se lo comen.'} <Ayuda termino="costCap" /></> : <>La FIA revisa las cuentas en marzo y sanciona en octubre. <Ayuda termino="costCap" /></>}>
      <Tope s={s} />
    </Pregunta>
    <Dudas s={s} />
    {(s.biz?.cases ?? []).filter((c) => c.team === s.playerTeam && c.stage !== 'closed').map((c) => <Notice key={c.year} tone="bad" action={<Button size="s" onClick={() => navigate('correo')}>Ir al correo</Button>}>La FIA tiene preguntas sobre las cuentas de {c.year}. {c.stage === 'offer' ? `Ofrecen un acuerdo: multa de ${M(c.fineM)}${c.atrPct ? ` y ${c.atrPct} % menos de túnel` : ''}.` : 'La respuesta llega en octubre.'}</Notice>)}
    {mio(s).finance.capReports.length > 0 && <p className="u-3 u-chico">Años anteriores: {mio(s).finance.capReports.map((r) => `${r.year}, ${M(r.spentM)} de ${M(r.limitM)}${r.verdict === 'ok' ? '' : ` (${r.verdict === 'procedural' ? 'falta de papeles' : r.verdict === 'minor' ? 'exceso menor' : 'exceso material'})`}`).join('; ')}.</p>}
    {mio(s).finance.loan && <p className="u-2">Debés {M(mio(s).finance.loan!.principalM)} al banco: {M(mio(s).finance.loan!.monthlyM)} por mes hasta {cuando(s.date, mio(s).finance.loan!.until)}. <button type="button" className="enlace" onClick={() => navigate('finanzas', 'plata')}>Ver el préstamo</button></p>}
  </>;
}
