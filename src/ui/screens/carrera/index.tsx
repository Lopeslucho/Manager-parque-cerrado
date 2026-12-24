/** Carrera en vivo: carga la sesión (o la retoma donde quedó), aplica el resultado y cuida la salida. El muro está en Muro.tsx. */
import { useEffect, useRef, useState } from 'react';
import type { GameState, SessionConfig, SessionKey, SessionSim } from '@core/types';
import { api } from '@app/api';
import { loadTrack } from '@app/assets';
import { blockLeaving, navigate } from '@app/router';
import { game, run, saveNow, useGame } from '@app/store';
import { ask, Button, EmptyState, Screen, TrackOutline } from '@ui/kit';
import { cargarMotor, CtxVivo, guardarVivo, leerVivo, Vivo, type GenteMuro } from './sesion';
import { claveDe, leerPrograma } from './programa';
import { SESION } from './textos';
import { Muro } from './Muro';
import './carrera.css';

type Clave = SessionKey | 'simulacro';
const VALIDAS = new Set(['FP1', 'FP2', 'FP3', 'Q', 'SQ', 'SPRINT', 'RACE', 'simulacro']);
const gente = (s: GameState): GenteMuro => {
  const t = s.teams[s.playerTeam]!, de = (rol: string): string[] => t.staff.map((id) => s.staff[id]).filter((p) => p?.role === rol).map((p) => p!.name), i = de('raceEngineer');
  return { estratega: de('headStrategy')[0] ?? 'El muro', ingenieros: [i[0] ?? 'Ingeniero de pista', i[1] ?? i[0] ?? 'Ingeniero de pista'] };
};
/** El núcleo pide «12 vueltas desde la 46»; el motor cuenta vueltas de carrera completa: sin esto largan pasados de vuelta. El tope de nafta se saca porque el motor lo aplica antes de descontar las 45 vueltas ya corridas. */
const ensayo = (c: SessionConfig): SessionConfig => { const d = c.drill?.startLap ?? 1, n = c.laps ?? 12; return n >= d ? c : { ...c, laps: d - 1 + n, rules: { ...c.rules, fuelMaxKg: 400 }, drill: { ...c.drill, forceScLap: d - 1 + (c.drill?.forceScLap ?? 5) } }; };
/** El simulacro promete un Safety Car y el motor todavía no lee `drill.forceScLap`: se busca una suerte que lo traiga entre la tercera y la octava vuelta. */
async function conSafety(c: SessionConfig, crear: (c: SessionConfig) => SessionSim, sigue: () => boolean): Promise<SessionConfig> {
  const d = c.drill?.startLap ?? 1;
  for (let k = 0; k < 14 && sigue(); k++) {
    const x = { ...c, seed: (c.seed + k * 7919) >>> 0 }, s = crear(structuredClone(x)); let sc = 0;
    while (!s.finished && s.frame().lap < d + 8 && !sc) { s.step(20); for (const e of s.drainEvents()) if (e.type === 'scStart') sc = Math.max(1, e.lap - d); }
    if (sc >= 2) return x; await new Promise((f) => setTimeout(f, 0));
  }
  return c;
}
/** Por qué no se puede entrar a esa sesión, o null si se puede */
const traba = (s: GameState, k: string): string | null => {
  if (!VALIDAS.has(k)) return 'Esa sesión no existe.'; if (k === 'simulacro') return null;
  if (!s.weekend) return 'Todavía no empezó ningún fin de semana de carrera.'; if (s.weekend.done.includes(k as SessionKey)) return `${SESION[k as Clave]}: ya se corrió.`;
  return s.weekend.nextSession === k ? null : `Antes va ${SESION[s.weekend.nextSession].toLowerCase()}.`;
};

