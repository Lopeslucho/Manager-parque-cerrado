/** Puesta a punto de los dos autos, uno al lado del otro. */
import { useState } from 'react';
import type { CarSetup, GameState } from '@core/types';
import { run } from '@app/store';
import { ask, Button, cx, Notice } from '@ui/kit';
import { certeza, enZona, Mandos, medioDe } from '../carrera/Puesta';
import { pilotoDe } from './datos';

export function PuestaAPunto({ s }: { s: GameState }) {
  const w = s.weekend!, cars = s.teams[s.playerTeam]!.cars, cerrado = w.parcFerme, vueltas = w.done.filter((k) => k.startsWith('FP')).length;
  return (
    <div className="fin-puesta">
      <p className="fin-puesta-que">La franja es donde tu gente cree que está lo mejor. {vueltas ? 'Se achica con cada tanda y con lo que cuenta el piloto.' : 'Hoy sale del simulador: con la primera práctica se achica.'} Fuera de la franja se puede acertar, pero es una apuesta.</p>
      {cerrado && <Notice tone="warn">Los autos están en parque cerrado desde la clasificación. Tocar la puesta a punto cuesta largar desde la calle de boxes.</Notice>}
      <div className="fin-puesta-autos">{([0, 1] as const).map((i) => <Auto key={i} s={s} i={i} setup={cars[i].setup} libre={!cerrado || !!cars[i].pitLaneStart} otro={cars[(1 - i) as 0 | 1].setup} />)}</div>
    </div>
  );
}
function Auto({ s, i, setup, otro, libre }: { s: GameState; i: 0 | 1; setup: CarSetup; otro: CarSetup; libre: boolean }) {
  const [tmp, setTmp] = useState<Partial<CarSetup>>({}), slot = s.teams[s.playerTeam]!.cars[i], ver = { ...setup, ...tmp }, zona = enZona(ver, slot.setupKnowledge), c = certeza(slot.setupKnowledge), q = pilotoDe(s, i), o = pilotoDe(s, (1 - i) as 0 | 1);
  const poner = (x: Partial<CarSetup>): void => { run((a, g) => a.setSetup(g, i, x), { quiet: true }); setTmp({}); }, bajo = ver.rideHeight < slot.setupKnowledge.rideHeight.lo - 4;
  return (
    <section className={cx('fin-puesta-auto', !libre && 'es-cerrado')}>
      <header><div><h2>{q}</h2><p><b>{zona} de 8</b> adentro de la franja. {c > 0.8 ? 'El muro está seguro.' : c > 0.65 ? 'El muro tiene una idea bastante clara.' : 'El muro todavía adivina.'}{slot.pitLaneStart ? ' Larga desde boxes.' : ''}</p></div>
        {libre ? <div className="fin-puesta-b"><Button size="s" onClick={() => poner(medioDe(slot.setupKnowledge))}>Lo que dice el muro</Button><Button size="s" kind="ghost" onClick={() => poner(otro)}>Copiar de {o}</Button></div>
          : <Button size="s" onClick={() => void ask({ title: `¿Romper el parque cerrado de ${q}?`, body: 'Podés cambiar toda la puesta a punto, pero el auto larga desde la calle de boxes, detrás de todos.', options: [{ id: 'no', label: 'Dejarlo como está' }, { id: 'si', label: 'Largar desde boxes', kind: 'primary' }] }).then((r) => { if (r === 'si') run((a, g) => a.breakParcFerme(g, i)); })}>Romper el parque cerrado</Button>}</header>
      {bajo && <p className="fin-aviso">Muy bajo para lo que se sabe de esta pista: si rebota, gasta la plancha y te excluyen después de la carrera.</p>}
      <Mandos setup={ver} saber={slot.setupKnowledge} apagado={!libre} onCambio={(k, v) => setTmp((t) => ({ ...t, [k]: v }))} onSoltar={(k, v) => { if (setup[k] !== v) poner({ [k]: v }); else setTmp({}); }} />
    </section>
  );
}
