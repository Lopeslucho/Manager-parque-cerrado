/** Desafíos: doce situaciones armadas, con objetivo, plazo y medalla. */
import { useEffect, useMemo, useState } from 'react';
import { TEAM_BY_ID } from '@core/data';
import { defaultDelegation, defaultSettings } from '@core/mgmt/defaults';
import { SCENARIOS, type ScenarioDef } from '@core/mgmt/scenarios';
import type { GameSettings } from '@core/types';
import { api, hasApi, loadApi } from '@app/api';
import { usePrefs } from '@app/prefs';
import { navigate } from '@app/router';
import { openGame, saveNow, useApp } from '@app/store';
import { applyTheme, Button, CarImage, cx, Field, Icono, Notice, PersonAvatar, Screen, Segmented, sfx, TeamMark, TextInput, useMobile } from '@ui/kit';
import { LEVELS } from '../nueva/data';
import { challenge, Goals, MEDAL, MedalMark, medalsOf, plazo, span } from './metas';
import { outside } from '../../shell/Outside';
import './desafios.css';

const HARD = ['', 'Accesible', 'Exigente', 'Muy difícil'] as const;
const Pips = ({ n }: { n: number }) => <span className="dsf-dif" aria-label={`Dificultad: ${HARD[n]!.toLowerCase()}`}>{[1, 2, 3].map((i) => <i key={i} className={cx(i <= n && 'es-on')} />)}</span>;

