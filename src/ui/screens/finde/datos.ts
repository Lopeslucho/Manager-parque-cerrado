/** Lecturas y textos del fin de semana. */
import { useEffect, useState } from 'react';
import type { GameState, PlanTrigger, RoundState, SessionKey, SessionSim, StrategyPlan, WeatherForecast, WeatherPoint } from '@core/types';
import { api } from '@app/api';
import { game } from '@app/store';
import { loadTrack } from '@app/tracks';
import { cargarMotor } from '../carrera/sesion';

export type Solapa = 'previa' | 'puesta' | 'plan' | 'jefe' | 'parrilla' | 'papeles' | 'informe';
export const rondaDe = (s: GameState): RoundState | undefined => s.season.rounds.find((r) => r.round === s.weekend?.round);
export const esFP = (k: SessionKey): boolean => k.startsWith('FP');
export const pilotoDe = (s: GameState, i: 0 | 1): string => { const id = s.teams[s.playerTeam]!.cars[i].driverId; return (id && s.drivers[id]?.last) || `Auto ${i + 1}`; };

/** Lo que el muro calcula antes de salir: pronóstico y planes. Se arma sobre una copia: consultar no cambia la partida. */
export interface Consulta { sim: SessionSim; pronostico: WeatherForecast; ahora: WeatherPoint; vueltas: number; inicio: number; planes: [StrategyPlan[], StrategyPlan[]] }
const memo = new Map<string, Promise<Consulta>>();
export function useConsulta(s: GameState, k: SessionKey, marca = ''): Consulta | null | 'falla' {
  const r = rondaDe(s), llave = `${s.seed}|${s.year}|${r?.round}|${k}|${s.weekend?.done.length}|${marca}`, [c, set] = useState<Consulta | null | 'falla'>(null);
  useEffect(() => {
    let vive = true; set(null); if (!r) return;
    let p = memo.get(llave);
    if (!p) {
      p = (async () => {
        const [geom, motor] = await Promise.all([loadTrack(r.circuit), cargarMotor()]); await new Promise((f) => setTimeout(f, 30));
        const cfg = api.buildSession(structuredClone(game()), k, geom), sim = motor.createSession(cfg), f = sim.frame(), mios = cfg.entries.filter((e) => e.isPlayer);
        const de = (i: 0 | 1): StrategyPlan[] => { const e = mios.find((x) => x.idx % 2 === i); return k === 'RACE' && e ? sim.strategies(e.idx).slice(0, 5) : []; };
        return { sim, pronostico: sim.forecast(), ahora: { ...f.weather }, vueltas: cfg.laps ?? 0, inicio: cfg.startLocalMin ?? 0, planes: [de(0), de(1)] };
      })();
      if (memo.size > 6) memo.clear(); memo.set(llave, p); p.catch(() => memo.delete(llave));
    }
    p.then((x) => { if (vive) set(x); }).catch((e) => { console.error('consulta del fin de semana:', e); if (vive) set('falla'); });
    return () => { vive = false; };
  }, [llave]); // eslint-disable-line react-hooks/exhaustive-deps
  return c;
}

// ───────────── Plan del domingo ─────────────
export type Cuando = PlanTrigger['when'];
export const SI_PASA: { when: Cuando; titulo: string; ayuda: string; opciones: { id: string; texto: string }[]; tramo: (n: number, p: StrategyPlan | null) => [number, number] }[] = [
  { when: 'sc', titulo: 'Sale el Safety Car', ayuda: 'Parar cuesta la mitad, pero los de atrás pueden seguir de largo y quedar adelante.', opciones: [{ id: 'box', texto: 'Entramos' }, { id: 'stay', texto: 'Seguimos en pista' }], tramo: (n, p) => [Math.max(6, (p?.stints[0]?.endLap ?? n * 0.4) - Math.round(n * 0.16)), Math.round(n * 0.8)] },
  { when: 'vsc', titulo: 'Safety Car virtual', ayuda: 'Ahorra menos que el de verdad y suele terminar antes de que llegues a boxes.', opciones: [{ id: 'box', texto: 'Entramos' }, { id: 'stay', texto: 'Seguimos en pista' }], tramo: (n, p) => [Math.max(8, (p?.stints[0]?.endLap ?? n * 0.4) - Math.round(n * 0.1)), Math.round(n * 0.75)] },
  { when: 'rain', titulo: 'Empieza a llover', ayuda: 'El primero que cambia gana mucho si llueve en serio, y pierde una parada si no.', opciones: [{ id: 'inters', texto: 'Intermedios enseguida' }, { id: 'stay', texto: 'Aguantamos una vuelta' }], tramo: (n) => [1, n - 3] },
  { when: 'rivalPits', titulo: 'Para antes el que pelea con vos', ayuda: 'Cubrir es entrar en la vuelta siguiente para no perderle el puesto.', opciones: [{ id: 'box', texto: 'Cubrimos' }, { id: 'extend', texto: 'Estiramos' }, { id: 'stay', texto: 'Ni lo miramos' }], tramo: (n, p) => [Math.max(5, (p?.stints[0]?.endLap ?? n * 0.4) - 8), Math.min(n - 5, (p?.stints[0]?.endLap ?? n * 0.4) + 6)] },
  { when: 'mateFaster', titulo: 'El compañero viene más rápido', ayuda: 'Una orden cumplida gana tiempo hoy y se paga en confianza después.', opciones: [{ id: 'swap', texto: 'Pedimos el cambio' }, { id: 'free', texto: 'Que lo resuelvan en pista' }, { id: 'holdPos', texto: 'Que nadie ataque' }], tramo: (n) => [5, n - 4] },
  { when: 'tyreCliff', titulo: 'La goma se cae antes', ayuda: 'Si se cae diez vueltas antes de lo previsto, el plan ya no sirve.', opciones: [{ id: 'box', texto: 'Paramos ya' }, { id: 'replan', texto: 'Cambiamos el plan' }], tramo: (n) => [6, n - 6] },
];

