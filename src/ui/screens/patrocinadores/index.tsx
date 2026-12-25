/** Patrocinadores: ¿quién paga cada pedazo del auto y está contento? */
import { useEffect, useState } from 'react';
import type { GameState, SponsorDeal, SponsorOffer } from '@core/types';
import { dropCostM } from '@core/mgmt/business/sponsors';
import { navigate } from '@app/router';
import { run, useGame } from '@app/store';
import { dinero, num } from '@core/util/format';
import { diffDays, fechaCorta } from '@core/util/dates';
import { ask as preguntar, Button, cx, EmptyState, Notice, Panel, say, Screen, Seal, Slider } from '@ui/kit';
import './patrocinadores.css';
import { chance, cuando, mio, plural, raced } from '../clasificacion/comun';
import { colores, humor, HUMOR, llega, marca, objetivo, PINTA, SLOTS, valor, vigente } from './marcas';
import { Auto } from './Auto';

const M = (v: number): string => dinero(v);
function Objetivos({ s, d, nuevo }: { s: GameState; d: Pick<SponsorDeal, 'objectives'>; nuevo?: boolean }) {
  if (!d.objectives.length) return <p className="u-2 u-chico">No pide nada a cambio: sólo estar.</p>;
  return <ul className="pat-obj">{d.objectives.map((o, i) => { const m = objetivo(s, o, nuevo); return <li key={i} className={`es-${m.p}`}><div><b>{m.text}</b><span>{m.now}. <em>{PINTA[m.p]}</em></span></div>{m.p !== 'nuevo' && <i><i style={{ width: `${m.at * 100}%` }} /></i>}<p>+{M(o.bonusM)} si se cumple, −{M(o.penaltyM)} si no</p></li>; })}</ul>;
}
function Contrato({ s, d }: { s: GameState; d: SponsorDeal }) {
  const m = s.biz?.deals[d.id], h = humor(d.satisfaction), cost = dropCostM(s, d), log = [...(m?.satLog ?? [])], sum = new Map<string, number>(); for (const x of log) sum.set(x.key, (sum.get(x.key) ?? 0) + x.delta);
  const cause = [...sum].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4), poor = mio(s).finance.cashM < cost;
  const drop = async (): Promise<void> => { if (await preguntar({ title: `¿Cortar con ${marca(d.sponsorId)}?`, body: <p>Pagás {M(cost)} de indemnización, dejás de cobrar {M(d.annualM)} por año y las demás marcas lo toman mal.{d.tier === 'title' || d.tier === 'major' ? ' Al directorio tampoco le gusta.' : ''}</p>, options: [{ id: 'si', label: `Cortar y pagar ${M(cost)}`, kind: 'danger' }, { id: 'no', label: 'Seguir con ellos' }] }) === 'si') run((a, g) => a.dropSponsor(g, d.id), { ok: `Se terminó con ${marca(d.sponsorId)}` }); };
  return (
    <div className="pat-ficha">
      <header style={{ borderColor: colores(d.sponsorId)[0] }}><div><h2>{marca(d.sponsorId)}</h2><p>{SLOTS[d.slot]!.name}. Paga {M(d.annualM)} por año, hasta fin de {d.until}.</p></div><strong className={`es-${h[1]}`}>{h[0]}</strong></header>
      <div className="pat-sat" role="img" aria-label={`Satisfacción ${Math.round(d.satisfaction)} de 100. ${h[0]}`}><i style={{ width: `${d.satisfaction}%` }} className={`es-${h[1]}`} />{HUMOR.slice(0, 3).map((x) => <b key={x[0]} style={{ left: `${x[0]}%` }} />)}<span style={{ left: '48%' }}>renueva</span><span style={{ left: '26%' }}>avisa</span><span style={{ left: '14%' }}>se va</span></div>
      <div className="pat-dos">
        <div><h3>Qué pide</h3><Objetivos s={s} d={d} /></div>
        <div><h3>Por qué está así</h3>{cause.length ? <ul className="pat-causas">{cause.map(([k, v]) => <li key={k}><b className={cx('u-dato', v > 0 ? 'u-bien' : 'u-mal')}>{v > 0 ? '+' : '−'}{num(Math.abs(v), 1)}</b><span>{say(k)}</span></li>)}</ul> : <p className="u-2 u-chico">Todavía no pasó nada que le cambie el humor.</p>}
          {m && <p className="pat-actos">Actos del año: <b>{m.eventsDone} de {m.events}</b>. Cada uno cansa a tus pilotos.</p>}
          <div className="pat-acc"><Button size="s" kind="primary" onClick={() => navigate('agenda', 'sponsorEvent')}>Dedicarle una tarde</Button><Button size="s" kind="ghost" disabled={poor} why="No hay caja para la indemnización" onClick={() => void drop()}>Cortar el contrato</Button></div></div>
      </div>
    </div>
  );
}
function Oferta({ s, o }: { s: GameState; o: SponsorOffer }) {
  const v = valor(s, o.slot, o.from), top = Math.max(o.annualM * 1.45, v * 1.35), [askM, setAsk] = useState(() => Math.round(o.annualM * 1.08 * 100) / 100), a = Math.max(askM, Math.round(o.annualM * 1.01 * 100) / 100), rel = a / v - 1, was = vigente(s, o.slot), renew = was?.sponsorId === o.sponsorId, mood = s.biz?.offers[o.id]?.mood ?? 70, [msg, setMsg] = useState<string | null>(null);
  const pedir = (): void => { const r = run((k, g) => k.counterSponsor(g, o.id, a)); setMsg(r.ok ? say(r.messageKey ?? '') : r.reason ?? null); if (r.ok) setAsk(Math.round(o.annualM * 1.05 * 100) / 100); };
  return (
    <article className="pat-oferta">
      <header style={{ borderColor: colores(o.sponsorId)[0] }}><h3>{marca(o.sponsorId)}</h3><p>{renew ? 'Quiere renovar' : `Quiere el espacio «${SLOTS[o.slot]!.name}»`}, {o.from === o.until ? `sólo ${o.from}` : `de ${o.from} a ${o.until}`}. Espera respuesta {cuando(s.date, o.expires)}.</p></header>
      <p className="pat-monto"><b>{M(o.annualM)}</b> por año{renew && was ? `, ahora paga ${M(was.annualM)}` : ''}. <span>El lugar vale cerca de {M(v)} en el mercado.</span></p>
      <Objetivos s={s} d={o} nuevo /><p className="u-2 u-chico">Además pide {plural(o.demands, 'acto', 'actos')} por año.</p>
      {o.rounds > 0 ? <div className="pat-pedir"><Slider label="Pedir" min={Math.round(o.annualM * 1.01 * 100) / 100} max={Math.round(top * 100) / 100} step={0.05} value={a} onChange={setAsk} format={M} marks={v > o.annualM && v < top ? [{ at: v }] : undefined} />
        <p>{rel <= -0.03 ? 'Sigue por debajo de lo que vale el lugar.' : rel < 0.06 ? 'Es más o menos lo que vale el lugar.' : rel < 0.2 ? `Un ${num(rel * 100)} % por encima de lo que vale: pueden enojarse.` : `Un ${num(rel * 100)} % por encima de lo que vale: se pueden levantar de la mesa.`} {mood < 40 ? 'Ya están molestos. ' : ''}Quedan {plural(o.rounds, 'vuelta', 'vueltas')}.</p><Button size="s" onClick={pedir}>Pedir {M(a)}</Button></div> : <p className="u-2">No van a mover más el número.</p>}
      {msg && <p className="pat-msg" role="status">{msg}</p>}
      <Seal id={`patro-${o.id}`} label={`Mantené para firmar por ${M(o.annualM)}`} note={`Quedás atado ${plural(o.until - o.from + 1, 'año', 'años')}. Cortar antes cuesta hasta el 90 % de un año.`} onSeal={() => run((k, g) => k.signSponsor(g, o.id), { ok: `Firmaste con ${marca(o.sponsorId)}` }).ok} />
      <Button size="s" kind="ghost" onClick={() => run((k, g) => k.rejectSponsor(g, o.id), { ok: `Le dijiste que no a ${marca(o.sponsorId)}` })}>Decir que no</Button>
    </article>
  );
}
function Libre({ s, slot }: { s: GameState; slot: number }) {
  const late = Number(s.date.slice(5, 7)) >= 10, v = valor(s, slot, late ? s.year + 1 : s.year);
  return <div className="pat-ficha"><header><div><h2>{SLOTS[slot]!.name}: libre</h2><p>Vale cerca de {M(v)} por año con los resultados de hoy.</p></div></header><p>Si no hacés nada, llega una oferta en el próximo mes {chance(llega(s, slot))}. {late ? 'A esta altura del año las marcas ya negocian para el que viene.' : 'Salir a buscar la duplica durante unas semanas, y el presupuesto de marketing también empuja.'}</p><div className="pat-acc"><Button kind="primary" size="s" onClick={() => navigate('agenda', 'sponsorHunt')}>Salir a buscar</Button><Button size="s" onClick={() => navigate('finanzas', 'presupuesto')}>Ver marketing</Button></div></div>;
}
/** Hasta cuándo está vendida cada superficie: lo que se cae cada fin de año. */
function Vencen({ s, sel, onPick }: { s: GameState; sel: number; onPick: (n: number) => void }) {
  const D = mio(s).finance.deals, Y = [...Array(Math.max(3, Math.min(6, Math.max(...D.map((d) => d.until), s.year) - s.year + 1))).keys()].map((i) => s.year + i), tot = Y.map((y) => D.filter((d) => d.from <= y && d.until >= y).reduce((a, d) => a + d.annualM, 0)), big = Math.max(...tot, 1);
  return (
    <Panel title="Hasta cuándo está vendido" note="Cada renglón es un lugar del auto. Lo que se corta, hay que volver a venderlo.">
      <div className="pat-gantt" style={{ '--n': Y.length } as React.CSSProperties}>
        <div className="pat-g-cab"><span />{Y.map((y, i) => <b key={y}>{y}<small className="u-dato">{M(tot[i]!)}</small><i style={{ height: `${(tot[i]! / big) * 34}px` }} /></b>)}</div>
        {SLOTS.map((x, i) => <button type="button" key={i} aria-pressed={sel === i} onClick={() => onPick(i)}><span>{x.name}</span><div>{D.filter((d) => d.slot === i && d.until >= s.year).map((d) => { const a = Math.max(0, d.from - s.year), b = Math.min(Y.length, d.until - s.year + 1); return <i key={d.id} className={cx(d.satisfaction < 48 && 'es-frio')} style={{ left: `${(a / Y.length) * 100}%`, width: `calc(${((b - a) / Y.length) * 100}% - 2px)`, background: colores(d.sponsorId)[0], color: colores(d.sponsorId)[1] }}>{marca(d.sponsorId)}</i>; })}</div></button>)}
      </div>
    </Panel>
  );
}
export default function Patrocinadores({ param }: { param?: string }) {
  const s = useGame(), t = mio(s), f = t.finance, hit = [...f.deals, ...f.offers].find((d) => d.id === param), [sel, setSel] = useState(hit?.slot ?? f.offers[0]?.slot ?? [...f.deals].sort((a, b) => a.satisfaction - b.satisfaction)[0]?.slot ?? 0);
  useEffect(() => { if (hit) setSel(hit.slot); }, [param]);
  if (s.manager.unemployed) return <Screen title="Patrocinadores"><EmptyState icon="acuerdo" title="Nadie te paga por poner su nombre">Los contratos son del equipo. Cuando tengas uno, vas a manejarlos acá.</EmptyState></Screen>;
  const now = f.deals.filter((d) => d.from <= s.year && d.until >= s.year), sum = now.reduce((a, d) => a + d.annualM, 0), end = now.filter((d) => d.until === s.year && !f.deals.some((x) => x.slot === d.slot && x.from > s.year)), cold = now.filter((d) => d.satisfaction < 48), d = vigente(s, sel), of = f.offers.filter((o) => o.slot === sel), others = f.offers.filter((o) => o.slot !== sel), sept = diffDays(s.date, `${s.year}-09-01`);
  const pend = now.flatMap((x) => x.objectives.map((o) => ({ x, o, m: objetivo(s, o) }))), bad = pend.filter((p) => p.m.p === 'no');
  const pick = (n: number): void => { setSel(n); document.querySelector('.pat-detalle')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  return (
    <Screen className="pat" title={now.length ? `${now.length === 1 ? 'Una marca paga' : `${now.length} marcas pagan`} ${M(sum)} por año` : 'Ninguna marca paga por tu auto'} lead={<>{end.length ? `${end.length === 1 ? 'Una se va' : `${end.length} se van`} en diciembre si no renuevan, y con ellas ${M(end.reduce((a, x) => a + x.annualM, 0))}.` : 'Ninguna vence este año.'}</>}>
      <Auto s={s} sel={sel} onPick={pick} />
      {others.length > 0 && <Notice action={<Button size="s" onClick={() => pick(others[0]!.slot)}>Verla</Button>}>{others.length === 1 ? `${marca(others[0]!.sponsorId)} ofrece ${M(others[0]!.annualM)} por ${SLOTS[others[0]!.slot]!.name.toLowerCase()}.` : `Hay ${others.length} ofertas más sobre la mesa, la primera de ${marca(others[0]!.sponsorId)}.`}</Notice>}
      <div className="pat-cuerpo">
        <section className="pat-detalle" aria-live="polite">{of.map((o) => <Oferta key={o.id} s={s} o={o} />)}{d ? <Contrato key={d.id} s={s} d={d} /> : !of.length && <Libre s={s} slot={sel} />}
          {end.length > 0 && !f.offers.length && sept > 0 && <p className="u-2 u-chico">El {fechaCorta(`${s.year}-09-01`)} las que vencen dicen si siguen. Hoy {cold.length ? `${plural(cold.filter((x) => end.includes(x)).length, 'no renovaría', 'no renovarían')}` : 'todas renovarían'}.</p>}</section>
        <aside><Vencen s={s} sel={sel} onPick={pick} />
          {raced(s).length > 0 && <Panel title="Lo que se cobra o se paga en diciembre" note={`${plural(pend.filter((p) => p.m.p === 'ya' || p.m.p === 'viene').length, 'objetivo encaminado', 'objetivos encaminados')} de ${pend.length}.`}>{bad.length ? <ul className="pat-malos">{bad.slice(0, 6).map((p, i) => <li key={i}><button type="button" onClick={() => pick(p.x.slot)}><b>{marca(p.x.sponsorId)}</b><span>{p.m.text}. {p.m.now}.</span><em className="u-dato u-mal">−{M(p.o.penaltyM)}</em></button></li>)}</ul> : <p className="u-2">Al ritmo de hoy no hay multas a la vista.</p>}</Panel>}</aside>
      </div>
    </Screen>
  );
}