function Start({ d }: { d: ScenarioDef }) {
  const { me, set } = usePrefs(), playing = useApp((x) => x.game), [name, setName] = useState(me?.name ?? playing?.manager.name ?? ''), [level, setLevel] = useState<GameSettings['difficulty']>('exigente'), [busy, setBusy] = useState(false), [error, setError] = useState(''), t = TEAM_BY_ID[d.team]!;
  const who = { name: name.trim(), nat: me?.nat ?? 'AR', avatar: me?.avatar ?? 'jefe-1', background: me?.background ?? ('engineer' as const) };
  const go = async (): Promise<void> => {
    setBusy(true); setError('');
    try {
      if (!(await loadApi()) || !hasApi('newGame')) throw new Error('No se pudo cargar el juego. Recargá la página y probá otra vez.');
      const g = api.newGame({ mode: 'scenario', scenarioId: d.id, team: d.team, seed: Math.floor(Math.random() * 2 ** 31), saveName: d.title, createdOn: new Date().toISOString().slice(0, 10), manager: who, settings: { ...defaultSettings(), difficulty: level, rookieHelp: false, delegate: defaultDelegation(false) } });
      set({ me: who }); await saveNow(); sfx('signature'); openGame(g);
    } catch (e) { console.error(e); setError(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  return (
    <form className="dsf-empezar" onSubmit={(e) => { e.preventDefault(); if (who.name.length > 1 && !busy) void go(); }}>
      <Field label="Tu nombre">{(id) => <div className="dsf-nombre"><PersonAvatar name={who.avatar} colors={t.colors} size={44} /><TextInput id={id} value={name} onChange={setName} maxLength={32} autoComplete="off" placeholder="Nombre y apellido" /></div>}</Field>
      <Field label="Rivales"><Segmented label="Dificultad de los rivales" value={level} onChange={setLevel} options={LEVELS.map((l) => ({ value: l.id, label: l.name }))} /></Field>
      <div className="dsf-ir"><Button kind="primary" size="l" onClick={() => void go()} disabled={busy || who.name.length < 2} why={who.name.length < 2 ? 'Escribí tu nombre: así te va a llamar la prensa' : undefined} iconEnd="adelante">{busy ? 'Armando la partida' : `Empezar con ${t.name}`}</Button>{d.newTeam && <Button size="l" onClick={() => navigate('nueva', d.id)}>Jugarlo con un equipo propio</Button>}</div>
      <p className="u-3">{playing ? `Tu partida con ${playing.teams[playing.playerTeam]!.name} queda guardada. ` : ''}La medalla no depende de la dificultad.</p>
      {error && <Notice tone="bad">{error}</Notice>}
    </form>
  );
}
function Detail({ d }: { d: ScenarioDef }) {
  const t = TEAM_BY_ID[d.team]!, won = usePrefs((p) => p.medals[d.id]);
  return (
    <article className="dsf-det">
      <div className="dsf-auto"><CarImage key={t.id} team={t} studio /></div>
      <header><p>{t.name}, {span(d)}. Vence el {plazo(d.deadline)}.</p><h1>{d.title}</h1><p className="dsf-bajada">{d.brief}</p></header>
      <div className="dsf-dos">
        <section><h2>Qué te piden</h2><ul className="dsf-pide">{d.goals.map((g) => <li key={g.key}><Icono n="bandera" size={18} />{g.text}</li>)}</ul></section>
        <section><h2>Medallas</h2><ul className="dsf-med">{medalsOf(d).map((x) => <li key={x.m} className={cx(won === x.m && 'es-tuya')}><MedalMark m={x.m} size={20} /><b>{MEDAL[x.m]}</b><span>{x.text}{won === x.m && <em> (la tenés)</em>}</span></li>)}</ul></section>
      </div>
      <Start d={d} />
    </article>
  );
}
function Running() {
  const s = useApp((x) => x.game), d = challenge(s?.scenario?.id), sc = s?.scenario;
  if (!s || !sc || !d) return null;
  return (
    <section className="dsf-curso"><div><h2>{sc.status === 'active' ? `Estás jugando: ${d.title}` : sc.status === 'won' ? `Cumpliste: ${d.title}` : `No se dio: ${d.title}`}</h2><p>{sc.status === 'active' ? `Tenés hasta el ${plazo(d.deadline)}.` : sc.status === 'won' ? `Medalla de ${MEDAL[sc.medal ?? 'bronze'].toLowerCase()}.` : 'La partida sigue si querés seguir.'}</p><Button onClick={() => navigate('escritorio')} iconEnd="adelante">Seguir jugando</Button></div><Goals s={s} /></section>
  );
}

function Desafios({ param }: { param?: string }) {
  const mobile = useMobile(), medals = usePrefs((p) => p.medals), list = useMemo(() => [...SCENARIOS].sort((a, b) => a.difficulty - b.difficulty || a.deadline.localeCompare(b.deadline)), []);
  const d = challenge(param) ?? (mobile ? undefined : (list.find((x) => !medals[x.id]) ?? list[0])), n = Object.keys(medals).filter((k) => challenge(k)).length;
  useEffect(() => { void loadApi(); return () => { const g = useApp.getState().game; applyTheme(g ? g.teams[g.playerTeam]!.colors : null); }; }, []);
  useEffect(() => { if (d) applyTheme(TEAM_BY_ID[d.team]!.colors); if (mobile) scrollTo(0, 0); }, [d?.id]);
  if (mobile && d) return <Screen className="dsf-uno"><button type="button" className="dsf-volver" onClick={() => navigate('desafios')}><Icono n="atras" size={18} />Todos los desafíos</button><Detail key={d.id} d={d} /></Screen>;
  return (
    <Screen className="dsf" title="Desafíos" lead={`${SCENARIOS.length} situaciones armadas con equipos reales. ${n ? `Tenés ${n === 1 ? 'una medalla' : `${n} medallas`}.` : 'Un objetivo, un plazo y una medalla.'}`}>
      <Running />
      <div className="dsf-cuerpo">
        <ol className="dsf-lista">{list.map((x) => <li key={x.id}><button type="button" aria-current={x === d ? 'true' : undefined} onClick={() => { sfx('tab'); navigate('desafios', x.id, { replace: !mobile && !!param }); }}><TeamMark team={TEAM_BY_ID[x.team]!} size={34} /><span><b>{x.title}</b><small>{TEAM_BY_ID[x.team]!.name}, {span(x)}</small></span><Pips n={x.difficulty} /><MedalMark m={medals[x.id]} size={18} /></button></li>)}</ol>
        {d && !mobile && <Detail key={d.id} d={d} />}
      </div>
    </Screen>
  );
}
export default outside(Desafios, true);
