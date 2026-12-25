/** Escritorio: qué necesita de vos hoy, qué viene y cómo está el auto. */
import { useMemo, useState } from 'react';
import { CIRCUIT_BY_ID, TEAMS } from '@core/data';
import type { GameState } from '@core/types';
import { diffDays, fechaCorta, rangoFechas } from '@core/util/dates';
import { num } from '@core/util/format';
import { query } from '@app/api';
import { cuando, hace, milestones, nextRace, type Milestone } from '@app/milestones';
import { navigate } from '@app/router';
import { delegateWeekend, enterWeekend, noSePudo, roundNow } from '@app/advance';
import { run, useGame } from '@app/store';
import { Button, CarImage, Causes, ChoiceList, cx, EntityLink, fallbackChoice, FieldStrip, Flag, Icono, LinkRow, mailChoices, PosBadge, Prose, Screen, TrackOutline, type FieldPoint, type IconName } from '@ui/kit';
import { Cambios } from '../../shell/Cambios';
import { challenge, Goals, plazo } from '../desafios/metas';
import { SinEquipo } from './SinEquipo';
import { attention, type Attn } from './attention';
import './escritorio.css';

const AREAS: [string, string][] = [['aeroLow', 'Curva lenta'], ['aeroMid', 'Curva media'], ['aeroHigh', 'Curva rápida'], ['dragEff', 'Recta'], ['mech', 'Tracción'], ['tyreDeg', 'Desgaste'], ['reliability', 'Fiabilidad']];
const KIND: Record<Milestone['kind'], IconName> = { gp: 'bandera', part: 'taller', people: 'acuerdo', money: 'directorio', vote: 'politica', mail: 'correo', other: 'reloj' };
type Rank = { team: string; overall: number; paceGapS: number; areas: Record<string, number> }[];
/** en la partida de muestra el motor puede faltar: se arma con los datos de base */
const sample = (): Rank => (import.meta.env.DEV ? [...TEAMS].sort((a, b) => a.pace2026.startGapPct - b.pace2026.startGapPct).map((t) => ({ team: t.id, overall: 0, paceGapS: t.pace2026.startGapPct * 0.9, areas: { ...t.car } as unknown as Record<string, number> })) : []);
const lower = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);

