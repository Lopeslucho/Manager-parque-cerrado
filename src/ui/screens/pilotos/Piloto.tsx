/** Un piloto tuyo: qué necesita, cómo viene, por qué está como está, con quién se entiende y qué dice su contrato. */
import { useState, type ReactNode } from 'react';
import type { Driver, GameState } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, DocPaper, EntityLink, Flag, LinkRow, Meter, Panel, SealTag, Tag } from '@ui/kit';
import { animo, animoTono, ask, chem, clausulas, contractFor, edad, engineerOf, juniorTeam, lista, plural, promesa, promesaCon, promesaRiesgo, RASGO, ROL_PILOTO, seatOf, upper, vinculo, enDias } from './gente';
import { causa, licencia, necesita, tranquilo, type Necesidad } from './necesita';
import { Anio } from './Anio';
import { anotada, Cita, Salio, ultimaCita } from './Cita';
import { Banco, Estatus, Rescision } from './Decidir';

export const renovar = (s: GameState, d: Driver): void => { const rol = d.contract && ['first', 'second', 'equal'].includes(d.contract.role) ? d.contract.role : 'equal', r = run((a, g) => a.openNegotiation(g, 'driver', d.id, s.year + 1, rol)); if (r.ok) navigate('mercado', d.id); };
function Hacer({ s, d, n, first }: { s: GameState; d: Driver; n: Necesidad; first: boolean }) {
  const kind = first ? 'primary' as const : undefined, a = n.act; if (!a) return null;
  if (a.k === 'charla') return <Cita s={s} act="driverOneOnOne" target={d.id} label="Hablar a solas" ok={`Charla con ${d.last}: anotada`} kind={kind} icon="mensaje" />;
  if (a.k === 'cena') return <Cita s={s} act="driverDinner" label="Cenar con los dos" ok="Cena con tus pilotos: anotada" kind={kind} icon="mensaje" />;
  if (a.k === 'renovar') return <Button kind={kind} icon="acuerdo" onClick={() => renovar(s, d)}>Sentarse a renovar</Button>;
  if (a.k === 'mesa') return <Button kind={kind} icon="acuerdo" onClick={() => navigate('mercado', d.id)}>Volver a la mesa</Button>;
  if (a.k === 'correo') return <Button kind={kind} icon="correo" onClick={() => navigate('correo', a.id)}>Contestarle</Button>;
  if (a.k === 'suplente') return <Button kind={kind} icon="casco" onClick={() => navigate('mercado', 'pilotos')}>Ver suplentes</Button>;
  if (a.k === 'promesa') return <Button kind={kind} onClick={() => run((x, g) => x.renegotiate(g, a.id), { ok: 'Se lo planteaste' })}>Pedirle más plazo</Button>;
  return <Button kind={kind} onClick={() => navigate(a.to, a.id)}>{a.label}</Button>;
}
function Pide({ s, d }: { s: GameState; d: Driver }) {
  const l = necesita(s, d), charla = l.some((n) => n.act?.k === 'charla'), yaP = l.findIndex((n) => n.act);
  return (
    <Panel strong title={`Qué necesita ${d.last} de vos`}>
      {l.length ? <ul className="pil-pide">{l.slice(0, 5).map((n, i) => <li key={n.id} className={cx(n.tone && `es-${n.tone}`)}><div><b>{n.t}</b><p>{n.d}</p></div>{(n.act?.k !== 'charla' || l.findIndex((x) => x.act?.k === 'charla') === i) && <Hacer s={s} d={d} n={n} first={i === yaP && i === 0} />}</li>)}</ul> : <p className="u-2">{tranquilo(d)} Una charla cuando todo va bien también suma: cuando vaya mal, te va a creer.</p>}
      {!charla && seatOf(s, d.id)?.team.id === s.playerTeam && <div className="pil-charla"><p>{anotada(s, 'driverOneOnOne', d.id) ? 'La charla a solas ya tiene día.' : ultimaCita(s, 'driverOneOnOne', d.id) ? 'Si volvés a hablar muy seguido, rinde menos.' : 'Este año todavía no se sentaron a solas.'}</p><Cita s={s} act="driverOneOnOne" target={d.id} label="Hablar a solas" ok={`Charla con ${d.last}: anotada`} icon="mensaje" /></div>}
      <Salio s={s} act="driverOneOnOne" target={d.id} que="Lo último que hablaron" />
    </Panel>
  );
}
function Motivos({ d }: { d: Driver }) {
  const l = d.moraleLog.filter((m) => Math.abs(m.delta) >= 0.5).slice(0, 7), max = Math.max(6, ...l.map((m) => Math.abs(m.delta))); if (!l.length) return <p className="u-2">Nada que lo haya movido en las últimas semanas.</p>;
  return <ol className="pil-motivos">{l.map((m, i) => <li key={i}><time>{fechaCorta(m.date)}</time><span>{causa(m.reasonKey, m.vars)}</span><i aria-hidden><u className={cx(m.delta > 0 ? 'es-mas' : 'es-menos')} style={{ width: `${(Math.abs(m.delta) / max) * 50}%` }} /></i><b className={cx('u-dato', m.delta > 0 ? 'u-bien' : 'u-mal')}>{m.delta > 0 ? '+' : '−'}{num(Math.abs(m.delta), Math.abs(m.delta) < 1 ? 1 : 0)}</b></li>)}</ol>;
}
/** −100..100 sobre una línea con el cero al medio */
function Lazo({ quien, v, word, min = -100, sub }: { quien: ReactNode; v: number; word: string; min?: number; sub?: ReactNode }) {
  const p = min < 0 ? 50 + v / 2 : v; return <li><span>{quien}{sub && <small>{sub}</small>}</span><b>{word}</b><i aria-hidden className={cx(min < 0 && 'es-medio')}><u style={min < 0 ? (v >= 0 ? { left: '50%', width: `${p - 50}%` } : { left: `${p}%`, width: `${50 - p}%` }) : { left: 0, width: `${p}%` }} className={cx(v < (min < 0 ? -12 : 34) && 'es-mal')} /></i></li>;
}
function Contrato({ s, d }: { s: GameState; d: Driver }) {
  const c = d.contract, nx = d.nextContract; if (!c) return null;
  const ult = c.until <= s.year, cost = query('releaseCost', (a) => a.releaseCost(s, d), null as number | null);
  return (
    <DocPaper kind="contrato" title="Contrato" sealed={`${d.id}-${c.signedOn}`} sealText="Firmado" className="pil-contrato" foot={<div className="pil-pie">{c.role !== 'reserve' && !nx && <Button size="s" icon="acuerdo" onClick={() => renovar(s, d)}>{ult ? 'Renovar' : 'Mejorar o extender'}</Button>}{!!cost && <span>Rescindir hoy cuesta {dinero(cost)}.</span>}</div>}>
      <dl className="pil-clau"><div><dt>Puesto</dt><dd>{ROL_PILOTO[c.role]}</dd></div><div><dt>Hasta</dt><dd>{ult ? `diciembre de ${c.until}` : `fines de ${c.until}`}</dd></div><div><dt>Sueldo</dt><dd>{dinero(c.salaryM)} al año</dd></div>{clausulas(c).map((x) => <div key={x.k}><dt>{x.n}</dt><dd>{x.v}</dd></div>)}</dl>
      {nx && <p className="pil-sig"><b>{nx.team === s.playerTeam ? 'Ya renovó.' : `Se va a ${s.teams[nx.team]?.name}.`}</b> Desde {nx.from} hasta {nx.until}{nx.team === s.playerTeam ? `, por ${dinero(nx.salaryM)} al año` : ''}.</p>}
    </DocPaper>
  );
}
export function Ficha({ s, d }: { s: GameState; d: Driver }) {
  const [dlg, setDlg] = useState<'estatus' | 'banco' | 'fuera' | null>(null), t = s.teams[s.playerTeam]!, seat = seatOf(s, d.id), titular = seat?.team.id === t.id, mate = titular ? t.drivers[seat!.car === 0 ? 1 : 0] : null, e = engineerOf(s, t, d.id), eva = ask<number>('evalOf', 0, s, d.id), pro = promesaCon(s, d.id), pp = licencia(s, d);
  const nx = contractFor(d, s.year + 1), rasgos = d.traits.filter((x) => RASGO[x]);
  return (
    <div className="pil-ficha">
      <div className="pil-izq">
        <Pide s={s} d={d} />
        {titular ? <Panel title="Su año, carrera por carrera"><Anio s={s} d={d} eva={eva} /></Panel> : <Panel title="Qué tenés en la reserva"><Suplente s={s} d={d} /></Panel>}
        {d.moraleLog.length > 0 && <Panel title="Qué le movió el ánimo"><Motivos d={d} /></Panel>}
        <Historia s={s} d={d} />
      </div>
      <aside className="pil-der">
        <Panel title="Cómo está" actions={<span className="pil-id"><Flag c={d.nat} w={20} /> {edad(s, d)} años</span>}>
          <div className="pil-niveles"><Meter value={d.morale} tone={animoTono(d.morale)} label="Ánimo" right={animo(d.morale)} /><Meter value={d.confidence} tone={d.confidence < 42 ? 'warn' : 'neutral'} label="Confianza en el auto" right={d.confidence >= 75 ? 'Va al límite' : d.confidence >= 55 ? 'Buena' : d.confidence >= 42 ? 'Justa' : 'No confía'} /><Meter value={d.fatigue} tone="neutral" warnAt={58} badAt={78} label="Cansancio" right={d.fatigue >= 78 ? 'Fundido' : d.fatigue >= 58 ? 'Cansado' : d.fatigue >= 32 ? 'Con carga' : 'Fresco'} /></div>
          <ul className="pil-lazos"><Lazo quien="Con vos" v={d.relTeam} word={vinculo(d.relTeam)} />{mate && <Lazo quien={<>Con <EntityLink kind="driver" id={mate} /></>} v={d.relMate} word={vinculo(d.relMate)} />}{e && <Lazo quien={<>Con <EntityLink kind="staff" id={e.id} /></>} sub="su ingeniero" v={chem(s, d.id, e.id)} min={0} word={((q) => (q >= 78 ? 'De memoria' : q >= 60 ? 'Se entienden' : q >= 42 ? 'Se van conociendo' : 'Recién arrancan'))(chem(s, d.id, e.id))} />}</ul>
          {rasgos.length > 0 && <ul className="pil-rasgos">{rasgos.map((x) => <li key={x}><b>{RASGO[x]![0]}.</b> {RASGO[x]![1]}</li>)}</ul>}
          {pp > 0 && <p className={cx('pil-lic', pp >= 9 ? 'u-mal' : pp >= 6 && 'u-ojo')}>Licencia: {plural(pp, 'punto', 'puntos')} de 12 en doce meses.</p>}
        </Panel>
        <Contrato s={s} d={d} />
        <Panel title="Lo que le prometiste">{pro.length ? <ul className="pil-prom">{pro.map((c) => { const mal = promesaRiesgo(s, c) === 'riesgo'; return <li key={c.id}><div><b>{promesa(c)}</b><small>Vence {enDias(s.date, c.due)}</small></div><Tag tone={mal ? 'warn' : 'ok'}>{mal ? 'En riesgo' : 'En camino'}</Tag></li>; })}</ul> : <p className="u-2">Nada pendiente. Las promesas se hacen en la mesa, cuando se negocia el contrato.</p>}</Panel>
        {d.contract && <Panel title={`Decisiones sobre ${d.last}`}>
          {titular && mate && <LinkRow icon="balanza" title="Cambiar el estatus" sub={d.contract.role === 'first' ? 'Hoy es el primer piloto' : d.contract.role === 'second' ? 'Hoy es el segundo piloto' : 'Hoy corren en igualdad'} onClick={() => setDlg('estatus')} />}
          {titular && <LinkRow icon="cambiar" title="Bajar del auto" sub={nx && nx.team === t.id ? 'Tiene contrato para el año que viene' : 'Poner a otro sin rescindir'} onClick={() => setDlg('banco')} />}
          <LinkRow icon="salir" title="Rescindir el contrato" sub="Se paga y se va" onClick={() => setDlg('fuera')} />
        </Panel>}
      </aside>
      <Estatus s={s} open={dlg === 'estatus'} onClose={() => setDlg(null)} /><Banco s={s} d={d} open={dlg === 'banco'} onClose={() => setDlg(null)} /><Rescision s={s} d={d} open={dlg === 'fuera'} onClose={() => setDlg(null)} />
    </div>
  );
}
/** De dónde viene: las últimas temporadas y el total de carrera */
export function Historia({ s, d }: { s: GameState; d: Driver }) {
  const l = [...d.seasons].sort((a, b) => b.year - a.year).slice(0, 5), k = d.career; if (!l.length && !k.starts) return null;
  const tot = [k.starts && plural(k.starts, 'gran premio', 'grandes premios'), k.wins && plural(k.wins, 'victoria', 'victorias'), k.podiums && plural(k.podiums, 'podio', 'podios'), k.poles && plural(k.poles, 'pole', 'poles'), k.titles && plural(k.titles, 'título', 'títulos')].filter((x): x is string => !!x);
  return <Panel title="De dónde viene" note={l.length && tot.length ? `${lista(tot)} en Fórmula 1.` : undefined}>{!l.length && <p className="u-2">{upper(lista(tot))} en Fórmula 1{k.bestFinish && !k.wins ? `. Su mejor resultado es un ${k.bestFinish}.º puesto` : ''}. Suma {num(k.points)} puntos en su carrera.</p>}<ol className="pil-hist">{l.map((x) => <li key={`${x.year}${x.series}${x.team}`}><time>{x.year}</time><span><b>{s.teams[x.team]?.name ?? juniorTeam(x.team)}</b><small>{x.series === 'F1' ? 'Fórmula 1' : x.series}</small></span><span className="u-dato">{x.pos ? `${x.pos}.º` : '–'}</span><span className="u-dato">{plural(x.points, 'punto', 'puntos')}</span><small>{[x.wins && plural(x.wins, 'victoria', 'victorias'), x.podiums && plural(x.podiums, 'podio', 'podios')].filter(Boolean).join(', ')}</small></li>)}</ol></Panel>;
}
function Suplente({ s, d }: { s: GameState; d: Driver }) {
  const ok = query('superLicenceOk', (a) => a.superLicenceOk(d, s.year, s.date), null), fp = query('rookieEligible', (a) => a.rookieEligible(s, d.id), null), last = d.seasons[d.seasons.length - 1];
  return <div className="pil-sup"><p>{ok?.ok ? `Tiene la superlicencia en regla: si falta uno de los titulares, puede correr mañana.` : `No puede correr un gran premio. ${ok?.reason ?? ''}`}{fp?.ok ? ' Sirve para cumplir con las prácticas de novatos.' : ''}</p>{d.career.starts > 0 ? <p>Largó {plural(d.career.starts, 'gran premio', 'grandes premios')} y sumó {plural(d.career.points, 'punto', 'puntos')}.</p> : last ? <p>Lo último que corrió completo: {last.series} en {last.year}{last.pos ? `, ${last.pos}.º` : ''}.</p> : null}{(d.academy === s.playerTeam || s.teams[s.playerTeam]!.academy.includes(d.id)) && <Button icon="academia" onClick={() => navigate('academia', d.id)}>Ver su plan de carrera</Button>}</div>;
}
