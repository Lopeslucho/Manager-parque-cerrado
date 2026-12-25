/** La fábrica por dentro: el clima, lo que ese clima mueve en la pista, y las ocho personas de siempre con lo que se acuerdan de vos. */
import type { GameState } from '@core/types';
import { climateMods } from '@core/mgmt/world/climate';
import { memoryText, VOICE_TITLE } from '@core/mgmt/world/voices';
import { fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { cx, Meter, Panel, PersonAvatar } from '@ui/kit';

const pal = (v: number, w: string[]): string => w[Math.min(w.length - 1, Math.floor(v / (100 / w.length)))]!;
const EFECTO: [keyof ReturnType<typeof climateMods>, string][] = [['dev', 'los proyectos'], ['pit', 'las paradas'], ['reliability', 'la confiabilidad'], ['retention', 'retener gente']];
const lazo = (b: number): string => (b >= 75 ? 'Te banca' : b >= 58 ? 'Buena relación' : b >= 42 ? 'Correcta' : b >= 25 ? 'Distante' : 'Piensa irse');
export function Adentro({ s }: { s: GameState }) {
  const c = s.climate, m = climateMods(s, s.playerTeam), ef = EFECTO.map(([k, n]) => ({ n, v: (m[k] - 1) * 100 })).filter((x) => Math.abs(x.v) >= 0.5), up = ef.filter((x) => x.v > 0), dn = ef.filter((x) => x.v < 0), say = (l: typeof ef): string => l.map((x, i) => `${i ? (i === l.length - 1 ? ' y ' : ', ') : ''}${x.n} (${x.v > 0 ? '+' : '−'}${num(Math.abs(x.v), 1)} %)`).join('');
  const voces = s.voices.filter((v) => !v.gone).sort((a, b) => a.bond - b.bond);
  return (
    <Panel title="La fábrica por dentro" note="Cambia de a poco, con los resultados y con cómo tratás a la gente.">
      <div className="per-dentro">
        <div className="per-clima">
          <Meter label="Ánimo de la fábrica" value={c.factoryMorale} right={pal(c.factoryMorale, ['Por el piso', 'Bajo', 'Normal', 'Bueno', 'En las nubes'])} tone={c.factoryMorale < 35 ? 'warn' : 'team'} />
          <Meter label="Unidad" value={c.unity} right={pal(c.unity, ['Cada uno por su lado', 'Con roces', 'Normal', 'Tiran juntos', 'Un equipo de verdad'])} tone={c.unity < 35 ? 'warn' : 'team'} />
          <Meter label="Presión" value={c.pressure} right={pal(c.pressure, ['Ninguna', 'Poca', 'La justa', 'Mucha', 'Paraliza'])} tone={c.pressure > 70 ? 'bad' : c.pressure > 55 ? 'warn' : 'neutral'} />
          <Meter label="Filtraciones a la prensa" value={c.leaks} right={pal(c.leaks, ['Nadie habla', 'Alguna', 'Bastantes', 'Todo se sabe'])} tone={c.leaks > 60 ? 'bad' : c.leaks > 40 ? 'warn' : 'neutral'} />
          <p>{!ef.length ? 'Hoy el clima no ayuda ni molesta.' : <>{up.length > 0 && <>Hoy ayuda a <b>{say(up)}</b>. </>}{dn.length > 0 && <>Le resta a <b>{say(dn)}</b>.</>}</>}</p>
        </div>
        <ul className="per-voces">{voces.map((v) => { const x = v.memory.find((q) => memoryText(q.key)); return <li key={v.id} className={cx(v.bond < 42 && 'es-mal')}><PersonAvatar name={v.name} size={40} headset={false} /><div><b>{v.name}</b><small>{VOICE_TITLE[v.role as keyof typeof VOICE_TITLE]}</small></div><em>{lazo(v.bond)}</em>{x && <p>Tiene presente {memoryText(x.key)}, del {fechaCorta(x.date)}.</p>}</li>; })}</ul>
      </div>
    </Panel>
  );
}
