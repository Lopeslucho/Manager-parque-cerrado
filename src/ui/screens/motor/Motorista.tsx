/** Con qué motor corremos los próximos años: el contrato, los otros motoristas y el motor propio. */
import { useState } from 'react';
import type { GameState } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, DocPaper, Flag, Meter, Notice, Panel, Seal, Segmented, sfx, Stepper, Tag } from '@ui/kit';
import { lista } from '../pilotos/gente';
import { FOCO, opciones, vistas, type Vista } from './datos';

const seg = (v: number): string => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v), 2)} s`, RUBROS: [string, (r: Record<string, number>) => number][] = [['Potencia', (r) => r.icePower!], ['Energía', (r) => (r.ersDeploy! + r.ersHarvest!) / 2], ['Confiabilidad', (r) => r.reliability!], ['Respuesta', (r) => r.driveability!]];
export function Motorista({ s, sel, onPick }: { s: GameState; sel?: string; onPick: (id: string) => void }) {
  const t = s.teams[s.playerTeam]!, vs = vistas(s).sort((a, b) => b.lapS - a.lapS), op = opciones(s), id = vs.some((v) => v.pu === sel) ? sel! : t.pu.pu, v = vs.find((x) => x.pu === id), o = op.find((x) => x.pu === id), m = s.puMakers[id], mine = id === t.pu.pu, [years, setYears] = useState(3), cur = s.puMakers[t.pu.pu], max = Math.max(0.3, ...vs.map((x) => Math.abs(x.lapS) + x.err)), limite = `${s.year}-06-01`, faltan = diffDays(s.date, limite);
  const equipos = (pu: string): string => lista(s.teamOrder.filter((x) => s.teams[x]!.pu.pu === pu).map((x) => s.teams[x]!.name));
  if (!v || !m || !cur) return <p className="u-2">Todavía no hay datos de motoristas.</p>;
  return (
    <div className="mot-tablero">
      <div className="mot-col">
        <Panel strong title="Los motores de la grilla" note={`Cuánto ganarías o perderías por vuelta con cada uno. ${faltan > 0 ? `Para cambiar en ${s.year + 1} hay que firmar antes del 1 de junio: ${faltan === 1 ? 'falta 1 día' : `faltan ${faltan} días`}.` : `El plazo para cambiar en ${s.year + 1} venció el 1 de junio.`}`}>
          <ul className="mot-lista">{vs.map((x: Vista) => { const k = s.puMakers[x.pu]!, q = op.find((y) => y.pu === x.pu); return (
            <li key={x.pu}><button type="button" aria-pressed={x.pu === id} className={cx(x.pu === id && 'es-elegida')} onClick={() => { sfx('tap'); onPick(x.pu); }}>
              <span><b><Flag c={k.nat} w={18} /> {k.name}</b><small>{equipos(x.pu) || 'Sin equipos'}</small></span>
              <span className="mot-dif" aria-label={x.mine ? 'El tuyo' : seg(x.lapS)}><i className={cx(x.lapS > 0 ? 'es-mas' : 'es-menos')} style={x.lapS >= 0 ? { left: '50%', width: `${(x.lapS / max) * 50}%` } : { right: '50%', width: `${(-x.lapS / max) * 50}%` }} />{x.err > 0 && <s style={{ left: `${50 + ((x.lapS - x.err) / max) * 50}%`, width: `${(x.err / max) * 100}%` }} />}</span>
              <em className="u-dato">{x.mine ? 'el tuyo' : seg(x.lapS)}</em><span className="mot-puede">{t.nextPu?.pu === x.pu ? <Tag tone="ok">firmado</Tag> : q?.available ? dinero(q.costM) : 'no disponible'}</span></button></li>); })}</ul>
        </Panel>
        <Propio s={s} />
      </div>
      <Panel title={m.name} className="mot-ficha">
        <div className="mot-rubros">{RUBROS.map(([n, f]) => { const a = f(v.ratings), b = f(vs.find((x) => x.mine)?.ratings ?? v.ratings); return <Meter key={n} size="s" value={a} tone="neutral" mark={mine ? undefined : { at: b, label: 'El tuyo' }} label={n} right={mine ? num(a) : `${num(a)}, el tuyo ${num(b)}`} />; })}</div>
        <p className="u-2">{m.aduo.gapPct >= 2 ? `La FIA lo mide ${num(m.aduo.gapPct, 1)} % por debajo del mejor motor térmico${m.aduo.upgradesLeft ? `: tiene ${m.aduo.upgradesLeft === 1 ? 'una mejora extra' : `${m.aduo.upgradesLeft} mejoras extra`} para estrenar este año` : ''}. ` : 'Está entre los que más potencia tienen: no recibe mejoras extra. '}Trabaja en {FOCO[m.development.focus]?.n.toLowerCase()}, y lo que logre entra el año que viene.</p>
        {mine && <DocPaper kind="contrato" title="Contrato de suministro" sealed={`pu-${t.id}-${t.pu.until}`} sealText="Firmado"><dl className="mot-clau"><div><dt>Motorista</dt><dd>{m.maker}</dd></div><div><dt>Hasta</dt><dd>fines de {t.pu.until}</dd></div><div><dt>Condición</dt><dd>{t.pu.works ? 'Equipo de fábrica' : 'Cliente'}</dd></div><div><dt>Por temporada</dt><dd>{t.pu.costM ? dinero(t.pu.costM) : 'Lo paga la casa'}</dd></div></dl></DocPaper>}
        {mine && t.pu.works && <div className="mot-foco"><Segmented label="En qué trabaja" value={m.development.focus} onChange={(f) => run((a, g) => a.setPuFocus(g, f), { ok: `Prioridad: ${FOCO[f]!.n.toLowerCase()}` })} options={(['power', 'ers', 'reliability'] as const).map((f) => ({ value: f, label: FOCO[f]!.n }))} block /><p className="u-chico u-2">{FOCO[m.development.focus]?.d}. Cambiar de rumbo pierde una quinta parte de lo avanzado.</p></div>}
        {t.nextPu ? <Notice>{t.nextPu.pu === id ? `Ya está firmado para ${s.year + 1}, hasta ${t.nextPu.until}.` : `En ${s.year + 1} corrés con ${s.puMakers[t.nextPu.pu]?.name}.`}</Notice>
          : o?.available ? <section className="mot-firma"><h3>{mine ? 'Extender el contrato' : `Firmar para ${o.forYear}`}</h3><Stepper label="Años" value={years} min={1} max={5} onChange={setYears} />
            <dl className="mot-clau"><div><dt>Por temporada</dt><dd>{dinero(o.costM)}</dd></div><div><dt>Quedarías atado</dt><dd>hasta fines de {mine ? Math.max(t.pu.until, s.year) + years : s.year + years}</dd></div>{!!o.exitFeeM && <div><dt>Romper el actual</dt><dd className="u-mal">{dinero(o.exitFeeM)}, hoy</dd></div>}{!mine && <div><dt>Por vuelta</dt><dd className={cx(v.lapS > 0 ? 'u-bien' : 'u-mal')}>{seg(v.lapS)}, con ±{num(v.err, 2)} de duda</dd></div>}</dl>
            {!mine && <p className="u-chico u-2">Un proveedor nuevo hay que aprender a integrarlo: el primer año no rinde todo lo que dice el banco.</p>}
            <Seal key={`${id}${t.pu.until}`} id={`pu-${id}-${s.year}`} label={mine ? 'Firmar la extensión' : 'Firmar con el motorista'} note={`${m.maker}, ${years} ${years === 1 ? 'año' : 'años'}. No se puede deshacer.`} disabled={!!o.exitFeeM && o.exitFeeM > t.finance.cashM} why="No alcanza la caja para romper el contrato actual" onSeal={() => run((a, g) => a.signPu(g, id, years), { ok: mine ? 'Contrato extendido' : `Motor ${m.name} desde ${o.forYear}` }).ok} /></section>
          : <Notice tone="warn">{o?.reason ?? 'No compite el año que viene.'}</Notice>}
      </Panel>
    </div>
  );
}
function Propio({ s }: { s: GameState }) {
  const t = s.teams[s.playerTeam]!, p = t.tech?.ownPu, fab = t.facilities.factory.level, caja = t.finance.cashM, entra = s.year + 4 + (s.date.slice(5) > '06-30' ? 1 : 0), ok = [{ si: fab >= 8, t: `Taller de nivel 8`, d: `Hoy es ${fab}`, go: true }, { si: caja >= 60, t: 'US$ 60 M en caja', d: `Hoy hay ${dinero(caja)}` }];
  if (t.pu.works && s.puMakers[t.pu.pu]?.worksTeam === t.id && !p) return null;
  return (
    <Panel title="Motor propio" note={p ? undefined : 'Dejar de depender de otro. Es la apuesta más cara y más larga que hay.'} className="mot-propio">
      {p ? <><Meter value={p.progress * 100} tone="team" label={p.done ? 'Homologado' : `Debuta en ${p.entryYear}`} right={`${dinero(p.investedM)} de ${dinero(p.totalM)}`} /><p className="u-2">Empezó el {fechaCorta(p.startedOn)} de {p.startedOn.slice(0, 4)}. {p.done ? `Corre en ${p.entryYear}.` : p.stalledWeeks ? `Estuvo ${p.stalledWeeks} semanas parado por falta de plata: medio año parado lo atrasa una temporada.` : 'La cuota sale sola todas las semanas, por fuera del tope.'}</p></>
        : <><dl className="mot-clau"><div><dt>Cuesta en total</dt><dd>{dinero(460)}, unos {dinero(115)} por año</dd></div><div><dt>Debutaría en</dt><dd>{entra}</dd></div><div><dt>Al principio</dt><dd>por detrás de la media: es lo normal en un debut</dd></div></dl>
          <ul className="mot-req">{ok.map((x) => <li key={x.t} className={cx(x.si && 'es-si')}><b>{x.t}</b><span>{x.d}</span>{!x.si && x.go && <Button size="s" onClick={() => navigate('fabrica', 'factory')}>Ver la obra</Button>}</li>)}</ul>
          {ok.every((x) => x.si) && <Seal id={`propio-${t.id}`} label="Arrancar el programa" note={`Se pagan ${dinero(18)} hoy y la cuota sale todas las semanas.`} onSeal={() => run((a, g) => a.startOwnPuProgram(g), { ok: 'Arranca el motor propio' }).ok} />}</>}
    </Panel>
  );
}