// ───────────── Papeles de la FIA ─────────────
const FALTA: Record<string, string> = { trackLimits: 'por exceder los límites de pista', causingCollision: 'por causar una colisión', unsafeRelease: 'por salir de boxes sin seguridad', pitSpeed: 'por exceder la velocidad en boxes', jumpStart: 'por adelantarse en la largada', forcing: 'por sacar a otro auto de la pista', leavingTrack: 'por ganar ventaja fuera de la pista', impeding: 'por molestar a otro auto', ignoringFlags: 'por no respetar una bandera', scDelta: 'por no respetar el tiempo detrás del Safety Car' };
const falta = (c: unknown): string => { const k = String(c ?? '').replace(/^.*\./, ''); return FALTA[k] ?? (k && /\s/.test(k) ? `por ${k}` : 'por una infracción en carrera'); };
export function papel(key: string, v: Record<string, string | number>): { titulo: string; de: string; cuerpo: string; grave?: boolean } {
  const COM = 'Los comisarios deportivos', TEC = 'El delegado técnico', a = `el auto de ${v.piloto} (${v.equipo})`;
  switch (key.replace('doc.', '')) {
    case 'provisional': return { titulo: 'Clasificación provisional de la carrera', de: COM, cuerpo: `Se publica el orden de llegada del ${v.gp}. Vale hasta que termine la verificación técnica y venzan los plazos de protesta.` };
    case 'penalty': return { titulo: `Sanción para ${v.piloto}`, de: COM, cuerpo: `${v.n} segundos a ${v.piloto} (${v.equipo}), ${falta(v.causa)}. Se suman a su tiempo de carrera.` };
    case 'gridPenalty': return { titulo: `Sanción de grilla para ${v.piloto}`, de: COM, cuerpo: `${v.piloto} (${v.equipo}) pierde ${v.n} ${Number(v.n) === 1 ? 'puesto' : 'puestos'} en la grilla de la próxima fecha, ${falta(v.causa)}.` };
    case 'fine': return { titulo: `Multa para ${v.equipo}`, de: COM, cuerpo: `${Number(v.n).toLocaleString('es-AR')} euros para ${v.equipo}, ${falta(v.causa)}.` };
    case 'scrutineering': return { titulo: 'Verificación técnica posterior a la carrera', de: TEC, cuerpo: `Se revisaron ${v.n} autos: ${v.autos}. Se midieron el peso, la plancha y la muestra de combustible.` };
    case 'summonsPlank': return { titulo: `Citación: ${v.equipo}`, de: COM, cuerpo: `Se cita a un representante de ${v.equipo}. La plancha de ${a} midió menos que el mínimo.`, grave: true };
    case 'summonsFuel': return { titulo: `Citación: ${v.equipo}`, de: COM, cuerpo: `Se cita a un representante de ${v.equipo}. No se pudo sacar un litro de combustible de ${a}.`, grave: true };
    case 'dsqPlank': return { titulo: `${v.piloto}, excluido`, de: COM, cuerpo: `La plancha de ${a} midió ${v.mm} mm en un punto. El mínimo es 9 mm. Queda fuera de la clasificación.`, grave: true };
    case 'dsqFuel': return { titulo: `${v.piloto}, excluido`, de: COM, cuerpo: `${String(a).charAt(0).toUpperCase()}${a.slice(1)} no entregó la muestra de un litro que pide el reglamento. Queda fuera de la clasificación.`, grave: true };
    case 'final': return { titulo: 'Clasificación definitiva', de: COM, cuerpo: `Queda firme el resultado del ${v.gp}.` };
    default: return { titulo: 'Comunicado', de: COM, cuerpo: '' };
  }
}

// ───────────── Novedades de la parrilla ─────────────
const NOVEDAD: Record<string, string> = { circuit: 'Específica de este circuito', reliability: 'Confiabilidad', weight: 'Menos peso', wake: 'Mejor para seguir a otro auto', tyres: 'Cuida más las gomas', cooling: 'Refrigeración', load: 'Más carga', localLoad: 'Más carga', drag: 'Menos resistencia', flow: 'Ordena el aire hacia atrás', balance: 'Balance', efficiency: 'Más carga sin perder punta' };
export const novedad = (k: string): string => NOVEDAD[k.replace(/^upd\./, '')] ?? 'Rendimiento';

export const ACTIVIDAD: Record<string, { nombre: string; icono: 'pista' | 'gente' | 'casco' | 'cafe' | 'socios' | 'piloto' | 'muro' }> = { trackWalk: { nombre: 'Caminar la pista', icono: 'pista' }, fridayTalk: { nombre: 'Hablarle a todo el equipo', icono: 'gente' }, f2Garage: { nombre: 'Ir al garaje del juvenil', icono: 'casco' }, rivalBoss: { nombre: 'Café con otro jefe', icono: 'cafe' }, partnersNight: { nombre: 'Cena con los socios', icono: 'socios' }, driverTime: { nombre: 'Media hora con un piloto', icono: 'piloto' }, wallHour: { nombre: 'Una hora escuchando el muro', icono: 'muro' } };
