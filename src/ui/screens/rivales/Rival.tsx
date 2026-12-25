/** Un rival de cerca: dónde le ganás, qué está haciendo y qué podés hacer al respecto. */
import type { CSSProperties } from 'react';
import type { GameState, IntelOp, TeamId } from '@core/types';
import { bossMemory, evidenceOn, favor, INTEL, intelOn, pactUntil } from '@core/mgmt/world';
import { bossName } from '@core/mgmt/world/vars';
import { navigate } from '@app/router';
import { query } from '@app/api';
import { run } from '@app/store';
import { diffDays, fechaCorta } from '@core/util/dates';
import { dinero } from '@core/util/format';
import { Button, CarImage, cx, EntityLink, Flag, Panel, say, TeamMark, Tip } from '@ui/kit';
import { ensureContrast } from '@ui/kit/color';

import { chance, cuando, gpShort, mio, plural } from '../clasificacion/comun';
import { lista, PACE, PART, PARTS } from '../auto/comun';
import { duelo, estrenos, margenS, parrilla, seg, trato, zonas, type Punto } from './datos';

const FONDO = '#0f1011';
const color = (s: GameState, id: TeamId): string => ensureContrast(s.teams[id]!.colors.primary, FONDO, 3);
const rgb = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Tu color, salvo que se confunda con el de ellos: ahí, blanco o gris. */
const propio = (s: GameState, rival: TeamId): string => { const b = rgb(color(s, rival)), far = (h: string): number => Math.hypot(...rgb(h).map((x, i) => x - b[i]!)), me = color(s, s.playerTeam); return far(me) > 120 ? me : far('#f2f2ee') > 120 ? '#f2f2ee' : '#7d8488'; };
/** Barras hacia arriba: vos más rápido. Hacia abajo: ellos. Lo que falta va hueco. */
function Duelo({ s, rival, pts }: { s: GameState; rival: TeamId; pts: Punto[] }) {
  const t = s.teams[rival]!, max = Math.max(0.4, ...pts.map((p) => Math.min(2.5, Math.abs(p.v)))), up = estrenos(s), e = margenS(s, rival), fut = pts.filter((p) => p.futuro), top = [...fut].sort((a, b) => b.v - a.v)[0], next = fut[0], W = Math.max(...pts.map((p) => (up[rival]?.[p.r.round]?.length ?? 0)), 1);
  return (
    <section className="riv-duelo" style={{ '--a': propio(s, rival), '--b': color(s, rival), '--n': pts.length } as CSSProperties}>
      <header><h2>Tu auto contra el de ellos</h2><p>Barras llenas: la clasificación de cada fecha. Huecas: lo que calcula tu gente para lo que falta, con un margen de {seg(e)}.</p></header>
      <div className="riv-barras">
        <span className="riv-eje es-arriba">Vos más rápido</span><span className="riv-eje es-abajo">{t.name} más rápido</span>
        {pts.map((p) => { const h = (Math.min(2.5, Math.abs(p.v)) / max) * 50, mio = p.v > 0, n = up[rival]?.[p.r.round] ?? []; return (
          <Tip key={p.r.round} text={<><b>{gpShort(p.r)}</b><br />{Math.abs(p.v) < 0.005 ? 'Iguales' : `${mio ? 'Vos' : t.name}, ${seg(Math.abs(p.v))} más ${mio ? 'rápido' : 'rápidos'}`}{p.futuro ? ' (cálculo)' : ' en clasificación'}{n.length > 0 && <><br />{t.name} estrenó {lista(n.map((x) => PART[x].name.toLowerCase()))}</>}</>}>
            <button type="button" className={cx('riv-fecha', p.futuro && 'es-hueca', p === next && 'es-prox', p === top && p.v > -0.05 && 'es-mejor')} onClick={() => navigate('calendario', p.r.circuit)} aria-label={`${gpShort(p.r)}: ${mio ? 'vos' : t.name} ${seg(Math.abs(p.v))} más rápido`}>
              <i className={mio ? 'es-mio' : 'es-de'} style={{ height: `${Math.max(1, h)}%`, [mio ? 'bottom' : 'top']: '50%' }} /><Flag c={p.r.nat} w={16} /></button>
          </Tip>); })}
      </div>
      <div className="riv-ups" aria-label={`Piezas que estrenó ${t.name}`}><span>Estrenos de {t.name}</span>{pts.map((p) => <div key={p.r.round}>{(up[rival]?.[p.r.round] ?? []).map((x, i) => <i key={i} style={{ height: Math.max(6, 28 / W) }} />)}</div>)}</div>
      {next && <p className="riv-dato">{next.v > 0 ? `En ${gpShort(next.r)}, la próxima, deberías estar ${seg(next.v)} adelante.` : `En ${gpShort(next.r)}, la próxima, deberían sacarte ${seg(-next.v)}.`} {top && top !== next ? (top.v > 0 ? <>Tu mejor chance de ganarles es <b>{gpShort(top.r)}</b>: {seg(top.v)} a favor.</> : <>Donde más cerca te ponés es <b>{gpShort(top.r)}</b>, y aun así te sacan {seg(-top.v)}.</>) : ''}</p>}
    </section>
  );
}
function Zonas({ s, rival }: { s: GameState; rival: TeamId }) {
  const Z = zonas(s, rival).sort((a, b) => b.s - a.s), max = Math.max(0.05, ...Z.map((z) => Math.abs(z.s)));
  return <Panel title="Dónde gana cada uno" note={`Segundos por vuelta, estimados mirando tiempos y fotos. Tu gente conoce el auto de ${s.teams[rival]!.name} ${intelOn(s, rival) > 40 ? 'bastante bien' : intelOn(s, rival) > 0 ? 'algo' : 'sólo desde afuera'}.`}><ul className="riv-zonas" style={{ '--a': propio(s, rival), '--b': color(s, rival) } as CSSProperties}>{Z.map((z) => <li key={z.key}><Tip text={PACE[z.key].tip}><span>{PACE[z.key].name}</span></Tip><div><i className={z.s > 0 ? 'es-mio' : 'es-de'} style={{ width: `${(Math.abs(z.s) / max) * 50}%`, [z.s > 0 ? 'right' : 'left']: '50%' }} /></div><b>{Math.abs(z.s) < 0.005 ? 'Parejos' : `${z.s > 0 ? 'Vos' : s.teams[rival]!.shortCode} ${seg(Math.abs(z.s))}`}</b></li>)}</ul></Panel>;
}
const GANA: Record<IntelOp['type'], string> = { gps: 'Sabés mejor dónde gana y dónde pierde', photos: 'Ahorra semanas a tu oficina técnica', poach: 'Seis ingenieros y lo que saben', leak: 'Lo más valioso: por dónde van a ir' };
const RIESGO: Record<IntelOp['type'], string> = { gps: 'Es legal, no hay riesgo', photos: 'Si los ven, un papelón y nada más', poach: 'Si se enteran, carta de abogados', leak: 'Si se sabe, investigación de la FIA' };
function Mirar({ s, rival }: { s: GameState; rival: TeamId }) {
  const t = s.teams[rival]!, ops = s.politics.intel, run1 = ops.find((o) => o.target === rival && o.status === 'running'), run2 = ops.filter((o) => o.status === 'running'), old = ops.filter((o) => o.target === rival && o.status !== 'running').slice(0, 3), ev = PARTS.filter((p) => evidenceOn(s, rival, p) > 0), cash = mio(s).finance.cashM;
  return (
    <Panel strong title={`Mirar de cerca a ${t.name}`} note="Hasta dos operaciones a la vez, una por equipo.">
      {run1 ? <div className="riv-op-on"><b>{INTEL[run1.type].title}</b><span className="riv-avance"><i style={{ width: `${Math.min(100, (diffDays(run1.startedOn, s.date) / Math.max(1, diffDays(run1.startedOn, run1.endsOn))) * 100)}%` }} /></span><p>En marcha. Te informan {cuando(s.date, run1.endsOn)}.</p></div>
        : <ul className="riv-ops">{(['gps', 'photos', 'poach', 'leak'] as const).map((k) => { const i = INTEL[k], why = run2.length >= 2 ? 'Ya tenés dos operaciones en marcha' : cash < i.costM ? 'No hay caja para eso' : undefined; return <li key={k}><div><b>{i.title}</b><p>{GANA[k]}. {RIESGO[k]}{i.risk > 0 ? `: pasa ${i.risk < 0.03 ? 'casi nunca' : chance(i.risk)}` : ''}.</p></div><span>{dinero(i.costM, 2)}<small>{plural(i.days, 'día', 'días')}</small></span><Button size="s" disabled={!!why} why={why} onClick={() => run((a, g) => a.startIntel(g, { type: k, target: rival }))}>Mandar</Button></li>; })}</ul>}
      {ev.length > 0 && <p className="riv-ev">Juntaste indicios sobre {lista(ev.map((p) => PART[p].name.toLowerCase()))}. <button type="button" className="enlace" onClick={() => navigate('politica', 'comisarios')}>Ver si alcanza para protestar</button></p>}
      {old.length > 0 && <ul className="riv-viejas">{old.map((o) => <li key={o.id}>{o.result ?? INTEL[o.type].title}<time>{fechaCorta(o.endsOn)}</time></li>)}</ul>}
    </Panel>
  );
}
export function Rival({ s, rival }: { s: GameState; rival: TeamId }) {
  const t = s.teams[rival]!, me = mio(s), row = parrilla(s).find((x) => x.id === rival)!, pts = duelo(s, rival), past = pts.filter((p) => !p.futuro), won = past.filter((p) => p.v > 0).length, rel = me.relTeams[rival] ?? 0, fav = favor(s, rival), mem = bossMemory(s, rival), pact = pactUntil(s, rival), au = query('gridAudit', (a) => a.gridAudit(s), []).find((x) => x.team === rival);
  return (
    <article className="riv-uno">
      <header className="riv-cab" style={{ '--b': color(s, rival) } as CSSProperties}>
        <div><TeamMark team={t} size={52} /><h2>{t.name}</h2><p>{row.vs > 0.03 ? <>Hoy te sacan <b>{seg(row.vs)}</b> por vuelta.</> : row.vs < -0.03 ? <>Hoy les sacás <b>{seg(-row.vs)}</b> por vuelta.</> : 'Hoy van iguales.'} {past.length > 0 && `Les ganaste la clasificación en ${won} de ${plural(past.length, 'fecha', 'fechas')}.`}</p></div>
        <CarImage team={t} livery={t.livery} custom={t.custom} alt={`Auto de ${t.name}`} />
      </header>
      {pts.length > 0 && <Duelo s={s} rival={rival} pts={pts} />}
      <div className="riv-dos">
        <div><Mirar s={s} rival={rival} />{au && <Panel title="En qué andan"><dl className="riv-hechos"><div><dt>Piezas nuevas este año</dt><dd>{au.partsIntroduced}</dd></div><div><dt>Gasto estimado</dt><dd>entre {dinero(au.spendEstM[0], 0)} y {dinero(au.spendEstM[1], 0)}, sobre un tope de {dinero(au.capLimitM, 0)}</dd></div><div><dt>Horas de túnel</dt><dd>{au.atrPct} % de la base{au.atrPct > me.atr.pct ? ', más que vos' : au.atrPct < me.atr.pct ? ', menos que vos' : ', igual que vos'}</dd></div><div><dt>Pilotos</dt><dd>{t.drivers.map((d, i) => { const c = d ? s.drivers[d]?.contract : undefined; return d ? <span key={d}>{i > 0 && ' y '}<EntityLink kind="driver" id={d} />{c ? ` (hasta ${c.until})` : ''}</span> : null; })}</dd></div>{au.lastUpdates[0] && <div><dt>Lo último que estrenaron</dt><dd>{PART[au.lastUpdates[0].part].name}, fecha {au.lastUpdates[0].round}. Motivo declarado: {say(au.lastUpdates[0].reasonKey).toLowerCase()}</dd></div>}</dl></Panel>}</div>
        <div><Zonas s={s} rival={rival} /><Panel title={`${bossName(s, rival)} y vos`} note={`${trato(rel)}.${fav > 0 ? ` Te deben ${fav === 1 ? 'un favor' : `${fav} favores`}.` : fav < 0 ? ` Les debés ${fav === -1 ? 'un favor' : `${-fav} favores`}.` : ''}${pact ? ` Tienen un pacto hasta el ${fechaCorta(pact)}.` : ''}`}>{mem.length ? <ul className="riv-mem">{mem.slice(0, 6).map((m, i) => <li key={i} className={m.delta > 0 ? 'es-bien' : 'es-mal'}><time>{fechaCorta(m.date)}</time><span>{m.text}</span></li>)}</ul> : <p className="u-2">Todavía no pasó nada entre ustedes que valga la pena recordar.</p>}</Panel></div>
      </div>
    </article>
  );
}
