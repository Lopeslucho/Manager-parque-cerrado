/** Boxes: ¿cuánto tiempo perdemos con el auto parado y qué entrenamos para arreglarlo? */
import { fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { useGame } from '@app/store';
import { navigate } from '@app/router';
import { Button, EmptyState, FieldStrip, Notice, Panel, Screen } from '@ui/kit';
import './boxes.css';
import { gpShort, upcoming } from '../auto/comun';
import { corridas, crew, normal, tabla } from './datos';
import { Carreras, Parrilla } from './Parrilla';
import { Cuadrilla } from './Cuadrilla';
import { Entrena } from './Entrena';

export default function Boxes() {
  const s = useGame(), t = s.teams[s.playerTeam]!, rows = tabla(s), i = rows.findIndex((r) => r.id === t.id), me = rows[i]!, hay = corridas(s).length > 0 && me.l.length > 0, best = rows[0]!, next = upcoming(s)[0], baja = s.inbox.find((m) => !m.chosen && (!m.expires || m.expires >= s.date) && m.choices?.some((c) => c.action?.startsWith('people:pitSub'))), all = s.teamOrder.map((id) => ({ id, v: normal(crew(s, id)) })), est = 1 + all.filter((x) => x.v < all.find((y) => y.id === t.id)!.v - 0.001).length;
  const title = baja ? 'Hay una baja en la cuadrilla' : t.pit.fatigue > 65 ? 'La cuadrilla está fundida' : hay ? (i === 0 ? `Nadie para mejor: ${num(me.tipica, 2)} s` : `Paran ${i + 1}.º de la parrilla: ${num(me.tipica, 2)} s`) : 'Todavía no hubo paradas de verdad';
  const lead = hay ? `${me.l.length} paradas en el año${me.malas ? `, ${me.malas === 1 ? 'una mala' : `${me.malas} malas`}` : ' y ninguna mala'}. La mejor, ${num(me.mejor, 2)} s.${i > 0 ? ` ${s.teams[best.id]!.name} gana ${num(me.tipica - best.tipica, 2)} s cada vez que entra.` : ''}` : next ? `La primera es en ${gpShort(next)}, el ${fechaCorta(next.dates[1])}. Por lo que se ve en la fábrica, arrancan ${est}.º de ${s.teamOrder.length}.` : 'Terminó el año.';
  return (
    <Screen className="box" title={title} lead={lead}>
      {baja && <Notice tone="warn" action={<Button size="s" kind="primary" onClick={() => navigate('correo', baja.id)}>Resolverlo</Button>}>{baja.subject}. {baja.expires ? `Si no contestás antes del ${fechaCorta(baja.expires)}, entra el suplente.` : ''}</Notice>}
      <div className="box-tablero"><div className="box-col"><Panel title="Contra la parrilla">{hay ? <Parrilla s={s} rows={rows} /> : <><EmptyState icon="cronometro" title="Acá va a quedar cada parada del año">Un punto por parada, equipo por equipo.</EmptyState><FieldStrip label="Lo que se espera" right={`${est}.º de ${s.teamOrder.length}`} lowIsGood format={(v) => `${num(v, 2)} s`} points={all.map((x) => ({ id: x.id, v: x.v, color: s.teams[x.id]!.colors.primary, name: s.teams[x.id]!.name, mine: x.id === t.id }))} /></>}</Panel>{hay ? <Panel title="Carrera por carrera"><Carreras s={s} /></Panel> : <Cuadrilla s={s} />}</div><Entrena s={s} real={hay ? me.tipica : undefined} /></div>
      {hay && <Cuadrilla s={s} />}
    </Screen>
  );
}
