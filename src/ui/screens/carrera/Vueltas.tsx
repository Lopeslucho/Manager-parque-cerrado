/** Vueltas: tiempo por tiempo de tus dos autos y del rival elegido, con el ritmo limpio arriba. */
import { cx, LineChart, TyreBadge } from '@ui/kit';
import { useMemo } from 'react';
import { usePulso, useVivo } from './sesion';
import { cron, n1 } from './textos';
import { colorDe } from './Torre';

export function Vueltas() {
  const v = useVivo(), f = usePulso(1000), foco = v.foco((x) => x), yo = v.esMio.has(foco.car) ? foco.car : v.mios[0]!, rival = foco.rival ?? v.delante(yo) ?? v.detras(yo), cols = [...v.mios, ...(rival !== null && !v.esMio.has(rival) ? [rival] : [])], n = Math.max(0, ...cols.map((i) => v.reg.vueltas[i]!.length));
  const mejor = Math.min(...v.reg.vueltas.flatMap((l) => l.map((x) => x.time))), ritmo = cols.map((i) => v.reg.ritmo(i, 5)), ref = v.reg.ritmo(v.orden[0] ?? 0, 5), x = useMemo(() => Array.from({ length: n + 1 }, (_, k) => k), [n]);
  return (
    <div className="car-est u-scroll">
      {v.esCarrera && <section><h4>Ritmo limpio, últimas 5 vueltas</h4><ul className="car-ritmos">{cols.map((i, k) => <li key={i}><small><i className="car-raya" style={{ background: colorDe(v, i) }} />{v.apellido(i)}</small><b className="u-dato">{ritmo[k] ? cron(ritmo[k]!, 2) : '–'}</b><small>{ritmo[k] && ref ? (Math.abs(ritmo[k]! - ref) < 0.05 ? 'como el líder' : `${ritmo[k]! > ref ? '+' : '−'}${n1(Math.abs(ritmo[k]! - ref), 2)} al líder`) : 'sin vueltas limpias'}</small></li>)}</ul></section>}
      {n > 2 && v.esCarrera && <section><h4>Puestos</h4><LineChart x={x} label="Puesto al cerrar cada vuelta" height={150} invertY range={[1, v.entries.length]} fmtX={(l) => (l ? `Vuelta ${l}` : 'Largada')} fmtY={(y) => `${Math.round(y)}.º`} series={cols.map((i, k) => ({ label: v.apellido(i), color: colorDe(v, i), values: x.map((l) => (l === 0 ? v.reg.largada[i] ?? null : v.reg.vueltas[i]![l - 1]?.pos ?? null)), dash: k === 1, quiet: k === 2, width: k === 0 ? 3 : 2 }))} legend /></section>}
      <section><table className="car-tabla car-vueltas"><thead><tr><th>{v.esCarrera ? 'Vuelta' : 'Lanzada'}</th>{cols.map((i) => <th key={i}>{v.codigo(i)}</th>)}</tr></thead><tbody>
        {Array.from({ length: Math.min(n, 40) }, (_, q) => n - q).map((l) => { const fl = v.reg.vueltas[cols[0]!]![l - 1]?.flag; return <tr key={l} className={cx((fl === 'sc' || fl === 'vsc') && 'es-sc')}><td className="u-dato">{l}</td>{cols.map((i) => { const y = v.reg.vueltas[i]![l - 1], pb = y && Math.min(...v.reg.vueltas[i]!.map((z) => z.time)) === y.time; return <td key={i} className="u-dato">{y?.flag === 'red' ? <small>roja</small> : y ? <span className={cx(y.time === mejor ? 'es-violeta' : pb && 'es-verde')}><TyreBadge kind={y.kind} size={14} /> {cron(y.time, 2)}{y.box ? <em>B</em> : null}</span> : ''}</td>; })}</tr>; })}
      </tbody></table>{!n && <p className="car-nota">Nadie cerró una vuelta todavía.</p>}<p className="car-nota">{v.esCarrera ? 'B: paró en boxes. ' : ''}Tocá un auto en la torre o en el mapa para compararlo.</p></section>
    </div>
  );
}
