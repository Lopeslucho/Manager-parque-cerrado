/** La sala de conferencias: te preguntan, elegís la frase y queda escrita. */
import { useState } from 'react';
import type { GameState, PressConference } from '@core/types';
import { voiceOf } from '@core/mgmt/world';
import { run } from '@app/store';
import { fechaCorta } from '@core/util/dates';
import { ask as preguntar, Button, cx, Icono, sides } from '@ui/kit';
import { flagN, mio } from '../clasificacion/comun';
import { arrastre, CONTEXTO } from './dicho';

const TONO = { calm: 'Tranquilo', bold: 'Audaz', honest: 'Franco', evasive: 'Esquivo', attack: 'Al choque' } as const;
export function Sala({ s, pc }: { s: GameState; pc: PressConference }) {
  const [notes, setNotes] = useState<Record<string, string>>({}), cur = pc.questions.find((q) => !q.answered), chief = voiceOf(s, 'pressChief')?.name ?? 'la jefa de prensa', skips = flagN(s, 'world:skips');
  const say = (q: string, o: string): void => { const r = run((a, g) => a.answerPress(g, q, o), { ok: false }); if (r.ok && r.messageKey) setNotes((n) => ({ ...n, [q]: r.messageKey! })); };
  const skip = async (): Promise<void> => { if (await preguntar({ title: pc.questions.some((q) => q.answered) ? '¿Cortar acá?' : '¿Que vaya la jefa de prensa?', body: <p>{pc.questions.some((q) => q.answered) ? `${chief} contesta lo que falta con lo más prudente.` : skips >= 2 ? 'Sería la tercera vez seguida que no vas. Lo van a publicar y los medios se te van a poner en contra.' : `${chief} contesta lo más prudente, con la mitad del efecto. A los medios no les gusta${skips ? ', y ya faltaste a la anterior' : ''}.`}</p>, options: [{ id: 'si', label: 'Que vaya', kind: 'primary' }, { id: 'no', label: 'Voy yo' }] }) === 'si') run((a, g) => a.skipPress(g)); };
  return (
    <section className="pre-sala" aria-label="Conferencia de prensa">
      <header><div><h2>{pc.done ? 'Lo que dijiste en la conferencia' : 'Te están esperando'}</h2><p>{CONTEXTO[pc.context] ?? 'Conferencia'}, {fechaCorta(pc.date)}. {pc.done ? '' : `Pregunta ${pc.questions.filter((q) => q.answered).length + 1} de ${pc.questions.length}.`}</p></div>{!pc.done && <Button size="s" kind="ghost" onClick={() => void skip()}>{pc.questions.some((q) => q.answered) ? 'Cortar la conferencia' : 'Que vaya la jefa de prensa'}</Button>}</header>
      <ol>{pc.questions.map((q) => { const a = q.options.find((o) => o.id === q.answered); if (!a && q !== cur) return null; const g = a ? sides(s, a) : {}; return (
        <li key={q.id} className={cx('pre-preg', !a && 'es-ahora')}>
          <span className="pre-medio"><Icono n="microfono" size={16} />{q.outlet}</span>
          <blockquote>{q.text}</blockquote>
          {a ? <div className="pre-dije"><p>«{a.text}»</p><small>{notes[q.id] || [g.gains && `Lo agradece ${g.gains}`, g.loses && `le pesa a ${g.loses}`].filter(Boolean).join('; ') || 'No movió nada.'}</small></div>
            : <div className="pre-resp">{q.options.map((o) => { const e = sides(s, o), w = arrastre(s, q, o); return <button key={o.id} type="button" onClick={() => say(q.id, o.id)}><span className={cx('pre-tono', `es-${o.tone}`)}>{TONO[o.tone]}</span><p>«{o.text}»</p><span className="pre-lados">{e.gains && <span className="es-bien">Le sirve a {e.gains}</span>}{e.loses && <span className="es-mal">Le cuesta a {e.loses}</span>}{w.promesa && <b>{w.promesa}</b>}{w.choca && <b className="es-choca">El {fechaCorta(w.choca.date)} dijiste lo contrario: «{w.choca.quote}». Lo van a notar.</b>}</span></button>; })}</div>}
        </li>); })}</ol>
      {pc.done && <p className="u-2 u-chico">{mio(s).name} vuelve al trabajo. Si algo de esto llega a la tapa, sale en la edición de abajo.</p>}
    </section>
  );
}