export default function Carrera({ param }: { param?: string }) {
  const s = useGame(), clave = (param ?? s.weekend?.nextSession ?? '') as Clave, [vivo, setVivo] = useState<Vivo | null>(null), [error, setError] = useState<string | null>(null), [vez, setVez] = useState(0), abierta = useRef('');
  // terminada y aplicada, la pantalla sigue mostrando el final: la traba sólo vale para entrar
  const no = abierta.current === clave ? null : traba(s, clave);
  useEffect(() => {
    if (traba(game(), clave)) return; abierta.current = clave;
    let vive = true, v: Vivo | null = null; setError(null); setVivo(null);
    void (async () => {
      const g = game(), sim = clave === 'simulacro', ronda = sim && !g.weekend ? api.nextRound(g) : g.season.rounds.find((r) => r.round === g.weekend?.round);
      const [geom, motor] = await Promise.all([loadTrack(ronda?.circuit ?? 'bahrain'), cargarMotor()]); if (!vive) return;
      const cfg = sim ? await conSafety(ensayo(api.buildDrill(g, geom)), motor.createSession, () => vive) : api.buildSession(g, clave, geom), tr = g.weekend?.practiceGain.tyres ?? [0, 0];
      if (!vive) return;
      v = new Vivo(cfg, motor, g.teams, {
        clave, programa: clave.startsWith('FP') ? leerPrograma(claveDe(clave as SessionKey, !!ronda?.sprint), cfg.circuit.refPole * 1.07) : undefined, gp: ronda?.gpName ?? cfg.circuit.name, gente: gente(g), sabeGomas: [Math.min(1, tr[0] / 1.3), Math.min(1, tr[1] / 1.3)], pausaDecisiones: g.settings.difficulty === 'accesible' || g.settings.difficulty === 'realista', saved: sim ? undefined : leerVivo(g, clave),
        alTerminar: () => { const r = v!.final(); run((a, st) => { if (sim) a.countDrill(st); else { a.setLiveSave(st); const g2 = v!.garaje.getState(); if (v!.esPractica) for (const i of v!.mios) if (g2.tocada[i]) a.setSetup(st, (i % 2) as 0 | 1, g2.puesta[i]!); a.applySession(st, r); } }, { quiet: true }); void saveNow(); },
      });
      if (!vive) { v.dispose(); return; }
      if (import.meta.env.DEV) Object.assign(window, { vivo: v });
      setVivo(v);
    })().catch((e) => { console.error('sesión en vivo:', e); if (vive) setError(e instanceof Error && /tracks\//.test(e.message) ? 'No se pudo leer el circuito. Fijate la conexión y probá de nuevo.' : 'El motor de la sesión no pudo arrancar. Tu partida está a salvo.'); });
    return () => { vive = false; abierta.current = ''; v?.dispose(); };
  }, [clave, vez]);

  // salir a mitad de camino: guarda y pregunta una sola vez
  useEffect(() => {
    if (!vivo) return; let preguntando = false;
    const suelta = blockLeaving((a) => {
      if (vivo.sim.finished || vivo.sim.time < 1) return true; if (preguntando) return false;
      preguntando = true; vivo.loop.pause(); const sim = vivo.clave === 'simulacro';
      void ask({ title: sim ? '¿Cortás el simulacro?' : `¿Salís de ${vivo.esCarrera ? 'la carrera' : 'la sesión'}?`, body: sim ? 'No queda guardado. Podés repetirlo cuando quieras.' : 'Queda guardada en este punto y la retomás desde el fin de semana.', options: [{ id: 'no', label: 'Seguir acá', kind: 'secondary' }, { id: 'si', label: sim ? 'Cortar' : 'Guardar y salir', kind: 'primary' }] }).then((r) => {
        preguntando = false; if (r !== 'si') return; vivo.loop.pause(); guardarVivo(vivo); void saveNow(); navigate(a.screen, a.param, { force: true });
      });
      return false;
    });
    // guardado de fondo: cada 20 s de juego real y al esconder la pestaña
    const t = setInterval(() => { if (vivo.loop.ui.getState().playing) guardarVivo(vivo); }, 20_000), oculta = (): void => { if (document.hidden) { guardarVivo(vivo); void saveNow(); } };
    document.addEventListener('visibilitychange', oculta); addEventListener('pagehide', oculta);
    return () => { suelta(); clearInterval(t); document.removeEventListener('visibilitychange', oculta); removeEventListener('pagehide', oculta); };
  }, [vivo]);

  if (no || error) return (
    <Screen title={SESION[clave] ?? 'Sesión en vivo'}>
      <EmptyState icon="semaforo" title={error ?? no!} action={<div className="fila" style={{ gap: 8 }}>{error && <Button kind="primary" onClick={() => setVez(vez + 1)}>Probar de nuevo</Button>}<Button kind={error ? 'secondary' : 'primary'} onClick={() => navigate(s.weekend ? 'finde' : 'escritorio')}>{s.weekend ? 'Ir al fin de semana' : 'Volver al escritorio'}</Button></div>} />
    </Screen>
  );
  if (!vivo) return (
    <div className="car-carga" role="status">
      <TrackOutline id={s.season.rounds.find((r) => r.round === s.weekend?.round)?.circuit ?? api.nextRound(s)?.circuit ?? 'bahrain'} size={220} draw />
      <p>{clave === 'simulacro' ? 'Armando el simulacro' : `Preparando ${SESION[clave].toLowerCase()}`}</p>
    </div>
  );
  return <CtxVivo.Provider value={vivo}><Muro key={`${clave}${vez}`} /></CtxVivo.Provider>;
}
