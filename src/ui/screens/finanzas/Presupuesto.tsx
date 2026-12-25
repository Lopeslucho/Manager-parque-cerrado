/** Presupuesto: mover una partida y ver enseguida qué le pasa a diciembre, al tope y a la gente. */
import { useMemo, useState } from 'react';
import type { GameState, LedgerCat } from '@core/types';
import type { PlanCat } from '@core/mgmt/business/flows';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { dinero, num } from '@core/util/format';
import { Button, cx, Panel, Slider } from '@ui/kit';
import { flagS, mio, plural } from '../clasificacion/comun';
import { con, flujo, gastado, ocioso, pide, plan, RUBRO, tope } from './cuentas';

const M = (v: number): string => dinero(v);
interface Partida { c: PlanCat; n: string; min: number; max: number; que: string; efecto: (s: GameState, r: number) => [string, 'bien' | 'mal' | 'nada'] }
const P: Partida[] = [
  { c: 'development', n: 'Desarrollo del auto', min: 0, max: 2, que: 'Horas de túnel, cálculo y diseño de piezas nuevas.', efecto: (s) => { const o = ocioso(s); return o > 4 ? [`Hoy no la estás usando: a este ritmo quedan ${M(o)} sin gastar.`, 'nada'] : ['Es lo que hace más rápido al auto durante el año.', 'nada']; } },
  { c: 'manufacture', n: 'Fabricar piezas', min: 0, max: 2, que: 'Juegos de cada pieza y repuestos.', efecto: () => ['Con poco, las mejoras llegan a un solo auto y falta repuesto después de un golpe.', 'nada'] },
  { c: 'salStaff', n: 'Personal de apoyo', min: 0.6, max: 1.3, que: 'Taller, control, administración: todo el que no diseña.', efecto: (s, r) => (r < 0.94 ? [`Cada mes se van ${plural(Math.max(1, Math.round(mio(s).engineers * (1 - r) * 0.025)), 'ingeniero', 'ingenieros')}, cae el ánimo de la fábrica y la cuadrilla llega más cansada.`, 'mal'] : ['La fábrica trabaja normal.', 'bien']) },
  { c: 'facilities', n: 'Mantener la sede', min: 0.2, max: 1.3, que: 'Túnel, simulador, máquinas y edificio.', efecto: (_s, r) => (r < 0.72 ? ['Las instalaciones se gastan más rápido de lo que se arreglan. Si se vienen abajo, bajan de nivel.', 'mal'] : r < 0.98 ? ['Alcanza para sostener, no para recuperar lo que ya está gastado.', 'nada'] : ['Las instalaciones se mantienen o mejoran de a poco.', 'bien']) },
  { c: 'logistics', n: 'Llevar todo a la pista', min: 0.6, max: 1.3, que: 'Aviones, camiones, hoteles y motorhome.', efecto: (_s, r) => (r < 0.94 ? ['Viajan apretados y duermen mal: la cuadrilla llega cansada y las paradas lo muestran.', 'mal'] : ['La gente viaja bien.', 'bien']) },
  { c: 'hospitality', n: 'Hospitalidad', min: 0, max: 1.6, que: 'Cómo atendés a los patrocinadores en cada carrera.', efecto: (_s, r) => (r < 0.9 ? ['Los patrocinadores lo notan todos los meses y se van enfriando.', 'mal'] : r > 1.1 ? ['Los patrocinadores se van contentos de cada fecha.', 'bien'] : ['Ni suma ni resta con los patrocinadores.', 'nada']) },
  { c: 'marketing', n: 'Marketing', min: 0, max: 1.6, que: 'Contenido, exhibiciones, búsqueda de marcas.', efecto: (_s, r) => (r < 0.9 ? ['Llegan menos ofertas, pagan menos y se enfría la hinchada.', 'mal'] : r > 1.1 ? ['Llegan más ofertas, pagan mejor y crece la hinchada.', 'bien'] : ['Las ofertas llegan al ritmo normal.', 'nada']) },
];
const step = (v: number): number => (v > 30 ? 0.5 : 0.1);
export function Presupuesto({ s }: { s: GameState }) {
  const [d, setD] = useState<Partial<Record<PlanCat, number>>>({}), t = mio(s), base = useMemo(() => ({ f: flujo(s), t: tope(s) }), [s, s.date, t.finance.budgetPlan, t.finance.ledger.length]), x = useMemo(() => { const g = con(s, d); return { f: flujo(g), t: tope(g) }; }, [s, s.date, d, t.finance.budgetPlan, t.finance.ledger.length]);
  const moved = Object.entries(d).filter(([c, v]) => Math.abs(v - plan(s, c as PlanCat)) > 0.04), a = base.f.dic?.cashM ?? 0, b = x.f.dic?.cashM ?? 0, was = s.biz?.month && flagS(s, 'ui'), out: string[] = []; void was;
  const apply = (): void => { if (run((k, g) => k.setBudget(g, Object.fromEntries(moved)), { ok: 'Presupuesto cambiado' }).ok) setD({}); };
  for (const c of ['salDrivers', 'pu', 'academy', 'scouting', 'politics'] as LedgerCat[]) if (gastado(s, c) > 0.05) out.push(`${RUBRO[c]} ${M(gastado(s, c))}`);
  return (
    <div className="fin-ppto">
      <Panel strong title={`Lo que decidís vos para ${s.year}`} note="Montos por año. La marca es lo que cada área pide para trabajar normal; lo lleno, lo que ya gastó.">
        <ul className="fin-partidas">{P.map((p) => {
          const now = plan(s, p.c), v = d[p.c] ?? now, need = pide(s, p.c), ref = need ?? Math.max(now, 20), max = Math.max(ref * p.max, now, 1), min = need ? Math.ceil(need * p.min * 10) / 10 : 0, r = need ? v / need : 1, [txt, k] = p.efecto(s, r), sp = gastado(s, p.c), ch = v - now;
          return <li key={p.c} className={cx(Math.abs(ch) > 0.04 && 'es-movida')}><div className="fin-p-n"><b>{p.n}</b><small>{p.que}</small></div>
            <div className="fin-p-m"><Slider bare label={p.n} min={min} max={Math.round(max * 10) / 10} step={step(max)} value={Math.round(v * 10) / 10} onChange={(n) => setD((o) => ({ ...o, [p.c]: n }))} format={M} marks={need ? [{ at: need }] : undefined} />
              <p className={cx(k === 'mal' && 'u-mal', k !== 'mal' && 'u-2')}>{txt}</p></div>
            <div className="fin-p-v"><b className="u-dato">{M(v)}</b><small className="u-dato">{Math.abs(ch) > 0.04 ? `${ch > 0 ? '+' : '−'}${M(Math.abs(ch))}` : `gastó ${M(sp)}`}</small></div></li>;
        })}</ul>
        {out.length > 0 && <p className="u-3 u-chico">Aparte van los contratos y lo chico, en lo que va del año: {out.join(', ')}.</p>}
      </Panel>
      <aside className="fin-antes">
        <h2>{moved.length ? 'Si lo dejás así' : 'Cómo queda hoy'}</h2>
        <dl>
          <div><dt>Caja a fin de año</dt><dd><b>{M(b)}</b>{moved.length > 0 && <small className={cx('u-dato', b < a - 0.05 ? 'u-mal' : b > a + 0.05 && 'u-bien')}>{Math.abs(b - a) < 0.05 ? 'igual' : `${b > a ? '+' : '−'}${M(Math.abs(b - a))}`}</small>}</dd></div>
          <div><dt>{x.t.free < 0 ? 'Exceso del tope' : 'Tope sin usar'}</dt><dd><b className={cx(x.t.free < 0 && 'u-mal')}>{M(Math.abs(x.t.free))}</b>{moved.length > 0 && Math.abs(x.t.free - base.t.free) > 0.05 && <small className="u-dato">{x.t.free > base.t.free ? 'más' : 'menos'} margen, {M(Math.abs(x.t.free - base.t.free))}</small>}</dd></div>
          <div><dt>Mes más flaco</dt><dd><b>{x.f.low ? M(x.f.low.cashM) : '–'}</b></dd></div>
        </dl>
        <Button kind="primary" block disabled={!moved.length} why="Mové alguna partida primero" onClick={apply}>{moved.length > 1 ? `Cambiar ${num(moved.length)} partidas` : 'Cambiar el presupuesto'}</Button>
        {moved.length > 0 && <Button kind="ghost" block onClick={() => setD({})}>Volver a lo de antes</Button>}
        <p className="u-3 u-chico">Rige desde hoy y lo podés volver a cambiar cuando quieras. Los sueldos de pilotos e ingenieros se mueven con <button type="button" className="enlace" onClick={() => navigate('personal')}>contratos</button>.</p>
      </aside>
    </div>
  );
}
