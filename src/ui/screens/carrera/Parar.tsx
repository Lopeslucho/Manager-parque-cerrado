/** «A boxes»: con qué goma, cuándo, y dónde vuelve. Lo que se ve es la cuenta del muro, con su margen. */
import { useEffect, useMemo, useState } from 'react';
import type { StrategyPlan, TyreSetState } from '@core/types';
import { Button, cx, Modal, Segmented, Stepper, Switch, toast, TyreBadge, tyreName } from '@ui/kit';
import { usePulso, useVivo, type Vivo } from './sesion';
import { chance, gomas, n1, NOTA, rango, riesgo, vueltas } from './textos';
import { fantasmaDe } from './Mapa';

const ORDEN = { S: 0, M: 1, H: 2, I: 3, W: 4 } as const;
/** un renglón por tipo y estado: seis blandos iguales no son seis decisiones */
function agrupar(l: TyreSetState[]): { x: TyreSetState; n: number }[] {
  const m = new Map<string, { x: TyreSetState; n: number }>();
  for (const x of [...l].sort((a, b) => ORDEN[a.kind] - ORDEN[b.kind] || a.wear - b.wear || a.ageLaps - b.ageLaps)) { const k = `${x.kind}${Math.round(x.ageLaps)}`, y = m.get(k); if (y) y.n++; else m.set(k, { x, n: 1 }); }
  return [...m.values()];
}
export const mejorJuego = (v: Vivo, i: number): string | null => {
  const l = v.juegos(i), p = v.proxima(i), mojada = v.cuadro.wetness; if (p && l.some((x) => x.id === p.set) && (mojada < 0.2) === (p.kind !== 'I' && p.kind !== 'W')) return p.set;
  const quiere = mojada > 0.65 ? 'W' : mojada > 0.2 ? 'I' : null, sirve = l.filter((x) => (quiere ? x.kind === quiere : x.kind !== 'I' && x.kind !== 'W')).sort((a, b) => a.wear - b.wear), falta = v.cfg.laps ? v.cfg.laps - v.auto(i).lap : 20;
  return (quiere ? sirve[0] : sirve.find((x) => x.kind === (falta > 26 ? 'H' : falta > 14 ? 'M' : 'S')) ?? sirve[0])?.id ?? l[0]?.id ?? null;
};
export function Parar({ i, cerrar }: { i: number; cerrar: () => void }) {
  const v = useVivo(), f = usePulso(300), c = f.cars[i]!, q = v.apellido(i), grupos = useMemo(() => agrupar(v.juegos(i)), [v, i]), [juego, setJuego] = useState(() => mejorJuego(v, i)), [cuando, setCuando] = useState<'ya' | 'luego'>('ya'), [vuelta, setVuelta] = useState(c.lap + 3), [ala, setAla] = useState(0), roto = c.damage.frontWing > 0.05, [cambiar, setCambiar] = useState(roto);
  const [cuenta, setCuenta] = useState<{ k: string; r: ReturnType<Vivo['sim']['whatIf']> } | null>(null), x = grupos.find((g) => g.x.id === juego)?.x, m = fantasmaDe(v, i), k = `${juego}${cuando}${vuelta}`;
  useEffect(() => { v.loop.hold(true); return () => v.loop.hold(false); }, [v]);
  // la cuenta del muro tarda un tercio de segundo: se pide sola cuando dejás de tocar
  useEffect(() => { if (!juego) return; const t = setTimeout(() => { try { setCuenta({ k, r: v.sim.whatIf(i, cuando === 'ya' ? { type: 'pitNow', set: juego } : { type: 'pitOnLap', lap: vuelta, set: juego }) }); } catch (e) { console.error('cuenta:', e); } }, 350); return () => clearTimeout(t); }, [v, i, juego, cuando, vuelta, k]);
  const listo = (): void => {
    if (!x) return;
    if (cuando === 'ya') { if (v.mandar({ type: 'pit', car: i, set: x.id, ...(ala ? { wingAdjust: ala } : {}), ...(roto && cambiar ? { repairWing: true } : {}) }, `${q} entra a boxes por ${gomas(x.kind)}`)) cerrar(); return; }
    const p = v.plan(i), st = c.stops; if (!p) { toast('Ese auto no tiene plan todavía.', { tone: 'warn' }); return; }
    const antes = p.stints.slice(0, st + 1), resto = p.stints.slice(st + 2).filter((y) => y.endLap > vuelta && y.set !== x.id), sigue = p.stints[st + 1], fin = resto.length ? Math.max(vuelta + 1, sigue?.endLap ?? f.totalLaps) : f.totalLaps;
    const plan: StrategyPlan = { ...p, id: `mio${v.sim.time | 0}`, label: 'Plan tuyo', stints: [...antes.map((y, a) => (a === st ? { ...y, endLap: vuelta } : y)), { set: x.id, kind: x.kind, ...(x.compound ? { compound: x.compound } : {}), endLap: fin, pace: sigue?.pace ?? 3 }, ...resto] };
    if (v.mandar({ type: 'plan', car: i, plan }, `${q} para en la vuelta ${vuelta} por ${gomas(x.kind)}`)) cerrar();
  };
  return (
    <Modal open onClose={cerrar} title={`${q} a boxes`} size="m" footer={<><Button onClick={cerrar}>Seguir en pista</Button><Button kind="primary" disabled={!x} onClick={listo}>{cuando === 'ya' ? 'A boxes en esta vuelta' : `Parar en la vuelta ${vuelta}`}</Button></>}>
      <div className="car-parar">
        <div className="car-juegos" role="radiogroup" aria-label="Juego de neumáticos">
          {grupos.map(({ x: g, n }) => (
            <button key={g.id} type="button" role="radio" aria-checked={g.id === juego} className={cx(g.id === juego && 'es-si')} onClick={() => setJuego(g.id)}>
              <TyreBadge kind={g.kind} size={30} wear={g.wear} /><b>{tyreName(g.kind)}{g.compound ? ` ${g.compound}` : ''}</b><span>{g.ageLaps < 0.5 ? 'nuevo' : `con ${vueltas(Math.round(g.ageLaps))}`}{n > 1 ? ` · quedan ${n}` : ''}</span>
            </button>))}
          {!grupos.length && <p>No te quedan juegos.</p>}
        </div>
        <div className="car-parar-cuando"><Segmented label="Cuándo" value={cuando} onChange={setCuando} options={[{ value: 'ya', label: 'En esta vuelta' }, { value: 'luego', label: 'Más adelante' }]} />{cuando === 'luego' && <Stepper label="Vuelta de la parada" value={vuelta} min={c.lap + 1} max={Math.max(c.lap + 1, f.totalLaps - 1)} onChange={setVuelta} format={(y) => `Vuelta ${y}`} />}</div>
        <div className="car-parar-extra"><Stepper label="Alerón delantero en la parada" value={ala} min={-6} max={6} onChange={setAla} format={(y) => (y === 0 ? 'Alerón igual' : `${y > 0 ? 'Más' : 'Menos'} trompa: ${y > 0 ? '+' : '−'}${Math.abs(y)}`)} />{roto && <Switch label="Cambiar el alerón roto" hint="Agrega entre 7 y 10 segundos." checked={cambiar} onChange={setCambiar} />}</div>
        <dl className="car-cuenta">
          {cuando === 'ya' && <div><dt>Si entra ahora vuelve</dt><dd>{m ? <><b>{m.pos}.º</b> {[m.ahead !== null ? `${n1(m.gapA)} s detrás de ${v.apellido(m.ahead)}` : '', m.behind !== null ? `${n1(m.gapB)} s delante de ${v.apellido(m.behind)}` : ''].filter(Boolean).join(' y ')}</> : 'sin cálculo todavía'}</dd></div>}
          <div><dt>Termina, según el muro</dt><dd>{cuenta?.k === k ? <><b>{rango(cuenta.r.pos)}</b>{cuenta.r.pos[0] === cuenta.r.pos[1] ? '' : `, lo más probable ${cuenta.r.likely}.º`} · {riesgo(cuenta.r.risk)}{cuenta.r.noteKey && NOTA[cuenta.r.noteKey] ? `. ${NOTA[cuenta.r.noteKey]}` : ''}</> : 'haciendo la cuenta…'}</dd></div>
        </dl>
      </div>
    </Modal>
  );
}
export { chance };
