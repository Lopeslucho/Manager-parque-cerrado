/** Diferencias: toda la carrera en una línea por auto y la comparación de una vuelta contra otra, metro a metro. */
import { useMemo, useState } from 'react';
import { LineChart, Segmented, Select, type Series } from '@ui/kit';
import { useSize } from '@ui/kit';
import { usePulso, useVivo, type Vivo } from './sesion';
import { cron, n1 } from './textos';
import { afuera, colorDe } from './Torre';

function franjas(v: Vivo, hasta: number): { from: number; to: number; label?: string; color?: string }[] {
  const base = v.reg.vueltas[v.orden[0] ?? 0] ?? [], o: { from: number; to: number; label?: string; color?: string }[] = []; let a = -1;
  for (let l = 1; l <= hasta + 1; l++) { const fl = base[l - 1]?.flag, sc = fl === 'sc' || fl === 'vsc' || fl === 'red'; if (sc && a < 0) a = l; if (!sc && a >= 0) { o.push({ from: a - 0.5, to: l - 0.5, label: 'SC', color: '#ffd12e' }); a = -1; } }
  return o;
}
export function Diferencias() {
  const v = useVivo(), f = usePulso(1000), foco = v.foco((x) => x), yo = v.esMio.has(foco.car) ? foco.car : v.mios[0]!, [contra, setContra] = useState<'lider' | 'yo'>('lider'), lap = Math.max(0, f.lap - 1), mate = v.mios.find((x) => x !== yo), rival = foco.rival ?? v.delante(yo) ?? v.detras(yo);
  const otros = [...new Set([mate, rival, v.delante(yo), v.detras(yo)].filter((x): x is number => x !== undefined && x !== null && x !== yo))].slice(0, 3), x = useMemo(() => Array.from({ length: lap + 1 }, (_, k) => k), [lap]);
  const series = useMemo<Series[]>(() => {
    // referencia: el que iba primero al cerrar cada vuelta, o tu auto
    const ref = x.map((l) => (contra === 'yo' ? v.reg.meta(yo, l) : Math.min(...v.entries.map((e) => v.reg.meta(e.idx, l)).filter((t) => !Number.isNaN(t))))), s = (i: number, q: Partial<Series>): Series => ({ label: v.apellido(i), color: colorDe(v, i), values: x.map((l, k) => { const t = v.reg.meta(i, l); return l === 0 || Number.isNaN(t) || !Number.isFinite(ref[k]!) ? null : t - ref[k]!; }), ...q });
    return [s(yo, { width: 3 }), ...otros.map((i, k) => s(i, { ...(v.color(i) === v.color(yo) ? { dash: true } : {}), quiet: k > 1 }))];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, x, yo, contra, otros.join()]);
  const bandas = useMemo(() => franjas(v, lap), [v, lap]);
  return (
    <div className="car-est u-scroll">
      <section><div className="car-fila-tit"><h4>Toda la carrera</h4><Segmented size="s" label="Contra quién" value={contra} onChange={setContra} options={[{ value: 'lider', label: 'Al líder' }, { value: 'yo', label: `A ${v.codigo(yo)}` }]} /></div>
        {lap >= 2 ? <LineChart key={contra} x={x} series={series} label="Diferencia en segundos al cerrar cada vuelta" height={230} invertY legend bands={bandas} fmtX={(l) => `Vuelta ${l}`} fmtY={(y) => `${n1(y)} s`} /> : <p className="car-nota">Se dibuja desde la segunda vuelta.</p>}</section>
      <Vuelta v={v} yo={yo} rival={rival} />
    </div>
  );
}
/** Ganancia acumulada a lo largo de la última vuelta que los dos completaron limpia */
function Vuelta({ v, yo, rival }: { v: Vivo; yo: number; rival: number | null }) {
  const [caja, { w }] = useSize<HTMLDivElement>(), f = v.cuadro, G = v.geom, L = G.lengthM, rivales = v.orden.filter((x) => x !== yo && !afuera(f.cars[x]!));
  const ultima = (i: number): number | null => { const l = v.reg.vueltas[i]!; for (let k = l.length - 1; k >= Math.max(1, l.length - 6); k--) if (!l[k]!.box && l[k]!.flag === 'green') return l[k]!.lap; return null; }, a = ultima(yo), b = rival === null ? null : ultima(rival), d = a && b && rival !== null ? v.reg.comparar(yo, a, rival, b) : null;
  const H = 130, max = d ? Math.max(0.15, ...d.map(Math.abs)) : 1, X = (k: number): number => (k / (d ? d.length - 1 : 1)) * w, Y = (y: number): number => H / 2 - (y / max) * (H / 2 - 14), en = (s: number): number => (d ? d[Math.min(d.length - 1, Math.round((s / L) * (d.length - 1)))]! : 0);
  const cortes = [0, G.sectors[0], G.sectors[1], L], porSector = cortes.slice(1).map((s, k) => en(s) - en(cortes[k]!));
  return (
    <section><div className="car-fila-tit"><h4>Vuelta contra vuelta</h4><Select label="Comparar con" value={rival} options={rivales.map((x) => ({ value: x, label: v.apellido(x) }))} onChange={(x) => v.foco.setState({ rival: x })} /></div>
      {d && rival !== null && w > 0 ? <>
        <p className="car-nota">Tu vuelta {a} ({cron(v.reg.vueltas[yo]![a! - 1]!.time)}) contra la {b} de {v.apellido(rival)} ({cron(v.reg.vueltas[rival]![b! - 1]!.time)}). Arriba ganás, abajo perdés.</p>
        <div ref={caja}><svg width={w} height={H + 16} role="img" aria-label={`Diferencia a lo largo de la vuelta contra ${v.apellido(rival)}`}>
          {[G.sectors[0], G.sectors[1]].map((s) => <line key={s} x1={(s / L) * w} x2={(s / L) * w} y1={0} y2={H} stroke="var(--linea)" />)}<line x1={0} x2={w} y1={H / 2} y2={H / 2} stroke="var(--linea-fuerte)" />
          {G.corners.filter((_, k) => w > 330 || k % 2 === 0).map((c) => <text key={c.n} x={(c.s / L) * w} y={H + 12} textAnchor="middle" fontSize={11} fill="var(--txt-3)">{c.n}</text>)}
          <path d={`M0 ${H / 2}${Array.from(d, (y, k) => `L${X(k).toFixed(1)} ${Y(y).toFixed(1)}`).join('')}`} fill="none" stroke="var(--equipo-texto)" strokeWidth={2.2} strokeLinejoin="round" />
          <text x={w - 2} y={Y(d[d.length - 1]!) + (d[d.length - 1]! >= 0 ? -6 : 14)} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--txt)">{d[d.length - 1]! >= 0 ? '+' : '−'}{n1(Math.abs(d[d.length - 1]!), 2)}</text>
        </svg></div>
        <ul className="car-sectores">{porSector.map((s, k) => <li key={k}><small>Sector {k + 1}</small><b className={s >= 0 ? 'u-bien' : 'u-mal'}>{s >= 0 ? 'ganás' : 'perdés'} {n1(Math.abs(s), 2)}</b></li>)}</ul>
      </> : <div ref={caja}><p className="car-nota">Hace falta una vuelta limpia de los dos.</p></div>}
    </section>
  );
}
