/** Clima: qué hay en la pista por sector, qué viene según el pronóstico público y en qué vuelta te agarra. */
import { cx } from '@ui/kit';
import { usePulso, useVivo, type Vivo } from './sesion';
import { chance, n1, vueltas } from './textos';

/** agua en la línea a partir de la que conviene cada goma (aprox. del muro) */
export const CRUCE = { I: 0.1, W: 0.48 };
export const agua = (w: number): string => (w < 0.03 ? 'seco' : w < CRUCE.I ? 'húmedo, para lisas' : w < CRUCE.W ? 'para intermedios' : 'para goma de lluvia');
/** Lo que llega con el viento: los anillos son minutos, no kilómetros. Sale del pronóstico, con su duda. */
function Radar({ v }: { v: Vivo }) {
  const f = v.cuadro, p = v.sim.forecast(), ahora = f.t, R = 118, MAX = 60, de = (f.weather.windDir * Math.PI) / 180, P = (min: number, a: number): string => { const r = (Math.min(MAX, min) / MAX) * R; return `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`; };
  const pasos = p.points.map((x) => ({ m: (x.t - ahora) / 60, prob: x.rainProb, mm: x.rain })).filter((x) => x.m > -5 && x.m < MAX && x.prob > 0.06);
  if (!pasos.length) return null;
  return (
    <section><svg viewBox="-130 -130 260 260" className="car-radar" role="img" aria-label={pasos.length ? 'Radar con lluvia en camino' : 'Radar sin lluvia en la próxima hora'}>
      {[20, 40, 60].map((m) => <g key={m}><circle r={(m / MAX) * R} fill="none" stroke="var(--linea)" /><text x={4} y={(m / MAX) * R - 5} fontSize={11} fill="var(--txt-3)">{m} min</text></g>)}
      <line x1={-R} x2={R} stroke="var(--linea-2)" /><line y1={-R} y2={R} stroke="var(--linea-2)" />
      {pasos.map((x, k) => { const a = Math.max(0, x.m), b = Math.min(MAX, x.m + 5), ab = 0.32 + 0.18 * (a / MAX); return <path key={k} d={`M${P(a, de - ab)}A${(a / MAX) * R} ${(a / MAX) * R} 0 0 1 ${P(a, de + ab)}L${P(b, de + ab)}A${(b / MAX) * R} ${(b / MAX) * R} 0 0 0 ${P(b, de - ab)}Z`} fill={x.mm > 4 ? '#1f5fd0' : x.mm > 1.2 ? '#3f8cff' : '#7fb4ff'} opacity={Math.min(0.95, 0.12 + x.prob * 0.85)} />; })}
      <circle r={5} fill="var(--equipo-texto)" stroke="var(--asf-0)" strokeWidth={2} />
      <g transform={`rotate(${(de * 180) / Math.PI}) translate(0 ${-R - 5})`}><path d="M0 9 5 0H-5z" fill="var(--txt-2)" /></g>
    </svg><p className="car-nota">Lo que trae el viento, en minutos. Más fuerte es más probable.</p></section>
  );
}
export function Clima() {
  const v = useVivo(), f = usePulso(1000), p = v.sim.forecast(), T = v.reg.ritmo(v.orden[0] ?? 0) ?? v.cfg.circuit.lapRecord?.time ?? 90, sec = f.sectorWet ?? [f.wetness, f.wetness, f.wetness], prox = p.points.filter((x) => x.t >= f.t - 200 && x.t < f.t + 5400);
  const falta = v.esCarrera ? Math.max(0, f.totalLaps - f.lap) * T : f.timeLeft, dentro = prox.filter((x) => x.t <= f.t + falta + 200), peor = dentro.reduce<(typeof prox)[number] | null>((m, x) => (!m || x.rainProb > m.rainProb ? x : m), null), llueve = f.weather.rain > 0.05, 
    // cuándo empieza, no cuándo es más probable: el primer tramo que ya se parece al peor
    empieza = peor ? dentro.find((x) => x.t >= f.t - 60 && x.rainProb >= peor.rainProb * 0.7) ?? peor : null, enV = empieza ? Math.max(0, Math.round((empieza.t - f.t) / T)) : 0, enMin = empieza ? Math.max(0, Math.round((empieza.t - f.t) / 60)) : 0;
  const titular = llueve ? (dentro.some((x) => x.rainProb < 0.35) ? `Llueve. Puede parar en unos ${Math.round((dentro.find((x) => x.rainProb < 0.35)!.t - f.t) / 60)} minutos.` : 'Llueve y no se ve que pare.') : !peor || peor.rainProb < 0.12 ? (v.esCarrera ? 'Seco hasta la bandera, según el pronóstico.' : 'No se ve lluvia en la sesión.') : `Lluvia: ${chance(peor.rainProb)}, ${v.esCarrera ? enV < 2 ? 'ya mismo' : `desde dentro de unas ${vueltas(enV)}` : enMin < 3 ? 'ya mismo' : `en unos ${enMin} minutos`}.`;
  const max = Math.max(3, ...prox.map((x) => x.rainHi));
  return (
    <div className="car-est u-scroll">
      <section><h4 className="car-titular">{titular}</h4>
        <ul className="car-agua">{sec.map((w, k) => <li key={k} data-n={w < 0.03 ? 0 : w < CRUCE.I ? 1 : w < CRUCE.W ? 2 : 3}><small>Sector {k + 1}</small><b>{agua(w)}</b><i><i style={{ scale: `${Math.min(1, w)} 1` }} /><u style={{ left: `${CRUCE.I * 100}%` }} /><u style={{ left: `${CRUCE.W * 100}%` }} /></i></li>)}</ul></section>
      <Radar v={v} />
      {prox.some((x) => x.rainProb > 0.05) && <section><h4>Lo que viene</h4><div className="car-pron" role="img" aria-label="Chance de lluvia cada cinco minutos">{prox.filter((_, k) => k < 18).map((x) => <div key={x.t} className={cx(x.t > f.t + falta && 'es-despues')} title={`${Math.round(x.rainProb * 100)} % · ${n1(x.rainLo)} a ${n1(x.rainHi)} mm/h`}><i style={{ height: `${Math.max(2, x.rainProb * 100)}%`, opacity: 0.45 + 0.55 * Math.min(1, x.rain / max) }} /></div>)}</div>
        <div className="car-tira-pie"><span>Ahora</span><span>{v.esCarrera ? `en ${vueltas(Math.round(2700 / T))}` : '45 min'}</span><span>{v.esCarrera ? `en ${vueltas(Math.round(5400 / T))}` : '90 min'}</span></div></section>}
      <section><table className="car-tabla"><tbody><tr><td>Pista</td><td className="u-dato">{n1(f.weather.track, 0)}°</td><td>Aire</td><td className="u-dato">{n1(f.weather.air, 0)}°</td></tr><tr><td>Viento</td><td className="u-dato">{n1(f.weather.wind, 0)} km/h</td><td>Humedad</td><td className="u-dato">{n1(f.weather.humidity, 0)} %</td></tr><tr><td>Goma en la pista</td><td className="u-dato">{Math.round(f.rubber * 100)} %</td><td>Lluvia</td><td className="u-dato">{n1(f.weather.rain)} mm/h</td></tr></tbody></table></section>
    </div>
  );
}
