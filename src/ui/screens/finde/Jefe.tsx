/** Los cuatro huecos del jefe entre el jueves y el domingo. */
import { useState } from 'react';
import type { GameState } from '@core/types';
import { query } from '@app/api';
import { run } from '@app/store';
import { Button, cx, Icono, Select, type IconName } from '@ui/kit';
import { ACTIVIDAD } from './datos';

const ICONO: Record<string, IconName> = { trackWalk: 'ojo', fridayTalk: 'microfono', f2Garage: 'casco', rivalBoss: 'lista', partnersNight: 'luna', driverTime: 'radio', wallHour: 'muro' };
export function Jefe({ s }: { s: GameState }) {
  const w = s.weekend!, hechos = w.slots ?? [], libres = Math.max(0, 4 - hechos.length), ops = query('weekendSlots', (a) => a.weekendSlots(s), []), [quien, setQuien] = useState<Record<string, string>>({});
  return (
    <div className="fin-jefe">
      <div className="fin-huecos" aria-label={`Usaste ${hechos.length} de 4 huecos`}>{[0, 1, 2, 3].map((k) => { const h = hechos[k]; return <div key={k} className={cx(h && 'es-usado')}><small>{['Primer rato', 'Segundo', 'Tercero', 'El último, ya de noche'][k]}</small>{h ? <><b>{ACTIVIDAD[h.activity]?.nombre ?? 'Hecho'}</b><p>{h.outcomeKey}</p></> : <b className="u-3">{k === hechos.length ? 'Tu próximo hueco' : 'Libre'}</b>}</div>; })}</div>
      {ops.length > 0 ? <section><h2>{libres === 1 ? 'Te queda un rato. ¿En qué lo usás?' : `Te quedan ${libres} ratos. ¿En qué los usás?`}</h2><ul className="fin-acts">{ops.map((o) => <li key={o.activity}><Icono n={ICONO[o.activity] ?? 'reloj'} size={22} /><div><b>{ACTIVIDAD[o.activity]?.nombre ?? o.activity}</b><p>{o.hint}</p></div>
        <div className="fin-acts-b">{o.targets && <Select label="Con quién" placeholder="¿Con quién?" value={quien[o.activity] ?? null} options={o.targets.map((t) => ({ value: t.id, label: t.label }))} onChange={(v) => setQuien({ ...quien, [o.activity]: v })} />}<Button disabled={!!o.targets && !quien[o.activity]} why="Elegí con quién." onClick={() => run((a, g) => a.useWeekendSlot(g, o.activity, quien[o.activity]))}>Hacerlo</Button></div></li>)}</ul></section>
        : <p className="car-nota">{w.done.includes('RACE') ? 'La carrera ya pasó: no quedan huecos.' : 'Usaste los cuatro huecos del fin de semana.'}</p>}
    </div>
  );
}
