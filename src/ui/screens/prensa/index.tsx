/** Prensa: ¿qué se dice de nosotros y qué voy a decir yo? La conferencia, la tapa de cada semana y tus propias frases guardadas. */
import { useState } from 'react';
import { mediaRel } from '@core/mgmt/world';
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { addDays, fechaCorta, fechaLarga } from '@core/util/dates';
import { Button, cx, EmptyState, Panel, Screen } from '@ui/kit';
import './prensa.css';
import { flagN, gpShort, togo } from '../clasificacion/comun';
import { ediciones, frases } from './dicho';
import { Diario } from './Diario';
import { Sala } from './Sala';

const animo = (v: number): string => (v > 62 ? 'Te cuidan' : v > 53 ? 'Te tratan bien' : v > 46 ? 'Neutrales' : v > 36 ? 'Secos' : 'Te buscan');
export default function Prensa({ param = '' }: { param?: string }) {
  const s = useGame(), eds = ediciones(s), at = eds.findIndex((e) => e.news.some((n) => n.id === param)), [k, setK] = useState(0), i = at >= 0 ? at : Math.min(k, Math.max(0, eds.length - 1)), pc = s.press, live = !!pc && !pc.done, out = s.manager.unemployed, rel = mediaRel(s), F = frases(s), viva = F.filter((f) => f.dias > 0), next = togo(s)[0], done = s.season.rounds.filter((r) => r.status === 'done').length, since = s.flags['world:pressRound'] === undefined ? 9 : done - flagN(s, 'world:pressRound'), deleg = s.settings.delegate.press.mode === 'resolve';
  const outlets = Object.entries(s.flags).filter(([q, v]) => q.startsWith('world:media.') && typeof v === 'number').map(([q, v]) => [q.slice(12), v as number] as const).sort((a, b) => b[1] - a[1]);
  const go = (n: number): void => { setK(n); if (param) navigate('prensa', undefined, { replace: true }); };
  return (
    <Screen className="pre" title={live ? 'Te esperan los micrófonos' : `La prensa ${rel > 62 ? 'está de tu lado' : rel > 53 ? 'te trata bien' : rel > 46 ? 'te mira sin cariño y sin bronca' : rel > 36 ? 'anda seca con vos' : 'te está buscando'}`} lead={live ? 'Lo que digas queda escrito y te lo pueden recordar.' : `${viva.length ? `Hay ${viva.length === 1 ? 'una frase tuya' : `${viva.length} frases tuyas`} que todavía te pueden recordar.` : 'No tenés ninguna frase dando vueltas que te puedan recordar.'}`}>
      {live && <Sala s={s} pc={pc} />}
      {eds.length ? <Diario s={s} eds={eds} k={i} open={param} go={go} /> : <EmptyState icon="prensa" title="Todavía no se imprimió nada">Las primeras tapas llegan con las presentaciones de los autos.</EmptyState>}
      {pc?.done && <Sala s={s} pc={pc} />}
      {!out && <div className="pre-dos">
        <Panel strong title="Lo que dijiste" note={`Durante cinco meses, si decís o hacés lo contrario, lo publican con la frase original al lado.`}>{F.length ? <ul className="pre-frases">{F.slice(0, 8).map((f) => <li key={f.key} className={cx(f.dias <= 0 && 'es-vieja')}><small>{f.tema}</small><p>«{f.quote}»</p><span>{fechaCorta(f.date)}. {f.dias > 0 ? `Te la recuerdan hasta el ${fechaCorta(addDays(f.date, 150))}` : 'Ya nadie se acuerda'}</span></li>)}</ul> : <p className="u-2">Nada que te puedan echar en cara. Dura hasta la primera conferencia.</p>}</Panel>
        <div className="pre-lado-b">
          {!live && <Panel title="La próxima conferencia"><p>{deleg ? 'Las da la jefa de prensa: respuestas correctas y ningún título. Así tampoco ganás nada con los medios.' : !next ? 'No quedan carreras este año.' : since < 2 ? `Hablaste hace poco. Lo más probable es que en ${gpShort(next)} no te llamen, salvo que pase algo fuerte.` : `Te pueden llamar el ${fechaLarga(addDays(next.dates[0], -1))}, en la previa de ${gpShort(next)}. También si ganás, si se tocan tus autos o si la racha es mala.`}</p>{deleg ? <Button size="s" onClick={() => navigate('opciones', 'delegar')}>Darlas yo</Button> : <Button size="s" kind="ghost" onClick={() => navigate('agenda')}>Hacerles un lugar en la agenda</Button>}</Panel>}
          <Panel title="Cómo te trata cada medio">{outlets.length ? <ul className="pre-medios">{outlets.map(([n, v]) => <li key={n}><span>{n}</span><i><b style={{ left: `${v}%` }} /></i><em>{animo(v)}</em></li>)}</ul> : <p className="u-2">Todavía no te conocen. Se define con lo que contestes.</p>}</Panel>
        </div></div>}
    </Screen>
  );
}
