/** Nueva partida: elegir la butaca, quién sos, cómo se juega y firmar. */
import { useEffect, useMemo, useState } from 'react';
import type { GameState, NewGameOptions } from '@core/types';
import { TEAM_BY_ID } from '@core/data';
import { defaultDelegation, defaultSettings } from '@core/mgmt/defaults';
import { scenarioById } from '@core/mgmt/scenarios';
import { fechaLarga } from '@core/util/dates';
import { dinero } from '@core/util/format';
import { api, hasApi, loadApi } from '@app/api';
import { music } from '@app/audio';
import { usePrefs } from '@app/prefs';
import { goBack } from '@app/router';
import { openGame, useApp } from '@app/store';
import { applyTheme, ask, Button, cx, DocPaper, Facts, Field, Flag, IconButton, Money, Notice, PersonAvatar, Prose, Seal, Select, sfx, Switch, TextInput, countryName } from '@ui/kit';
import { LEVELS, ORIGINS } from './data';
import { OwnTeam, ownReady, START_OWN, type Own } from './OwnTeam';
import { TeamStep } from './TeamStep';
import './nueva.css';

const STEPS = ['Equipo', 'Vos', 'Reglas', 'Firma'] as const;
const NATS = ['AR', 'BO', 'BR', 'CL', 'CO', 'CR', 'CU', 'DO', 'EC', 'ES', 'GT', 'HN', 'MX', 'NI', 'PA', 'PE', 'PY', 'SV', 'UY', 'VE', 'US', 'CA', 'GB', 'IE', 'IT', 'FR', 'DE', 'AT', 'CH', 'NL', 'BE', 'PT', 'MC', 'SE', 'FI', 'DK', 'NO', 'PL', 'CZ', 'HU', 'AU', 'NZ', 'JP', 'KR', 'CN', 'TH', 'IN', 'ZA', 'AE', 'SA', 'BH', 'QA'];
type Origin = (typeof ORIGINS)[number]['id'];
type Level = (typeof LEVELS)[number]['id'];

