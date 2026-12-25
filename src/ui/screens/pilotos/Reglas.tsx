/** Las reglas entre compañeros: se escriben en frío, para no discutirlas en caliente por radio. */
import { useState } from 'react';
import type { Driver, GameState, HouseRules } from '@core/types';
import { fechaCorta, fechaLarga } from '@core/util/dates';
import { run } from '@app/store';
import { navigate } from '@app/router';
import { Button, cx, DocPaper, Notice, Panel, Seal, Segmented } from '@ui/kit';
import { ask, lista, plural } from './gente';
import { Cita, Salio } from './Cita';

type Set_ = Pick<HouseRules, 'pitPriority' | 'swapBackAfterBadStop' | 'racing' | 'newParts'>;
type K = keyof Set_;
interface Regla { k: K; q: string; caso: string; opts: { v: string; l: string; t: string }[] }
const REGLAS: Regla[] = [
  { k: 'pitPriority', q: '¿Quién para primero?', caso: 'Parar antes suele valer un par de segundos. Sin regla, el segundo auto le gana el puesto al primero en boxes y nadie lo eligió.', opts: [{ v: 'ahead', l: 'El que va adelante', t: 'Para primero el que va adelante en la pista.' }, { v: 'first', l: 'El primer piloto', t: 'Para primero el primer piloto, vaya donde vaya.' }, { v: 'alternate', l: 'Una y una', t: 'La prioridad cambia de auto en cada carrera.' }] },
  { k: 'swapBackAfterBadStop', q: 'Si una parada mala cambia el orden, ¿se devuelve?', caso: 'Monza 2025: McLaren le pidió a Piastri que le devolviera el segundo puesto a Norris después de una parada lenta. Lo hizo, y se discutió semanas.', opts: [{ v: 'true', l: 'Se devuelve', t: 'Si una parada mala cambia el orden, se devuelve el puesto.' }, { v: 'false', l: 'Queda como salió', t: 'Lo que pasa en boxes, queda.' }] },
  { k: 'racing', q: '¿Cuánto pueden pelear en la pista?', caso: 'Un toque entre compañeros cuesta dos autos. Congelar el orden cuesta un piloto enojado.', opts: [{ v: 'free', l: 'Libre', t: 'Pelean como con cualquier rival.' }, { v: 'noContact', l: 'Sin tocarse', t: 'Pelean, pero el que toca al otro rompió la regla.' }, { v: 'holdAfterStops', l: 'Hasta la última parada', t: 'Después de la última parada se mantienen las posiciones.' }] },
  { k: 'newParts', q: '¿Quién estrena las piezas nuevas?', caso: 'Casi siempre hay una sola unidad lista para la primera carrera. El que espera, la cuenta.', opts: [{ v: 'ahead', l: 'El mejor en puntos', t: 'Estrena el que va mejor en el campeonato.' }, { v: 'first', l: 'El primer piloto', t: 'Estrena siempre el primer piloto.' }, { v: 'alternate', l: 'Una y una', t: 'Una vez cada uno.' }] },
];
const val = (r: Set_, k: K): string => String(r[k]);
export function Reglas({ s }: { s: GameState }) {
  const t = s.teams[s.playerTeam]!, h = t.houseRules, first = t.drivers.map((x) => (x ? s.drivers[x] : undefined)).find((d) => d?.contract?.role === 'first'), [r, setR] = useState<Set_>(() => h ? { pitPriority: h.pitPriority, swapBackAfterBadStop: h.swapBackAfterBadStop, racing: h.racing, newParts: h.newParts } : { pitPriority: 'ahead', swapBackAfterBadStop: true, racing: 'noContact', newParts: 'ahead' });
  const two = t.drivers.map((x) => (x ? s.drivers[x] : undefined)).filter((d): d is Driver => !!d), started = s.season.rounds.some((x) => x.status !== 'future'), changed = h ? REGLAS.filter((x) => val(h, x.k) !== val(r, x.k)) : REGLAS, late = !!h && started, heat = ask<number>('duelHeat', 0, s, t.id), fds = !!s.weekend && s.weekend.stage !== 'done', solo = (['pitPriority', 'newParts'] as const).filter((k) => r[k] === 'first').length;
  const otro = first ? two.find((d) => d.id !== first.id) : undefined, texto = (x: Regla): string => x.opts.find((o) => o.v === val(r, x.k))!.t;
  const efecto = !changed.length ? 'Son las que ya rigen. Tocá una para cambiarla.' : `${late ? `Con el campeonato empezado, cambiar ${changed.length === 1 ? 'una regla' : `${changed.length} reglas`} les cae mal a los dos: es mover el arco.` : h ? 'Antes de la primera carrera se cambian sin costo.' : 'Es la primera vez que las escribís: baja la tensión y a los dos les gusta saber a qué atenerse.'}${solo && otro ? ` ${otro.last} lee que ${solo === 2 ? 'dos reglas son' : 'una regla es'} para ${first!.last}, y lo va a sentir.` : ''}`;
  return (
    <div className="pil-reglas">
      <div className="pil-izq">
        <Panel strong title={h ? 'Las reglas de hoy' : 'Todavía no hay nada escrito'} note={h ? `Firmadas el ${fechaCorta(h.signedOn)}. Romperlas vos cuesta más que no haberlas tenido.` : 'Sin reglas, cada carrera se discute por radio y el que pierde cree que fue contra él.'}>
          <ol className="pil-regla">{REGLAS.map((x) => { const cur = val(r, x.k), was = h ? val(h, x.k) : null; return (
            <li key={x.k} className={cx(was !== null && was !== cur && 'es-cambio')}><h3>{x.q}</h3><p>{x.caso}</p>
              <Segmented label={x.q} value={cur} options={x.opts.map((o) => ({ value: o.v, label: o.l, disabled: o.v === 'first' && !first, why: 'Primero definí quién es el primer piloto' }))} onChange={(v) => setR({ ...r, [x.k]: x.k === 'swapBackAfterBadStop' ? v === 'true' : v } as Set_)} />
              <p className="pil-asi">{texto(x)}{was !== null && was !== cur && <small> Antes: {x.opts.find((o) => o.v === was)?.l.toLowerCase()}.</small>}</p></li>); })}</ol>
        </Panel>
      </div>
      <aside className="pil-der">
        <DocPaper kind="carta" title={`Acuerdo interno ${s.year}`} from="Jefatura de equipo" to={lista(two.map((d) => d.last))} sealed={h && !changed.length ? `reglas-${h.signedOn}` : undefined} date={h && !changed.length ? h.signedOn : undefined}>
          <ol className="pil-acta">{REGLAS.map((x) => <li key={x.k} className={cx(changed.includes(x) && !!h && 'es-cambio')}>{texto(x)}</li>)}</ol>
        </DocPaper>
        <div className="pil-firma"><p>{efecto}</p>{changed.length > 0 && <Seal key={JSON.stringify(r)} id={`reglas-${s.year}-${JSON.stringify(r)}`} label={h ? 'Firmar los cambios' : 'Firmar las reglas'} note="Las leen los dos y el muro." disabled={fds || two.length < 2} why={fds ? 'No se cambian en pleno fin de semana.' : 'Hacen falta los dos titulares.'} onSeal={() => run((a, g) => a.setHouseRules(g, r), { ok: 'Reglas firmadas' }).ok} />}</div>
        <Panel title="Cómo está el duelo">
          <p className="u-2">{heat >= 65 ? 'Está por estallar: cada orden de equipo se va a discutir en público.' : heat >= 42 ? 'Hay tensión. Se saludan, pero se miran las vueltas del otro.' : heat >= 22 ? 'Competencia normal entre dos que quieren ganarle al de al lado.' : 'Tranquilo. Se pasan información sin que nadie se lo pida.'}</p>
          <div className="pil-termo" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(heat)} aria-label="Tensión entre los pilotos"><i style={{ left: `${Math.max(2, Math.min(98, heat))}%` }} /><span>Se ayudan</span><span>Se guerrean</span></div>
          <Cita s={s} act="driverDinner" label="Cenar con los dos" ok="Cena con tus pilotos: anotada" icon="mensaje" /><Salio s={s} act="driverDinner" que="La última cena" />
        </Panel>
        {h && h.broken.length > 0 && <Panel title={`Se rompieron ${plural(h.broken.length, 'vez', 'veces')}`}><ul className="pil-rotas">{[...h.broken].reverse().slice(0, 6).map((b, i) => <li key={i}><time>{fechaCorta(b.date)}</time><span>{REGLAS.find((x) => x.k === b.rule)?.q ?? 'Una regla'} <small>{b.by === t.id ? 'La rompió el equipo' : `La rompió ${s.drivers[b.by]?.last ?? 'un piloto'}`}</small></span></li>)}</ul></Panel>}
        {!first && <Notice action={<Button size="s" onClick={() => navigate('pilotos', t.drivers[0] ?? undefined)}>Definirlo</Button>}>Las reglas que dependen del primer piloto están apagadas porque hoy corren en igualdad.</Notice>}
      </aside>
    </div>
  );
}
export { fechaLarga };
