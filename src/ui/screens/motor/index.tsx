/** Motor: ¿alcanzan los elementos hasta fin de año, y con qué motor seguimos? */
import { useState } from 'react';
import { useGame } from '@app/store';
import { navigate } from '@app/router';
import { Panel, Screen, Segmented, Tabs } from '@ui/kit';
import './motor.css';
import { gpShort, lastName, upcoming } from '../auto/comun';
import { critico, EL, ELS, filas, GRUPO, reparto, vistas, type El } from './datos';
import { Cambio, Modo, Plan, Tabla } from './Elementos';
import { Motorista } from './Motorista';

export default function Motor({ param }: { param?: string }) {
  const s = useGame(), t = s.teams[s.playerTeam]!, prov = param === 'motorista' || !!(param && s.puMakers[param]), autos = ([0, 1] as const).map((c) => ({ c, rows: filas(s, c), who: t.drivers[c] ? lastName(s, t.drivers[c]) : 'la butaca vacía' })), quedan = upcoming(s).length;
  const falta = autos.map((a) => ({ ...a, p: GRUPO.map((g) => reparto(s, critico(a.rows, g.els))).flatMap((x) => x.sanciones) })).filter((x) => x.p.length), mal = autos.flatMap((a) => a.rows.map((r) => ({ a, r }))).sort((x, y) => y.r.risk - x.r.risk)[0], [car, setCar] = useState<0 | 1>(falta[0]?.c ?? mal?.a.c ?? 0), rows = autos[car]!.rows, [el, setEl] = useState<El | null>(null), r = rows.find((x) => x.type === (param && ELS.includes(param as El) ? param : el)) ?? [...rows].sort((a, b) => b.risk - a.risk)[0]!;
  const tabs = <Tabs label="Motor" value={prov ? 'motorista' : 'elementos'} onChange={(v) => navigate('motor', v === 'motorista' ? 'motorista' : undefined)} options={[{ value: 'elementos', label: 'Elementos del año' }, { value: 'motorista', label: 'Motorista' }]} />;
  if (prov) { const vs = vistas(s), pos = 1 + vs.filter((v) => v.lapS > 0).length, m = s.puMakers[t.pu.pu], best = [...vs].sort((a, b) => b.lapS - a.lapS)[0], vence = t.pu.until <= s.year && !t.nextPu;
    return <Screen className="mot" title={vence ? `Te quedás sin motor a fin de ${s.year}` : pos === 1 ? 'Tenés el mejor motor de la parrilla' : `Tu motor es el ${pos}.º de ${vs.length}`} lead={`${m?.name ?? 'El motorista'}, hasta ${t.pu.until}${t.pu.works ? ', como equipo de fábrica' : ', como cliente'}.${best && !best.mine && best.lapS > 0 ? ` El mejor hoy es ${s.puMakers[best.pu]?.name}: vale unas ${Math.round(best.lapS * 100)} centésimas por vuelta.` : ''}${t.nextPu ? ` Desde ${s.year + 1}, ${s.puMakers[t.nextPu.pu]?.name}.` : ''}`} tabs={tabs}><Motorista s={s} sel={param === 'motorista' ? undefined : param} onPick={(id) => navigate('motor', id)} /></Screen>; }
  const paga = autos.map((a) => ({ ...a, n: t.cars[a.c].gridPenalty })).filter((x) => x.n > 0), prox = upcoming(s)[0], debe = paga.map((x) => `${x.who} larga ${x.n > 15 ? 'desde el fondo' : `${x.n} puestos más atrás`}`).join(' y ');
  const f0 = falta[0], title = !quedan ? 'Los motores llegaron al final' : f0 ? `A ${f0.who} no le alcanzan los motores` : mal && mal.r.risk >= 0.03 ? `Ojo con ${EL[mal.r.type].the} de ${mal.a.who}` : paga[0] ? `${paga[0].who} ya paga la sanción: después alcanza` : 'Los motores alcanzan hasta el final';
  const lead = !quedan ? 'El cupo vuelve a cero en la primera carrera del año que viene.' : f0 ? `Con ${quedan === 1 ? 'una carrera' : `${quedan} carreras`} por delante, va a hacer falta uno por encima del cupo. Donde menos duele es ${gpShort(f0.p[0]!.r)}.${paga.length && prox ? ` En ${gpShort(prox)}, ${debe}.` : ''}${falta[1] ? ` A ${falta[1].who}, ${gpShort(falta[1].p[0]!.r)}.` : ''}` : `${quedan === 1 ? 'Queda una carrera' : `Quedan ${quedan} carreras`} y ${paga.length ? `no hace falta pagar otra sanción. ${prox ? `En ${gpShort(prox)}, ` : ''}${debe} por los elementos nuevos.` : 'ninguno de los dos autos necesita pagar una sanción, si no se rompe nada.'}`;
  return (
    <Screen className="mot" title={title} lead={lead} tabs={tabs}>
      <div className="mot-tablero"><div className="mot-col"><Panel title="Lo que tiene cada elemento" actions={<Segmented label="Auto" value={String(car)} onChange={(v) => { setCar(Number(v) as 0 | 1); setEl(null); }} options={autos.map((a) => ({ value: String(a.c), label: a.who }))} />}><Tabla rows={rows} sel={r.type} onPick={(e) => { if (param) navigate('motor'); setEl(e); }} /></Panel><Panel title="El reparto hasta fin de año"><Plan s={s} rows={rows} /></Panel></div><div className="mot-col"><Cambio s={s} car={car} r={r} /><Modo key={car} s={s} car={car} /></div></div>
    </Screen>
  );
}
