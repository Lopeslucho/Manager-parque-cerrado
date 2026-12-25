/** El escritorio de quien se quedó sin equipo: las propuestas, dónde puede abrirse una puerta y qué dejaste atrás. */
import type { GameState } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { navigate } from '@app/router';
import { LinkRow, Meter, Screen, TeamMark } from '@ui/kit';
import { plural } from '../clasificacion/comun';
import { espera, Pendiente } from '../correo/Pendiente';

const hace = (n: number): string => (n <= 0 ? 'hoy' : n === 1 ? 'ayer' : n < 45 ? `hace ${n} días` : `hace ${Math.round(n / 30)} meses`);
export function SinEquipo({ s }: { s: GameState }) {
  const m = s.manager, last = m.career[m.career.length - 1], ex = s.teams[String(s.flags['biz.firedBy'] ?? last?.team ?? s.playerTeam)], on = String(s.flags['business:fired'] ?? s.flags['core:unemployedSince'] ?? s.date), d = diffDays(on, s.date), echado = last?.reason === 'fired' || last?.reason === 'sacked';
  const mails = s.inbox.filter((i) => espera(i) && i.choices!.some((c) => /^biz:job:/.test(String(c.action ?? '')))), n = mails.length, firma = s.inbox.find((i) => i.chosen === 'yes' && i.date >= on && i.choices?.some((c) => /^biz:job:accept/.test(String(c.action ?? ''))));
  const rows = s.season.teams, puertas = s.teamOrder.filter((id) => id !== ex?.id).map((id) => ({ t: s.teams[id]!, pos: rows.find((r) => r.id === id)?.pos ?? 0 })).map((x) => ({ ...x, g: x.pos - x.t.board.targetPos })).filter((x) => x.g > 0 && s.season.rounds.some((r) => r.results.RACE)).sort((a, b) => b.g - a.g).slice(0, 4), docu = s.moments.some((x) => x.date.startsWith(on.slice(0, 4)));
  return (
    <Screen className="esc">
      <div className="esc-cuerpo">
        <div className="esc-col">
          <section className="esc-hoy"><h1>{firma ? 'Firmaste. Mañana arrancás.' : n ? (n === 1 ? 'Alguien te quiere en su muro' : `${n} equipos te quieren en su muro`) : 'Hoy no tenés equipo'}</h1>
            <p className="esc-porque">{ex ? `${echado ? `${ex.name} te despidió` : `Te fuiste de ${ex.name}`} ${hace(d)}. ` : ''}{firma ? 'Avanzá un día para entrar a la fábrica nueva.' : n ? 'Leé qué te piden antes de decir que sí: esa meta es la que te van a cobrar.' : d < 42 ? 'Las primeras propuestas suelen llegar entre dos y seis semanas después. Avanzá los días y el calendario frena solo cuando suene el teléfono.' : 'Avanzá los días: cuando un equipo te busque, el calendario frena solo.'}</p></section>
          {!firma && mails.map((i) => <Pendiente key={i.id} s={s} m={i} title={`Vence el ${fechaCorta(i.expires ?? s.date)}`} />)}
          {puertas.length > 0 && !firma && <section className="esc-lista"><h2>Dónde puede abrirse una puerta</h2><p className="u-2 esc-puertas">Equipos que hoy están peor de lo que sus dueños esperaban.</p>{puertas.map((x) => <LinkRow key={x.t.id} art={<TeamMark team={x.t} size={32} />} title={x.t.name} sub={`Le pidieron terminar ${x.t.board.targetPos}.º o mejor`} right={`va ${x.pos}.º`} to={{ screen: 'clasificacion' }} />)}</section>}
        </div>
        <div className="esc-col esc-der">
          <section className="esc-nombre"><h2>Lo que vale tu nombre</h2><Meter value={m.reputation} label="Reputación" right={`${Math.round(m.reputation)} de 100`} tone="neutral" /><p className="u-2">Cuanto más alta, mejores equipos se animan a llamarte. {m.career.length ? `Llevás ${plural(m.career.length, 'temporada', 'temporadas')} como jefe de equipo.` : ''}</p></section>
          <section className="esc-lista"><h2>Mientras tanto</h2>{docu && <LinkRow icon="estrella" title={`El documental de ${on.slice(0, 4)}`} sub="Cómo fue tu último año, escena por escena." to={{ screen: 'documental', id: `${on.slice(0, 4)}:fired` }} />}<LinkRow icon="historia" title="Tu lugar en la historia" sub="Tu camino, lo que aprendiste y lo que se va a recordar." to={{ screen: 'historia', id: 'vos' }} /><LinkRow icon="clasificacion" title="El campeonato sigue" sub={ex && rows.length ? `${ex.name} va ${rows.find((r) => r.id === ex.id)?.pos ?? '–'}.º sin vos.` : undefined} to={{ screen: 'clasificacion' }} /></section>
          <p className="esc-otra"><button type="button" className="enlace" onClick={() => navigate('titulo')}>Empezar otra carrera</button></p>
        </div>
      </div>
    </Screen>
  );
}
