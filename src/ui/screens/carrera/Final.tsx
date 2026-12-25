/** Después de la bandera: qué pasó con tus autos y por qué. Las tablas, en el informe del fin de semana. */
import { api } from '@app/api';
import { navigate } from '@app/router';
import { game } from '@app/store';
import { Button, Causes, cx, PosBadge } from '@ui/kit';
import { useVivo, type Vivo } from './sesion';
import { causa, contraEsperado, cron, n1, SESION, vueltas } from './textos';

/** Contra el que terminó justo adelante: dónde estuvo la diferencia, con lo que se midió en pista */
function contra(v: Vivo, yo: number, el: number): string[] {
  const out: string[] = [], r = v.final().classification, A = r.find((c) => c.idx === yo)!, B = r.find((c) => c.idx === el)!;
  const quieto = (i: number): { t: number; n: number } => { const p = v.reg.paradas.filter((x) => x.car === i && !x.roja); return { t: p.reduce((s, x) => s + x.time + x.lost, 0), n: p.length }; }, a = quieto(yo), b = quieto(el);
  if (a.n !== b.n) out.push(b.n < a.n ? `Paró ${a.n - b.n === 1 ? 'una vez menos' : `${a.n - b.n} veces menos`} que ${v.apellido(yo)}.` : `Paró ${b.n - a.n === 1 ? 'una vez más' : `${b.n - a.n} veces más`} y aun así terminó adelante: goma más fresca al final.`); else if (a.n && Math.abs(a.t - b.t) > 0.8) out.push(b.t < a.t ? `Estuvo ${n1(a.t - b.t)} s menos quieto en boxes.` : `Perdió ${n1(b.t - a.t)} s más en boxes: la diferencia no fue ahí.`);
  const med = (i: number): number | null => { const l = v.reg.vueltas[i]!.filter((x) => !x.box && x.lap > 1 && x.flag === 'green').map((x) => x.time).sort((x, y) => x - y); return l.length > 5 ? l[l.length >> 1]! : null; }, ma = med(yo), mb = med(el);
  if (ma && mb) out.push(Math.abs(ma - mb) < 0.05 ? 'En vuelta limpia fueron iguales.' : mb < ma ? `Fue ${n1(ma - mb, 2)} s por vuelta más rápido con pista libre.` : `En vuelta limpia fuiste ${n1(mb - ma, 2)} s más rápido: te faltó pista libre.`);
  const la = v.reg.vueltas[yo]![0]?.pos, lb = v.reg.vueltas[el]![0]?.pos; if (la && lb && A.gridPos && B.gridPos) { const ga = A.gridPos - la, gb = B.gridPos - lb; if (gb - ga >= 2) out.push(`Largó mejor: ${gb > 0 ? `ganó ${gb} ${gb === 1 ? 'puesto' : 'puestos'}` : 'no perdió nada'} en la primera vuelta${ga < 0 ? ` y ${v.apellido(yo)} cedió ${-ga}` : ''}.`); }
  return out.slice(0, 3);
}
export function Final() {
  const v = useVivo(), r = v.final(), mios = r.classification.filter((c) => v.esMio.has(c.idx)).sort((a, b) => a.pos - b.pos), sim = v.clave === 'simulacro', g = game();
  const causas = v.esCarrera && !sim && v.clave === 'RACE' ? api.explainRound(g, r.round) : [], gana = r.classification[0]!, t = mios[0], pts = mios.reduce((n, c) => n + c.points, 0);
  const esperado = v.clave === 'RACE' ? (c: (typeof mios)[number]): number => contraEsperado(g.debriefs[`r${r.year}-${r.round}:${c.idx % 2}`] ?? [], c)?.esperado ?? 0 : null;
  const titulo = !t ? SESION[v.clave] : v.esCarrera ? (t.pos === 1 && t.status === 'finished' ? `¡Ganó ${v.apellido(t.idx)}!` : pts > 0 && !sim ? `${pts} ${pts === 1 ? 'punto' : 'puntos'}: ${mios.map((c) => `${v.apellido(c.idx)} ${c.status === 'finished' ? `${c.pos}.º` : 'abandonó'}`).join(', ')}` : mios.map((c) => `${v.apellido(c.idx)} ${c.status === 'finished' ? `${c.pos}.º` : 'abandonó'}`).join(', ')) : v.esClasi ? mios.map((c) => `${v.apellido(c.idx)} ${c.pos}.º`).join(', ') : `Terminó la ${SESION[v.clave].toLowerCase()}`;
  const lug = t && t.status === 'finished' ? r.classification.findIndex((c) => c.idx === t.idx) : -1, el = v.esCarrera && lug > 0 ? r.classification[lug - 1]! : null, dif = el && !v.esMio.has(el.idx) ? contra(v, t!.idx, el.idx) : [];
  return (
    <div className="car-final" role="dialog" aria-label="Terminó la sesión">
      <div className="car-final-caja">
        <small>{v.gp} · {SESION[v.clave]}</small><h1>{titulo}</h1>
        {causas.length > 0 && <Causes items={causas} title="Por qué" />}
        {el && dif.length > 0 && <section className="car-contra"><h2>Qué hizo mejor {v.apellido(el.idx)}, {el.pos}.º</h2><ul>{dif.map((x) => <li key={x}>{x}</li>)}</ul></section>}
        <table><thead><tr><th>Puesto</th><th>Piloto</th>{v.esCarrera ? <><th>Largó</th>{esperado && <th className="no-movil">Esperábamos</th>}<th>Paradas</th><th>Mejor vuelta</th></> : <><th>Mejor vuelta</th><th>A la punta</th><th>Vueltas</th></>}</tr></thead>
          <tbody>{(mios.some((c) => c.idx === gana.idx) ? mios : [gana, ...mios]).map((c) => <tr key={c.idx} className={cx(v.esMio.has(c.idx) && 'es-mio')}>
            <td><PosBadge pos={c.pos} mine={v.esMio.has(c.idx)} dnf={c.status !== 'finished'} /></td><td>{v.entries[c.idx]!.name}{c.status !== 'finished' && c.status !== 'dns' && <small> {`fuera por ${causa(c.dnfCause)}`}</small>}{esperado && v.esMio.has(c.idx) && esperado(c) > 0 && <small className="si-movil">esperábamos {esperado(c)}.º</small>}</td>
            {v.esCarrera ? <><td className="u-dato">{c.gridPos > 0 ? `${c.gridPos}.º` : 'boxes'}</td>{esperado && <td className="u-dato no-movil">{v.esMio.has(c.idx) && esperado(c) ? `${esperado(c)}.º` : ''}</td>}<td className="u-dato">{c.stops}</td><td className="u-dato">{cron(c.bestLap)}</td></> : <><td className="u-dato">{cron(c.bestLap)}</td><td className="u-dato">{c.idx === gana.idx || !(c.bestLap > 0) ? '–' : `+${n1(c.bestLap - gana.bestLap, 3)}`}</td><td className="u-dato">{vueltas(c.laps)}</td></>}
          </tr>)}</tbody></table>
        <footer>{sim ? <Button kind="primary" size="l" iconEnd="adelante" onClick={() => navigate(g.weekend ? 'finde' : 'escritorio')}>{g.weekend ? 'Volver al fin de semana' : 'Ir a la fábrica'}</Button> : <Button kind="primary" size="l" onClick={() => navigate('finde', v.clave === 'RACE' ? 'informe' : undefined)}>{v.clave === 'RACE' ? 'Ver el informe' : 'Seguir con el fin de semana'}</Button>}</footer>
      </div>
    </div>
  );
}
