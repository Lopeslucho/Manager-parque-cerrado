/** Un correo que espera respuesta, contestado en la pantalla de la que habla: directorio, política. */
import type { GameState, InboxItem } from '@core/types';
import { noSePudo } from '@app/advance';
import { run } from '@app/store';
import { ChoiceList, mailChoices, Prose } from '@ui/kit';
import { cuando } from '../clasificacion/comun';
import './pendiente.css';

export const espera = (i: InboxItem): boolean => !!i.choices?.length && !i.chosen;
export function Pendiente({ s, m, title }: { s: GameState; m: InboxItem; title: string }) {
  return <section className="pide" aria-label={title}><h2>{title}</h2><h3>{m.subject}</h3><Prose text={m.body} /><ChoiceList choices={mailChoices(s, m)} onChoose={(c) => { if (!run((k, g) => k.chooseInbox(g, m.id, c), { ok: 'Respuesta enviada' }).ok) noSePudo(m.id); }} action="Responder" extra={m.expires ? <small>Si no contestás, vence {cuando(s.date, m.expires)}.</small> : undefined} /></section>;
}