function Lead({ a, s }: { a: Attn; s: GameState }) {
  const [busy, setBusy] = useState(false), m = a.mail;
  if (!m) return <><h1>{a.title}</h1><p className="esc-porque">{a.why}</p><Button kind="primary" size="l" iconEnd="adelante" onClick={() => a.to && navigate(a.to.screen, a.to.id)}>Resolver</Button></>;
  const n = m.expires ? diffDays(s.date, m.expires) : null, def = fallbackChoice(m);
  return (
    <>
      <h1>{m.subject}</h1>
      <p className="esc-quien">{m.from}{m.fromRole && !m.from.toLowerCase().includes(m.fromRole.toLowerCase()) && `, ${lower(m.fromRole)}`}</p>
      <Prose text={m.body} />
      <ChoiceList key={m.id} choices={mailChoices(s, m)} busy={busy} onChoose={(id) => { setBusy(true); if (!run((x, g) => x.chooseInbox(g, m.id, id), { ok: `Decidido: ${lower(m.choices?.find((c) => c.id === id)?.label ?? '')}` }).ok) noSePudo(m.id); setBusy(false); }}
        extra={<>{n !== null && (n <= 0 ? 'Es para hoy. ' : `Hay tiempo hasta ${cuando(s.date, m.expires!)}. `)}{def ? `Si no contestás, se hace esto: ${lower(def.label)}.` : ''}</>} />
    </>
  );
}
function Calm({ s }: { s: GameState }) {
  const r = nextRace(s);
  return <><h1>{r ? (r.days <= 0 ? `Hoy empieza el ${r.gp}` : r.days === 1 ? `Mañana, ${r.gp}` : `${num(r.days)} días para ${r.gp.replace(/^Gran Premio (de |del )?/i, '')}`) : 'El taller está tranquilo'}</h1><p className="esc-porque">Nada espera tu respuesta. Es buen momento para mirar lejos: el auto del año que viene, los contratos que se vencen, los que hoy corren en F2.</p></>;
}
function NextGp({ s }: { s: GameState }) {
  const r = nextRace(s), c = r && CIRCUIT_BY_ID[r.circuit];
  if (!r || !c) return null;
  return (
    <aside className="esc-gp">
      <button type="button" className="esc-pista" onClick={() => navigate('calendario', r.circuit)} aria-label={`${r.gp}: ver el circuito`}><TrackOutline id={r.circuit} size="100%" stroke={2.4} sectors draw /></button>
      <div className="esc-gp-txt">
        <div className="esc-faltan">{r.days <= 0 ? <b className="u-exp es-hoy">Hoy</b> : <><b className="u-exp">{r.days}</b><span>{r.days === 1 ? 'día' : 'días'}</span></>}</div>
        <div><h2><EntityLink kind="circuit" id={r.circuit} plain><Flag c={r.nat} w={24} /> {r.gp}</EntityLink></h2><p>{c.shortName}, {rangoFechas(r.from, r.to)}. {c.laps} vueltas de {num(c.lengthM / 1000, 3)} km.</p></div>
      </div>
    </aside>
  );
}
function Ahead({ s }: { s: GameState }) {
  const all = milestones(s).filter((m) => m.kind !== 'mail'), pick = [...all.filter((m) => m.when === 'week').slice(0, 4), ...all.filter((m) => m.when === 'races').slice(0, 3), ...all.filter((m) => m.when === 'year').slice(0, 2)].slice(0, 7);
  return (
    <section className="esc-viene"><h2>Lo que viene</h2>
      {pick.length ? <ol>{pick.map((m) => <li key={m.key} className={cx(m.kind === 'gp' && 'es-gp')}><button type="button" onClick={() => m.link && navigate(m.link.screen, m.link.id)}><time dateTime={m.date}>{diffDays(s.date, m.date) < 7 ? cuando(s.date, m.date).replace(/^el /, '') : fechaCorta(m.date)}</time><Icono n={KIND[m.kind]} size={18} /><span>{m.title}</span></button></li>)}</ol> : <p className="u-2">No hay nada en marcha. Un proyecto de pieza o una negociación llenan el horizonte.</p>}
    </section>
  );
}
const lugar = (gp: string): string => gp.replace(/^Gran Premio (de |del )?/i, '');
const done = (s: GameState): GameState['season']['rounds'][number] | undefined => [...s.season.rounds].reverse().find((x) => x.status === 'done' && x.results.RACE);
/** El fin de semana ya empezó: ir vos o dejárselo a tu gente. */
function AtTrack({ gp }: { gp: string }) {
  return <><h1>Empieza el {gp}</h1><p className="esc-porque">Los camiones ya descargaron y los dos autos están armados. Podés ir al muro o dejar que tu gente corra el fin de semana y te cuente.</p><div className="esc-botones"><Button kind="primary" size="l" icon="bandera" onClick={enterWeekend}>Ir al circuito</Button><Button size="l" onClick={() => void delegateWeekend()}>Que lo corra tu gente</Button></div></>;
}
/** Recién terminó una carrera: el resultado es la noticia del día. */
function JustRaced({ s }: { s: GameState }) {
  const r = done(s)!, t = s.teams[s.playerTeam]!, cars = r.results.RACE!.classification.filter((c) => c.teamId === t.id).sort((a, b) => a.pos - b.pos), pts = cars.reduce((a, c) => a + c.points, 0), row = s.season.teams.find((x) => x.id === t.id), fin = cars.filter((c) => c.status === 'finished'), win = fin[0]?.pos === 1;
  return <><h1>{win ? `Ganaste en ${lugar(r.gpName)}` : fin.length === 2 ? `${fin[0]!.pos}.º y ${fin[1]!.pos}.º en ${lugar(r.gpName)}` : fin.length ? `${fin[0]!.pos}.º en ${lugar(r.gpName)}, y un abandono` : `Los dos afuera en ${lugar(r.gpName)}`}</h1><p className="esc-porque">{pts ? `Sumaste ${num(pts)} ${pts === 1 ? 'punto' : 'puntos'}. ` : 'Esta vez no hubo puntos. '}{row && `Estás ${row.pos}.º en constructores y la meta es terminar ${t.board.targetPos}.º${row.pos <= t.board.targetPos ? ' o mejor' : ''}.`}</p></>;
}
/** Cómo salió la última: puesto de cada auto y las causas, con enlace a donde se arregla */
function LastRace({ s, bare }: { s: GameState; bare?: boolean }) {
  const r = done(s), t = s.teams[s.playerTeam]!;
  if (!r) return null;
  const cars = r.results.RACE!.classification.filter((c) => c.teamId === t.id).sort((a, b) => a.pos - b.pos), why = query('explainRound', (a) => a.explainRound(s, r.round), []), row = s.season.teams.find((x) => x.id === t.id);
  return (
    <section className="esc-ultima">{!bare && <h2>{lugar(r.gpName)}, la última</h2>}
      <div className="esc-ult-autos">{cars.map((c) => <div key={c.driverId}><PosBadge pos={c.status === 'finished' ? c.pos : null} dnf={c.status !== 'finished'} size="l" /><span><EntityLink kind="driver" id={c.driverId} plain>{s.drivers[c.driverId]?.last}</EntityLink><small>{c.status === 'dnf' ? 'abandonó' : c.gridPos > c.pos ? `ganó ${c.gridPos - c.pos} desde la largada` : c.gridPos < c.pos ? `perdió ${c.pos - c.gridPos} desde la largada` : 'terminó donde largó'}{c.points ? `, ${num(c.points)} ${c.points === 1 ? 'punto' : 'puntos'}` : ''}</small></span></div>)}
        {row && !bare && <div className="esc-ult-camp"><b>{row.pos}.º</b><span>en constructores<small>{num(row.points)} {row.points === 1 ? 'punto' : 'puntos'}, objetivo {t.board.targetPos}.º</small></span></div>}</div>
      <Causes items={why} />
    </section>
  );
}
function CarState({ s }: { s: GameState }) {
  const t = s.teams[s.playerTeam]!, rk = query('ranking', (a) => a.ranking(s), sample()), i = rk.findIndex((r) => r.team === t.id), me = rk[i];
  // de los rivales se ve la estimación de tus ingenieros; de los tuyos, el dato
  const cars = useMemo(() => Object.fromEntries(rk.map((r) => [r.team, r.team === t.id ? query('carRatings', (a) => a.carRatings(s, r.team, 0), null) : query('estimatedRatings', (a) => a.estimatedRatings(s, r.team), null)])) as Record<string, Record<string, number> | null>, [s.date, t.id, rk.length]);
  const val = (r: Rank[number], k: string): number => cars[r.team]?.[k] ?? r.areas[k] ?? 0;
  const rows = useMemo(() => AREAS.map(([k, name]) => { const pts: FieldPoint[] = rk.map((r) => ({ id: r.team, v: val(r, k), color: s.teams[r.team]!.colors.primary, name: s.teams[r.team]!.name, mine: r.team === t.id })); return { k, name, pts, pos: 1 + pts.filter((p) => !p.mine && p.v > (pts.find((x) => x.mine)?.v ?? 0)).length }; }), [cars, rk.length]);
  if (!me) return null;
  const best = [...rows].sort((a, b) => a.pos - b.pos)[0], worst = [...rows].sort((a, b) => b.pos - a.pos)[0], ahead = i > 0 ? rk[i - 1]! : null;
  return (
    <section className="esc-auto">
      <div className="esc-auto-img"><CarImage team={t} custom={t.custom} livery={t.livery} /></div>
      <div className="esc-auto-txt">
        <h2>{i === 0 ? 'Tenés el auto más rápido' : `El ${i + 1}.º auto de la parrilla`}</h2>
        <p>{ahead ? <>Estás a {num(me.paceGapS - ahead.paceGapS, 2)} s por vuelta de <EntityLink kind="team" id={ahead.team} />. </> : null}{best && worst && best !== worst && <>Donde mejor anda: {lower(best.name)}. Donde más pierde: {lower(worst.name)}.</>}</p>
        <div className="esc-franjas">{rows.map((r) => <FieldStrip key={r.k} label={r.name} points={r.pts} right={`${r.pos}.º`} />)}</div>
        <Button size="s" iconEnd="adelante" onClick={() => navigate('auto')}>Ver el auto</Button>
      </div>
    </section>
  );
}
function Headlines({ s }: { s: GameState }) {
  const l = s.news.filter((n) => diffDays(n.date, s.date) <= 21).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : Number(b.big ?? 0) - Number(a.big ?? 0))).slice(0, 5), [top, ...rest] = l;
  if (!top) return null;
  return (
    <section className="esc-titulares"><h2>Se habla de</h2>
      <button type="button" className="esc-tapa" onClick={() => navigate('prensa', top.id)}><strong>{top.headline}</strong><span>{top.outlet}, {hace(s.date, top.date)}</span></button>
      <ul>{rest.map((n) => <li key={n.id}><button type="button" onClick={() => navigate('prensa', n.id)}><b>{n.headline}</b><span>{n.outlet}</span></button></li>)}</ul>
    </section>
  );
}

