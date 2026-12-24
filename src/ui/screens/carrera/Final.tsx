/** Después de la bandera: qué pasó con tus autos y por qué. Las tablas, en el informe del fin de semana. */
import { useMemo } from 'react';
import { api } from '@app/api';
import { navigate } from '@app/router';
import { game } from '@app/store';
import { Button, Causes, cx, PosBadge } from '@ui/kit';
import { useVivo } from './sesion';
import { causa, cron, n1, SESION, vueltas } from './textos';

export function Final() {
  const v = useVivo(), r = useMemo(() => v.sim.result(), [v]), mios = r.classification.filter((c) => v.esMio.has(c.idx)).sort((a, b) => a.pos - b.pos), sim = v.clave === 'simulacro', g = game();
  const causas = v.esCarrera && !sim && v.clave === 'RACE' ? api.explainRound(g, r.round) : [], gana = r.classification[0]!, t = mios[0], pts = mios.reduce((n, c) => n + c.points, 0);
  const titulo = !t ? SESION[v.clave] : v.esCarrera ? (t.pos === 1 && t.status === 'finished' ? `¡Ganó ${v.apellido(t.idx)}!` : pts > 0 && !sim ? `${pts} ${pts === 1 ? 'punto' : 'puntos'}: ${mios.map((c) => `${v.apellido(c.idx)} ${c.status === 'finished' ? `${c.pos}.º` : 'abandonó'}`).join(', ')}` : mios.map((c) => `${v.apellido(c.idx)} ${c.status === 'finished' ? `${c.pos}.º` : 'abandonó'}`).join(', ')) : v.esClasi ? mios.map((c) => `${v.apellido(c.idx)} ${c.pos}.º`).join(', ') : `Terminó la ${SESION[v.clave].toLowerCase()}`;
  return (
    <div className="car-final" role="dialog" aria-label="Terminó la sesión">
      <div className="car-final-caja">
        <small>{v.gp} · {SESION[v.clave]}</small><h1>{titulo}</h1>
        {causas.length > 0 && <Causes items={causas} title="Por qué" />}
        <table><thead><tr><th>Puesto</th><th>Piloto</th>{v.esCarrera ? <><th>Largó</th><th>Paradas</th><th>Mejor vuelta</th></> : <><th>Mejor vuelta</th><th>A la punta</th><th>Vueltas</th></>}</tr></thead>
          <tbody>{(mios.some((c) => c.idx === gana.idx) ? mios : [gana, ...mios]).map((c) => <tr key={c.idx} className={cx(v.esMio.has(c.idx) && 'es-mio')}>
            <td><PosBadge pos={c.pos} mine={v.esMio.has(c.idx)} dnf={c.status !== 'finished'} /></td><td>{v.entries[c.idx]!.name}{c.status !== 'finished' && c.status !== 'dns' && <small> {`fuera por ${causa(c.dnfCause)}`}</small>}</td>
            {v.esCarrera ? <><td className="u-dato">{c.gridPos > 0 ? `${c.gridPos}.º` : 'boxes'}</td><td className="u-dato">{c.stops}</td><td className="u-dato">{cron(c.bestLap)}</td></> : <><td className="u-dato">{cron(c.bestLap)}</td><td className="u-dato">{c.idx === gana.idx || !(c.bestLap > 0) ? '–' : `+${n1(c.bestLap - gana.bestLap, 3)}`}</td><td className="u-dato">{vueltas(c.laps)}</td></>}
          </tr>)}</tbody></table>
        <footer>{sim ? <Button kind="primary" size="l" onClick={() => navigate(g.weekend ? 'finde' : 'escritorio')}>Volver</Button> : <Button kind="primary" size="l" onClick={() => navigate('finde', v.clave === 'RACE' ? 'informe' : undefined)}>{v.clave === 'RACE' ? 'Ver el informe' : 'Seguir con el fin de semana'}</Button>}</footer>
      </div>
    </div>
  );
}
