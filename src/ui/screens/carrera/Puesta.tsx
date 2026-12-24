/** Mandos de puesta a punto. La franja es donde el muro cree que está lo mejor: se achica con vueltas y con lo que cuenta el piloto. */
import type { CarSetup, SetupKey, SetupKnowledge } from '@core/types';
import { cx, Slider, Tip } from '@ui/kit';
import { devolucion, MANDOS } from './textos';
import './carrera.css';

export const CLAVES = Object.keys(MANDOS) as SetupKey[];
export const enZona = (s: CarSetup, k: SetupKnowledge): number => CLAVES.filter((x) => s[x] >= k[x].lo && s[x] <= k[x].hi).length;
export const medioDe = (k: SetupKnowledge): CarSetup => Object.fromEntries(CLAVES.map((x) => [x, Math.round((k[x].lo + k[x].hi) / 2)])) as unknown as CarSetup;
/** 0 = no se sabe nada, 1 = clavado */
export const certeza = (k: SetupKnowledge): number => 1 - CLAVES.reduce((n, x) => n + (k[x].hi - k[x].lo), 0) / CLAVES.length / 100;
export function Mandos({ setup, saber, onCambio, onSoltar, apagado }: { setup: CarSetup; saber: SetupKnowledge; onCambio: (k: SetupKey, v: number) => void; onSoltar?: (k: SetupKey, v: number) => void; apagado?: boolean }) {
  return <ul className="car-mandos">{CLAVES.map((k) => { const m = MANDOS[k], z = saber[k], fuera = setup[k] < z.lo || setup[k] > z.hi; return (
    <li key={k}><div><Tip text={m.que}><b tabIndex={0}>{m.nombre}</b></Tip><output className={cx('u-dato', fuera && 'u-ojo')}>{Math.round(setup[k])}</output></div>
      <Slider bare label={m.nombre} value={Math.round(setup[k])} ghost={[z.lo, z.hi]} disabled={apagado} onChange={(v) => onCambio(k, v)} {...(onSoltar ? { onCommit: (v: number) => onSoltar(k, v) } : {})} /><div className="car-mandos-pie"><small>{m.menos}</small><small>{m.mas}</small></div></li>); })}</ul>;
}
export const Dijo = ({ quien, claves }: { quien: string; claves: string[] }) => (claves.length ? <blockquote className="car-dijo">{claves.map((k) => <p key={k}>{devolucion[k] ?? devolucion['fb.ok']}</p>)}<footer>{quien}</footer></blockquote> : null);
