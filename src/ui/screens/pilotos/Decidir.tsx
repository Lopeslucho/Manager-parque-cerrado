/** Lo que se decide sobre un piloto y no es gratis: estatus, bajarlo del auto, rescindir. Cada una dice quién gana y quién pierde antes de hacerla. */
import { useState } from 'react';
import type { Driver, GameState } from '@core/types';
import { dinero } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, ChoiceList, DriverCell, Modal, Notice, Seal, Table, type Column } from '@ui/kit';
import { edad, nombre, plural, promesaCon } from './gente';

const ego = (d: Driver): boolean => d.traits.includes('egoist') || d.wants.roleFirst;
/** cómo cae pasar a segundo, según lo que ya se sabe de su carácter */
const caeSegundo = (d: Driver): string => (ego(d) ? `${d.last} lo va a tomar muy mal: necesita ser el número uno` : d.traits.includes('teamPlayer') ? `${d.last} lo va a aceptar, aunque le duela` : `A ${d.last} le va a pegar en el ánimo y en la relación con su compañero`);
const palabra = (s: GameState, d: Driver): string => (promesaCon(s, d.id).some((c) => c.metric === 'people:firstDriver') ? `. Le habías prometido el número uno` : '');

export function Estatus({ s, open, onClose }: { s: GameState; open: boolean; onClose: () => void }) {
  const [a, b] = s.teams[s.playerTeam]!.drivers.map((x) => (x ? s.drivers[x] : undefined)); if (!a || !b) return null;
  const cur = [a, b].find((d) => d.contract?.role === 'first')?.id ?? null, uno = (x: Driver, y: Driver) => ({ id: x.id, label: `${x.last} es el primer piloto`, hint: 'Tiene prioridad de estrategia y de piezas, y el muro puede pedirle el puesto al otro.', gains: `${x.last}, en ánimo y confianza en el proyecto`, loses: `${caeSegundo(y)}${palabra(s, y)}` });
  const opts = [uno(a, b), { id: 'igual', label: 'Corren en igualdad', hint: 'Manda el que va mejor ese día. Sin órdenes de equipo por estatus.', gains: cur ? `${(cur === a.id ? b : a).last} vuelve a pelear de igual a igual` : 'Los dos saben a qué atenerse', loses: cur ? `${(cur === a.id ? a : b).last} pierde el lugar de número uno${palabra(s, cur === a.id ? a : b)}` : 'Los puntos se reparten: pesa si uno pelea el campeonato' }, uno(b, a)].filter((o) => (o.id === 'igual' ? cur !== null || s.teams[s.playerTeam]!.teamOrders === 'firstDriver' : o.id !== cur));
  return <Modal open={open} onClose={onClose} title="Quién es el número uno" size="m">
    <div className="pil-modal"><p>{cur ? `Hoy el primer piloto es ${s.drivers[cur]!.last}.` : 'Hoy los dos corren en igualdad.'} Cambiarlo se nota el mismo día y no se olvida rápido.</p>
      <ChoiceList choices={opts} action="Comunicarlo" extra="Se lo decís a los dos juntos." onChoose={(id) => { const r = run((x, g) => x.setDriverStatus(g, id === 'igual' ? null : id), { ok: id === 'igual' ? 'Corren en igualdad' : `${s.drivers[id]!.last} es el primer piloto` }); if (r.ok) onClose(); }} /></div>
  </Modal>;
}
interface Rel { d: Driver; ok: boolean; why: string }
export function Banco({ s, d, open, onClose }: { s: GameState; d: Driver; open: boolean; onClose: () => void }) {
  const [pick, setPick] = useState<string | null>(null), t = s.teams[s.playerTeam]!;
  const list: Rel[] = [...new Set([t.reserve, ...t.academy])].flatMap((x) => (x && s.drivers[x] && s.drivers[x]!.contract?.team === t.id && !t.drivers.includes(x) ? [s.drivers[x]!] : [])).map((x) => { const l = query('superLicenceOk', (a) => a.superLicenceOk(x, s.year, s.date), { ok: false, reason: 'Sin datos de superlicencia.' } as { ok: boolean; reason?: string }); return { d: x, ok: l.ok && !x.injury, why: x.injury ? 'Lesionado' : l.ok ? 'Puede correr ya' : (l.reason ?? 'Sin superlicencia') }; }).sort((a, b) => Number(b.ok) - Number(a.ok));
  const cols: Column<Rel>[] = [{ key: 'n', head: 'Piloto', slot: 'title', cell: (r) => <DriverCell id={r.d.id} sinLink /> }, { key: 'e', head: 'Edad', align: 'r', cell: (r) => edad(s, r.d) }, { key: 'p', head: 'Grandes premios', align: 'r', cell: (r) => r.d.career.starts }, { key: 'w', head: 'Condición', slot: 'value', cell: (r) => <span className={r.ok ? undefined : 'u-3'}>{r.why}</span> }];
  const x = pick ? s.drivers[pick] : undefined;
  return <Modal open={open} onClose={onClose} title={`Bajar a ${d.last} del auto`} size="m" footer={<><Button onClick={onClose}>Mantener en el auto</Button><Button kind="danger" disabled={!x} why="Elegí quién se sube" onClick={() => { const r = run((a, g) => a.swapDrivers(g, d.id, x!.id), { ok: `${x!.last} se sube al auto de ${d.last}` }); if (r.ok) onClose(); }}>{x ? `Subir a ${x.last}` : 'Elegí quién se sube'}</Button></>}>
    <div className="pil-modal"><p>{d.last} pasa a ser reserva y cobra lo mismo. Es de lo peor que le puede pasar: el ánimo y la relación con vos se van al piso, y el directorio va a preguntar.{promesaCon(s, d.id).length ? ` Además hay ${plural(promesaCon(s, d.id).length, 'promesa', 'promesas')} de por medio.` : ''}</p>
      {list.length ? <Table label="Quién puede subirse" rows={list} cols={cols} rowKey={(r) => r.d.id} selected={pick} muted={(r) => !r.ok} onRow={(r) => r.ok && setPick(r.d.id)} /> : <Notice action={<Button size="s" onClick={() => navigate('mercado', 'pilotos')}>Buscar uno</Button>}>No tenés a nadie bajo contrato para subir.</Notice>}</div>
  </Modal>;
}
export function Rescision({ s, d, open, onClose }: { s: GameState; d: Driver; open: boolean; onClose: () => void }) {
  const cost = query('releaseCost', (a) => a.releaseCost(s, d), 0), cash = s.teams[s.playerTeam]!.finance.cashM, tit = s.teams[s.playerTeam]!.drivers.includes(d.id), fds = !!s.weekend && s.weekend.stage !== 'done' && tit;
  return <Modal open={open} onClose={onClose} title={`Rescindirle a ${d.last}`} size="s">
    <div className="pil-modal"><p>Le pagás {dinero(cost)} y queda libre hoy mismo: puede firmar con un rival y llevarse lo que sabe del auto.</p>
      <dl className="pil-cuenta"><div><dt>Indemnización</dt><dd>{dinero(cost)}</dd></div><div><dt>Caja después</dt><dd className={cash - cost < 0 ? 'u-mal' : undefined}>{dinero(cash - cost)}</dd></div><div><dt>Tope de gastos</dt><dd>No cuenta</dd></div>{tit && <div><dt>Su auto</dt><dd>{s.teams[s.playerTeam]!.reserve ? `Queda para ${s.drivers[s.teams[s.playerTeam]!.reserve!]?.last ?? 'la reserva'} o el que fiches` : 'Queda sin piloto'}</dd></div>}</dl>
      <Seal id={`fuera-${d.id}`} label="Rescindir el contrato" note={`${nombre(d)} se va hoy.`} disabled={fds} why="No se puede en pleno fin de semana de carrera." onSeal={() => { const r = run((a, g) => a.releaseDriver(g, d.id), { ok: `${d.last} ya no es piloto del equipo` }); if (r.ok) { onClose(); navigate('pilotos'); } return r.ok; }} /></div>
  </Modal>;
}
