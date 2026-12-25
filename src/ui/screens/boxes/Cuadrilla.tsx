/** Las dos cuadrillas alrededor del auto: veintiún puestos, quién está en cada uno y dónde se escapan las décimas. */
import { useState } from 'react';
import type { GameState } from '@core/types';
import { num } from '@core/util/format';
import { query } from '@app/api';
import { cx, Flag, Meter, Panel, Segmented, sfx, Tip, useMobile } from '@ui/kit';
import { flagNum } from '../pilotos/gente';
import { lastName } from '../auto/comun';
import { LUGAR, PUESTO } from './datos';

/** auto visto de arriba, trompa a la izquierda */
const DesdeArriba = ({ a, b }: { a: string; b: string }) => (
  <svg viewBox="0 0 900 330" aria-hidden className="box-auto">
    <g fill="#17191b" stroke="#3a3f43" strokeWidth="2">{[[226, 46], [226, 236], [628, 34], [628, 242]].map(([x, y], i) => <rect key={i} x={x} y={y} width={i < 2 ? 82 : 92} height={i < 2 ? 48 : 54} rx="9" />)}</g>
    <g stroke="#5b6166" strokeWidth="4"><path d="M267 94 330 142M267 236 330 188M674 88 640 138M674 242 640 192" /></g>
    <path d="M98 76h42l12 60v58l-12 60H98l-8-60v-58z" fill={b} /><path d="M98 76h42l3 14H96zM96 240h47l-3 14H98z" fill={a} />
    <path d="M118 165c0-15 40-20 110-24l130-10 60-38c30-12 160-10 210 6l70 30 96 14v44l-96 14-70 30c-50 16-180 18-210 6l-60-38-130-10c-70-4-110-9-110-24z" fill={a} />
    <path d="M418 95c40-10 150-8 200 4l-30 28H440zM418 235c40 10 150 8 200-4l-30-28H440z" fill={b} opacity=".85" /><path d="M560 150h230v30H560z" fill={b} />
    <ellipse cx="446" cy="165" rx="50" ry="27" fill="#0b0c0d" /><circle cx="452" cy="165" r="16" fill="#e9ebe7" /><path d="M404 165c0-34 30-40 54-40M404 165c0 34 30 40 54 40" fill="none" stroke="#2b3033" strokeWidth="7" />
    <path d="M800 84h44v162h-44z" fill={b} /><path d="M800 84h44v16h-44zM800 230h44v16h-44z" fill={a} />
  </svg>
);
export function Cuadrilla({ s }: { s: GameState }) {
  const t = s.teams[s.playerTeam]!, all = query('pitCrews', (a) => a.pitCrews(s, t.id), []), [car, setCar] = useState<0 | 1>(0), mobile = useMobile(), l = all[car]?.people ?? [], peor = [...l].sort((a, b) => b.errors - a.errors)[0], [who, setWho] = useState<string | null>(null), p = l.find((x) => x.role === who) ?? peor, nuevos = flagNum(s, `people:pitNew:${t.id}`);
  if (!p || !peor) return null; const orden = [...l].sort((a, b) => b.errors - a.errors), pick = (r: string): void => { sfx('tap'); setWho(r); };
  return (
    <Panel title="Las dos cuadrillas" note={nuevos ? `${nuevos} puestos cambiaron de manos en la pretemporada.` : 'Veintiún personas por auto. Son los mismos mecánicos que lo arman.'} actions={<Segmented label="Cuadrilla" value={String(car)} onChange={(v) => { setCar(Number(v) as 0 | 1); setWho(null); }} options={([0, 1] as const).map((c) => ({ value: String(c), label: lastName(s, t.drivers[c]) }))} />}>
      <div className="box-cuad">
        {mobile ? <ul className="box-lista">{orden.slice(0, 8).map((x) => <li key={x.role}><button type="button" aria-pressed={x === p} className={cx(x === p && 'es-elegida')} onClick={() => pick(x.role)}><span><b>{x.name}</b><small>{PUESTO[x.role]}</small></span><em className="u-dato">{num(x.errors, 1)}</em></button></li>)}</ul>
          : <div className="box-planta"><DesdeArriba a={t.colors.primary} b={t.colors.secondary} />{l.map((x) => <Tip key={x.role} text={`${PUESTO[x.role]}: ${x.name}`}><button type="button" aria-label={`${PUESTO[x.role]}: ${x.name}`} aria-pressed={x === p} className={cx(x === p && 'es-elegida', x === peor && 'es-peor', x.errors >= 1 && 'es-carga')} style={{ left: `${LUGAR[x.role]![0]}%`, top: `${LUGAR[x.role]![1]}%` }} onClick={() => pick(x.role)}>{x.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</button></Tip>)}</div>}
        <div className="box-quien">
          <div><small>{p === peor ? 'Donde más se escapa la parada' : 'Elegido'}</small><h3>{p.name} <Flag c={p.nat} w={20} /></h3><p>{PUESTO[p.role]}, {p.since >= s.year ? 'entró este año' : `en el puesto desde ${p.since}`}.</p></div>
          <Meter value={p.skill} tone="neutral" label="Oficio" right={num(p.skill)} /><Meter value={p.fatigue} tone="neutral" warnAt={58} badAt={76} label="Cansancio" right={num(p.fatigue)} />
          <p>{num(p.errors, 1)} errores cada cien paradas{p === peor ? ': es el puesto que más falla de esta cuadrilla' : `; el que más falla tiene ${num(peor.errors, 1)}`}.</p>
        </div>
      </div>
    </Panel>
  );
}