export default function Nueva({ param }: { param?: string }) {
  /** `param`: un equipo, o el desafío que se juega con equipo propio */
  const duel = param ? scenarioById(param) : undefined, me = usePrefs.getState().me;
  const [step, setStep] = useState(0), [team, setTeam] = useState<string>(duel ? 'propio' : param && TEAM_BY_ID[param] ? param : 'alpine'), [own, setOwn] = useState<Own>(START_OWN), mine = team === 'propio';
  const [name, setName] = useState(me?.name ?? ''), [nat, setNat] = useState(me?.nat ?? 'AR'), [origin, setOrigin] = useState<Origin>(me?.background ?? 'engineer'), [face, setFace] = useState(me?.avatar ?? 'jefe-1'), [level, setLevel] = useState<Level>('exigente'), [help, setHelp] = useState(true);
  const [draft, setDraft] = useState<GameState | null>(null), [error, setError] = useState(''), seed = useMemo(() => Math.floor(Math.random() * 2 ** 31), []);
  const raw = TEAM_BY_ID[team], colors = mine ? own.colors : raw!.colors;
  useEffect(() => { music('title'); void loadApi(); return () => { if (!useApp.getState().game) applyTheme(null); }; }, []);
  useEffect(() => applyTheme(colors), [colors.primary, colors.secondary, colors.accent]);
  useEffect(() => { document.querySelector('.nue-cuerpo')?.scrollTo(0, 0); }, [step]);

  const options = (): NewGameOptions => ({
    mode: mine ? (duel ? 'scenario' : 'newTeam') : 'career', ...(mine && duel ? { scenarioId: duel.id } : {}), seed, saveName: `${name.trim()} en ${mine ? own.name.trim() : raw!.name}`, createdOn: new Date().toISOString().slice(0, 10), manager: { name: name.trim(), nat, avatar: face, background: origin }, ...(mine ? {} : { team }),
    settings: { ...defaultSettings(), difficulty: level, rookieHelp: help, delegate: defaultDelegation(help) },
    ...(mine ? { newTeam: { name: own.name.trim(), fullName: own.fullName.trim() || `${own.name.trim()} Formula One Team`, shortCode: own.code.toUpperCase(), nat: own.base.nat, base: { city: own.base.city, country: own.base.country, lat: own.base.lat, lon: own.base.lon }, colors: own.colors, livery: own.livery, pu: own.pu, budget: own.budget, drivers: null, specialty: own.specialty } } : {}),
  });
  /** la partida se arma antes de firmar: el contrato muestra los números de verdad */
  const prepare = async (): Promise<boolean> => {
    setError(''); setDraft(null);
    if (!(await loadApi()) || !hasApi('newGame')) { setError('No se pudo cargar el juego. Recargá la página y probá otra vez.'); return true; }
    try { setDraft(api.newGame(options())); } catch (e) { setError(e instanceof Error ? e.message : String(e)); console.error(e); }
    return true;
  };
  const why = step === 0 && mine ? ownReady(own) : step === 1 && name.trim().length < 2 ? 'Escribí tu nombre: va en el contrato' : '';
  const next = async (): Promise<void> => { if (why) return; if (step === 2) { setStep(3); setTimeout(() => void prepare(), 60); } else setStep(step + 1); };
  const back = (): void => { sfx('back'); if (step === 0) goBack('titulo'); else setStep(step - 1); };
  const sign = async (): Promise<boolean> => {
    if (!draft) return false;
    usePrefs.getState().set({ me: { name: name.trim(), nat, avatar: face, background: origin } });
    setTimeout(async () => {
      const r = await ask({ title: 'Antes de la fábrica, ¿querés probar el muro?', body: 'Son las últimas doce vueltas de una carrera, con tus dos autos y un Safety Car por salir. Dura unos cinco minutos y no cuenta para la temporada.', options: [{ id: 'no', label: 'Ir a la fábrica' }, { id: 'si', label: 'Al muro', kind: 'primary' }] });
      openGame(draft, r === 'si' ? { go: 'carrera', param: 'simulacro' } : {});
    }, 1100);
    return true;
  };
  return (
    <main className="nue">
      <header className="nue-cab"><IconButton icon="atras" label={step ? 'Volver al paso anterior' : 'Volver al menú'} onClick={back} sound={null} /><ol aria-label="Pasos">{STEPS.map((t, i) => <li key={t} aria-current={i === step ? 'step' : undefined} className={cx(i < step && 'es-hecho')}><button type="button" disabled={i >= step} onClick={() => { sfx('tab'); setStep(i); }}>{t}</button></li>)}</ol>{duel && mine && <p className="nue-duelo">Desafío: {duel.title}</p>}</header>
      <div className={cx('nue-cuerpo', `nue-${step}`)}>
        {step === 0 && <TeamStep team={team} onPick={(id) => { sfx('tab'); setTeam(id); }}>{mine && <OwnTeam own={own} onChange={setOwn} />}</TeamStep>}
        {step === 1 && (
          <div className="nue-vos">
            <section className="nue-form">
              <h1>¿Quién toma el mando?</h1>
              <Field label="Nombre y apellido">{(id) => <TextInput id={id} value={name} onChange={setName} maxLength={32} autoComplete="off" placeholder="Como querés que te nombre la prensa" autoFocus />}</Field>
              <Field label="Nacionalidad"><Select label="Nacionalidad" block value={nat} onChange={setNat} options={NATS.map((c) => ({ value: c, label: countryName(c), lead: <Flag c={c} w={22} /> })).sort((a, b) => a.label.localeCompare(b.label, 'es'))} /></Field>
              <div><p className="campo-tit">Retrato</p><div className="nue-caras" role="radiogroup" aria-label="Retrato">{Array.from({ length: 8 }, (_, i) => `jefe-${i + 1}`).map((k) => <button key={k} type="button" role="radio" aria-checked={face === k} aria-label={`Retrato ${k.slice(5)}`} onClick={() => { sfx('tap'); setFace(k); }}><PersonAvatar name={k} colors={colors} size={62} /></button>)}</div></div>
            </section>
            <section><h2>De dónde venís</h2><div className="nue-origen" role="radiogroup" aria-label="De dónde venís">{ORIGINS.map((o) => <button key={o.id} type="button" role="radio" aria-checked={origin === o.id} onClick={() => { sfx('tap'); setOrigin(o.id); }}><b>{o.name}</b><span>{o.text}</span><small><em>Fuerte:</em> {o.up.toLowerCase()}</small><small><em>Flojo:</em> {o.down.toLowerCase()}</small></button>)}</div></section>
          </div>
        )}
        {step === 2 && (
          <div className="nue-reglas">
            <h1>¿Qué tan filoso querés el paddock?</h1>
            <p className="nue-baj">Nunca cambia el ritmo de los autos, el dinero ni las chances. Cambia cómo deciden los demás y cuánto tiempo tenés para decidir vos.</p>
            <div className="nue-niveles" role="radiogroup" aria-label="Dificultad">{LEVELS.map((l) => <button key={l.id} type="button" role="radio" aria-checked={level === l.id} onClick={() => { sfx('tap'); setLevel(l.id); }}><b>{l.name}</b><span>{l.rivals}.</span><span>{l.live}.</span></button>)}</div>
            <div className="nue-ayuda"><Switch checked={help} onChange={setHelp} label="Es mi primera vez" hint="Tu gente se ocupa de casi todo salvo del auto, los pilotos y la carrera. Cada área te la devuelven cuando la pidas, desde Opciones." /></div>
          </div>
        )}
        {step === 3 && (
          <div className="nue-firma">
            {error ? <Notice tone="bad" action={<Button size="s" onClick={() => setStep(mine ? 0 : 2)}>Volver a revisar</Button>}>{error}</Notice>
              : !draft ? <div className="cargando" role="status"><i /><span className="u-oculto">Redactando el contrato</span></div>
              : <DocPaper kind="contrato" from={draft.teams[draft.playerTeam]!.fullName} to={name.trim()} date={draft.date} title="Contrato de director de equipo" foot={<Seal id={draft.id} year={2026} label="Mantené para firmar" note="El precinto se cierra y arranca tu temporada." doneLabel="Firmado" onSeal={sign} />}>
                  <Prose text={`${draft.teams[draft.playerTeam]!.name} te pone al frente del equipo desde hoy. Respondés por la gente, el auto, la plata y los resultados.\n\nEl primer día el directorio te pasa las metas. Las podés aceptar o discutir.`} />
                  <Facts items={[['Sueldo', <Money key="s" m={draft.manager.salaryM} />, 'por año'], ['Hasta', `fin de ${draft.manager.contractUntil}`], ['Caja al asumir', dinero(draft.teams[draft.playerTeam]!.finance.cashM)], ['Tope de gastos', dinero(draft.teams[draft.playerTeam]!.finance.capLimitM), 'para lo que hace rápido al auto'], ['Primera carrera', draft.season.rounds[0]!.gpName, fechaLarga(draft.season.rounds[0]!.dates[1]).replace(/ de \d+$/, '')]]} />
                </DocPaper>}
          </div>
        )}
      </div>
      {step < 3 && <footer className="nue-pie"><p>{why || (step < 2 ? 'Juego de fans, no oficial. Lo que las personas reales dicen y hacen en tu partida es ficción.' : 'Lo podés cambiar cuando quieras desde Opciones.')}</p><Button kind="primary" size="l" iconEnd="adelante" disabled={!!why} why={why || undefined} onClick={() => void next()}>{step === 0 ? (mine ? `Fundar ${own.name.trim() || 'el equipo'}` : `Elegir ${raw!.name}`) : step === 1 ? 'Seguir' : 'Ver el contrato'}</Button></footer>}
    </main>
  );
}