/** El desafío en curso, siempre a la vista: qué falta y hasta cuándo. */
function Challenge({ s }: { s: GameState }) {
  const sc = s.scenario, d = challenge(sc?.id);
  if (!sc || !d || sc.status !== 'active') return null;
  return <section className="esc-desafio"><h2>{d.title}</h2><p>Hasta el {plazo(d.deadline)}</p><Goals s={s} /><Button size="s" onClick={() => navigate('desafios', d.id)}>Ver las medallas</Button></section>;
}

export default function Escritorio() {
  const s = useGame();
  return s.manager.unemployed ? <SinEquipo s={s} /> : <ConEquipo s={s} />;
}
function ConEquipo({ s }: { s: GameState }) {
  const all = attention(s), now = roundNow(s), last = done(s), lead = all[0] && all[0].weight >= 55 ? all[0] : null, rest = all.filter((a) => a !== lead).slice(0, 5);
  const fresh = !lead && !now && !!last && diffDays(last.dates[1], s.date) <= 3;
  return (
    <Screen className="esc">
      <div className="esc-cuerpo">
        <div className="esc-col">
          <section className="esc-hoy">{lead ? <Lead key={lead.key} a={lead} s={s} /> : now ? <AtTrack gp={now.gp} /> : fresh ? <JustRaced s={s} /> : <Calm s={s} />}</section>
          {fresh && <LastRace s={s} bare />}
          {rest.length > 0 && <section className="esc-lista"><h2>{lead ? 'También te espera' : 'Para adelantar'}</h2>{rest.map((a) => <LinkRow key={a.key} icon={a.icon} title={a.title} sub={a.why} right={a.right} tone={a.tone} to={a.to} />)}</section>}
          {!fresh && <LastRace s={s} />}
        </div>
        <div className="esc-col esc-der"><NextGp s={s} /><Challenge s={s} /><Cambios s={s} title /><Ahead s={s} /></div>
      </div>
      <CarState s={s} />
      <Headlines s={s} />
    </Screen>
  );
}
