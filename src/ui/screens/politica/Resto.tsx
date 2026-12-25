/** Lo que se puede proponer, y el frente con los comisarios: protestas, casos y directivas. */
import { useMemo, useState } from 'react';
import type { GameState, PartType, TeamId } from '@core/types';
import { DEPOSIT, evidenceOn, nextMeeting, PROPOSE_COST, proposalCatalog, protestWindow, subjectText } from '@core/mgmt/world';
import { DOUBT, riskiest } from '@core/mgmt/world/legal';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { ask as preguntar, Button, cx, EntityLink, Notice, Panel, Select, Tag } from '@ui/kit';
import { cuando, mio } from '../clasificacion/comun';
import { PART, PARTS } from '../auto/comun';
import { conviene, LADO, prevision } from './votos';

export function Proponer({ s }: { s: GameState }) {
  const me = mio(s), on = nextMeeting(s, 14), mine = s.politics.proposals.find((p) => p.status === 'open' && p.proposer === s.playerTeam), list = useMemo(() => proposalCatalog(s).map((c) => ({ c, v: prevision(s, c.key) })).filter((x) => x.v && (x.c.available || !/sentido/.test(x.c.reason ?? ''))).sort((a, b) => Number(b.c.available) - Number(a.c.available) || b.v!.me - a.v!.me), [s, s.date, me.politicalCapital]), poor = me.politicalCapital < PROPOSE_COST, [all, setAll] = useState(false), can = list.filter((x) => x.c.available), show = all ? list : can;
  const go = async (key: string, title: string): Promise<void> => { if (await preguntar({ title: `¿Llevar «${title}» a la Comisión?`, body: <p>Cuesta {PROPOSE_COST} de capital político y se vota el {fechaCorta(on)}. Queda claro para todos que la idea es tuya.</p>, options: [{ id: 'si', label: 'Presentarla', kind: 'primary' }, { id: 'no', label: 'Todavía no' }] }) === 'si') { if (run((a, g) => a.propose(g, key), { ok: 'Propuesta presentada' }).ok) navigate('politica'); } };
  return <section className="pol-prop"><header><h2>¿Qué regla cambiarías?</h2><p>Una por vez. Entra en la reunión del {fechaCorta(on)} y cuesta {PROPOSE_COST} de capital; tenés {num(me.politicalCapital)}.</p></header>
    {mine && <Notice action={<Button size="s" onClick={() => navigate('politica', mine.id)}>Juntar votos</Button>}>Ya tenés una en la mesa: «{mine.title}».</Notice>}
    <ul>{show.map(({ c, v }) => { const w = conviene(v!.me), need = c.threshold - 1 - v!.yes; return <li key={c.key} className={cx(!c.available && 'es-no')}><div><b>{c.title}</b><p>{c.body}</p>{!c.available && <small>{c.reason}</small>}</div><span className={`es-${w[1]}`}>{w[0]}</span><div className="pol-pre"><span>{v!.yes} a favor, {v!.no} en contra<small>{need > 0 ? `Con tu voto faltan ${need}` : 'Con tu voto alcanza'}</small></span><span>FIA {LADO[v!.fia].toLowerCase()}<small>FOM {LADO[v!.fom].toLowerCase()}</small></span></div><Button size="s" disabled={!c.available || !!mine || poor} why={mine ? 'Ya tenés una propuesta en la mesa' : poor ? 'Te falta capital político' : c.reason} onClick={() => void go(c.key, c.title)}>Proponer</Button></li>; })}</ul>{list.length > can.length && <Button size="s" kind="ghost" onClick={() => setAll(!all)}>{all ? 'Ver sólo las que se pueden llevar' : `Ver las ${list.length - can.length} que hoy no se pueden`}</Button>}</section>;
}
const EST: Record<string, [string, 'warn' | 'bad' | 'ok' | undefined]> = { open: ['En curso', 'warn'], guilty: ['En infracción', 'bad'], cleared: ['Sin infracción', 'ok'], settled: ['Arreglado', undefined] };
export function Comisarios({ s, focus }: { s: GameState; focus?: string }) {
  const me = mio(s), win = protestWindow(s), rivals = s.teamOrder.filter((t) => t !== s.playerTeam), [team, setTeam] = useState<TeamId>(rivals.find((t) => PARTS.some((p) => evidenceOn(s, t, p) > 0)) ?? rivals[0]!), [part, setPart] = useState<PartType>(PARTS.find((p) => evidenceOn(s, team, p) > 0) ?? 'floor'), ev = evidenceOn(s, team, part), P = s.politics, mine = PARTS.map((p) => ({ p, d: riskiest(me, p) })).filter((x) => x.d && x.d.legality < DOUBT).sort((a, b) => a.d!.legality - b.d!.legality), next = s.season.rounds.find((r) => r.status === 'future'), open = P.investigations.find((v) => v.status === 'open' && v.by === s.playerTeam);
  const go = async (): Promise<void> => { if (await preguntar({ title: `¿Protestar a ${s.teams[team]!.name} por ${subjectText(part)}?`, body: <p>Dejás {dinero(DEPOSIT, 3)} de depósito. Si no te dan la razón lo perdés, cuenta en tu tope y ellos no se olvidan.</p>, options: [{ id: 'si', label: 'Presentar la protesta', kind: 'danger' }, { id: 'no', label: 'No' }] }) === 'si') run((a, g) => a.protest(g, team, part), { ok: 'Protesta presentada' }); };
  return (
    <div className="pol-dos">
      <div>
        <Panel strong title="Protestar un auto" note={win ? 'La ventana está abierta: se cierra el lunes.' : next ? `Sólo se puede al terminar una carrera. La próxima es el ${fechaCorta(next.dates[1])}.` : 'Sólo se puede al terminar una carrera.'}>
          <div className="pol-form"><Select label="Equipo" value={team} onChange={setTeam} options={rivals.map((t) => ({ value: t, label: s.teams[t]!.name }))} /><Select label="Pieza" value={part} onChange={setPart} options={PARTS.map((p) => ({ value: p, label: PART[p].name }))} /></div>
          <p>{ev >= 40 ? 'Tenés pruebas buenas: fotos y mediciones que se sostienen solas.' : ev > 0 ? 'Tenés indicios, no pruebas. Puede salir para cualquier lado.' : 'No tenés nada concreto. Sin pruebas, casi siempre se pierde.'} {ev < 40 && <button type="button" className="enlace" onClick={() => navigate('rivales', team)}>Mandar a mirar ese auto</button>}</p>
          <Button kind="primary" disabled={!win || !!open} why={open ? 'Ya tenés una protesta en curso' : 'La ventana abre cuando termina la carrera'} onClick={() => void go()}>Presentar la protesta</Button>
        </Panel>
        <Panel title="Lo tuyo que está al límite" note="Si otro equipo pregunta, estas piezas son las que miran.">{mine.length ? <ul className="pol-lim">{mine.map((x) => <li key={x.p}><button type="button" onClick={() => navigate('auto', x.p)}><b>{x.d!.name}</b><span>{x.d!.legality < DOUBT - 14 ? 'Muy al límite: una protesta puede salirte cara' : 'Discutible: se defiende, con suerte'}</span></button></li>)}</ul> : <p className="u-2">Tu gente no ve nada que te puedan discutir.</p>}</Panel>
      </div>
      <div>
        <Panel title="Casos">{P.investigations.length ? <ul className="pol-casos">{P.investigations.slice(0, 10).map((v) => <li key={v.id} className={cx(v.id === focus && 'es-on')}><div><b><EntityLink kind="team" id={v.accused} />, por {subjectText(v.subject)}</b><span>{v.by === 'fia' ? 'De oficio' : v.by === s.playerTeam ? 'Protesta tuya' : `Protesta de ${s.teams[v.by]?.name}`}, {fechaCorta(v.date)}{v.status === 'open' ? `. Se resuelve ${cuando(s.date, v.resolvesOn)}` : ''}</span></div><Tag tone={EST[v.status]?.[1]}>{EST[v.status]?.[0]}</Tag></li>)}</ul> : <p className="u-2">Nadie protestó a nadie este año.</p>}</Panel>
        <Panel title="Directivas técnicas" note="Lo que la FIA aclaró o cerró con el campeonato en marcha.">{P.directives.length ? <ul className="pol-dir">{P.directives.slice(0, 6).map((d) => { const hit = d.affects.some((p) => { const x = riskiest(me, p); return !!x && x.legality < 72; }); return <li key={d.date + d.key}><b>{d.title}</b><p>{d.body}</p><span className={cx(hit && 'u-aviso')}>{hit ? 'Te toca: tu pieza no pasaría la prueba' : 'Tu auto cumple'}</span></li>; })}</ul> : <p className="u-2">Este año no salió ninguna.</p>}</Panel>
      </div>
    </div>
  );
}
