/** Mejoras del año: lo que prometió el túnel contra lo que midió la pista. */
import { useMemo, useState } from 'react';
import type { GameState } from '@core/types';
import { num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { Button, cx, EmptyState, LineChart, Panel, Tag, useMobile } from '@ui/kit';
import { gpShort, isPart, mine, PART, seg, specName, segS } from './comun';

interface Row { id: string; name: string; sub: string; gp: string; promised: number; real: number | null; verdict?: 'ok' | 'partial' | 'fail'; verified: number; order: number }
const WORD = { ok: ['ok', 'Cumplió'], partial: ['warn', 'A medias'], fail: ['bad', 'No funcionó'] } as const;

export function Upgrades({ s }: { s: GameState }) {
  const t = mine(s), log = t.tech?.log, trace = t.tech?.trace, mobile = useMobile(), [todas, setTodas] = useState(false);
  const rows = useMemo<Row[]>(() => {
    const gp = (n: number | null | undefined): string => { const r = s.season.rounds.find((x) => x.round === n); return r ? gpShort(r) : 'sin estrenar'; };
    const done: Row[] = (log ?? []).filter((x) => x.year === s.year).map((x, i) => ({ id: x.designId, name: isPart(x.type) ? PART[x.type].name : x.name, sub: /espec\. \d+|(?:baja|alta) carga/.exec(x.name)?.[0] ?? '', gp: gp(x.round), promised: x.promisedS, real: x.measuredS, verdict: x.verdict, verified: 1, order: (x.round ?? 0) * 100 + i }));
    const seen = new Set(done.map((r) => r.id));
    const open: Row[] = t.designs.filter((d) => d.year === s.year && d.baseId && !seen.has(d.id) && !d.withdrawn).map((d) => { const r = query('designReport', (a) => a.designReport(s, d.id), null); return { id: d.id, name: PART[d.type].name, sub: specName(d), gp: gp(d.introducedRound), promised: r?.promisedS ?? 0, real: r?.measuredS ?? null, verdict: r?.verdict, verified: r?.verified ?? 0, order: 1e6 + (d.introducedRound ?? 99) }; });
    return [...open, ...done].sort((a, b) => b.order - a.order);
  }, [s, s.date, log?.length, t.designs.length, t.units.length]);
  const chart = useMemo(() => { const l = (trace ?? []).filter((x) => x.year === s.year); return { x: l.map((p) => p.round), series: [{ label: 'Ganado', color: 'var(--equipo-texto)', values: l.map((p) => p.lapS) }] }; }, [trace?.length, s.year]);
  const judged = rows.filter((r) => r.verdict), good = judged.filter((r) => r.verdict === 'ok').length;
  const promised = judged.reduce((a, r) => a + r.promised, 0), real = judged.reduce((a, r) => a + (r.real ?? 0), 0);
  const lo = Math.min(0, ...rows.map((r) => Math.min(r.promised, r.real ?? 0))) * 1.1, hi = Math.max(0.05, ...rows.map((r) => Math.max(r.promised, r.real ?? 0))) * 1.1, X = (v: number): number => ((v - lo) / (hi - lo)) * 100;
  const moved = chart.series[0]!.values.some((v) => Math.abs(v ?? 0) > 0.004);
  const lead = judged.length === 0 ? (rows.length ? 'Todavía no hay veredicto de pista: hace falta girar con las piezas nuevas.' : undefined)
    : `${judged.length === 1 ? (good ? 'La única probada cumplió' : 'La única probada no cumplió') : good === judged.length ? `Las ${judged.length} probadas cumplieron` : good === 0 ? `Ninguna de las ${judged.length} cumplió` : `${good === 1 ? 'Una' : good} de ${judged.length} ${good === 1 ? 'cumplió' : 'cumplieron'}`}. Prometían ${seg(promised)} por vuelta y dieron ${segS(real)}.`;
  return (
    <Panel title="Mejoras del año" note={lead}>
      {rows.length === 0 ? <EmptyState icon="tunel" title="Este año no estrenaste nada" action={<Button onClick={() => navigate('desarrollo', 'nuevo')}>Abrir un proyecto</Button>}>Los rivales sí van a traer piezas. Un paquete mayor tarda entre dos y tres meses en llegar al auto.</EmptyState> : (
        <div className={cx('aut-mej', moved && chart.x.length > 1 && 'con-graf')}>
          <ol className="aut-mejoras">{(mobile && !todas ? rows.slice(0, 3) : rows).map((r) => (
            <li key={r.id}>
              <span className="aut-m-que"><b>{r.name} <span className="u-2">{r.sub}</span></b><small>{r.gp}</small></span>
              <span className="aut-m-via" aria-hidden><u style={{ left: `${X(0)}%` }} />
                {r.real !== null && <i className={r.real >= r.promised * 0.72 ? 'es-bien' : 'es-mal'} style={{ left: `${X(Math.min(r.promised, r.real))}%`, width: `${Math.abs(X(r.real) - X(r.promised))}%` }} />}
                <em style={{ left: `${X(r.promised)}%` }} />{r.real !== null && <b style={{ left: `${X(r.real)}%` }} />}</span>
              <span className="aut-m-num u-dato"><span>prometía {seg(r.promised)}</span><b>{r.real === null ? (r.verified > 0 ? `en prueba, ${num(r.verified * 100)} %` : 'sin probar') : `dio ${segS(r.real)}`}</b></span>
              <span>{r.verdict ? <Tag tone={WORD[r.verdict][0]}>{WORD[r.verdict][1]}</Tag> : <Tag tone="info">Falta pista</Tag>}</span>
            </li>
          ))}{mobile && !todas && rows.length > 3 && <li className="es-mas"><Button size="s" onClick={() => setTodas(true)}>Ver las {rows.length}</Button></li>}</ol>
          {moved && chart.x.length > 1 && <div><h3 className="aut-sub">Ganado desde el arranque, s por vuelta</h3><LineChart label="Ganancia acumulada del auto desde el arranque de la temporada" x={chart.x} series={chart.series} height={200} area step fmtX={(v) => `Fecha ${v}`} fmtY={(v) => num(v, 2)} range={[0, null]} /></div>}
        </div>
      )}
    </Panel>
  );
}
