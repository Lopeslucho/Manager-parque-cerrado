/** Lo que se compara antes de firmar. Todo sale de los datos de arranque de 2026. */
import { DRIVERS, PUS, REGS, TEAMS } from '@core/data';
import type { RawTeam } from '@core/types';

const wage = (id: string): number => DRIVERS.filter((d) => d.team === id && d.contract && d.contract.role !== 'reserve').reduce((a, d) => a + (d.contract?.salaryM ?? 0), 0);
export const pilots = (id: string): (typeof DRIVERS)[number][] => DRIVERS.filter((d) => d.team === id && d.series === 'F1' && d.contract?.role !== 'reserve').slice(0, 2);
const skill = (id: string): number => { const p = pilots(id); return p.length ? p.reduce((a, d) => a + d.attrs.racePace * 0.5 + d.attrs.pace * 0.5, 0) / p.length : 0; };
const house = (t: RawTeam): number => { const f = Object.values(t.facilities) as number[]; return f.reduce((a, b) => a + b, 0) / f.length; };
export const CRITERIA: { key: string; name: string; of: (t: RawTeam) => number }[] = [
  { key: 'car', name: 'Auto', of: (t) => -t.pace2026.startGapPct }, { key: 'drv', name: 'Pilotos', of: (t) => skill(t.id) }, { key: 'money', name: 'Presupuesto', of: (t) => t.budgetM }, { key: 'house', name: 'Fábrica', of: house }, { key: 'pit', name: 'Paradas', of: (t) => -t.pitStopAvg }, { key: 'name', name: 'Prestigio', of: (t) => t.reputation },
];
export const rankOf = (t: RawTeam, k: string): number => { const c = CRITERIA.find((x) => x.key === k)!; return 1 + TEAMS.filter((o) => c.of(o) > c.of(t) + 1e-9).length; };
/** la parrilla: por lo que el directorio espera de cada uno, y a igual expectativa por el auto */
export const GRID: RawTeam[] = [...TEAMS].sort((a, b) => a.boardExpectation - b.boardExpectation || a.pace2026.startGapPct - b.pace2026.startGapPct);
export const wages = wage;
export const puOf = (t: RawTeam): (typeof PUS)[number] | undefined => PUS.find((p) => p.id === t.pu);
export const CAP = REGS.seasons['2026']?.costCapM ?? 215;

/** qué clase de trabajo es, en una frase */
export const JOB: Record<string, string> = {
  mclaren: 'Defendés los dos títulos. Todo lo que no sea ganar va a parecer poco.', mercedes: 'Arrancás con el auto de referencia. El único rival que no podés culpar es tu otro piloto.', redbull: 'Primer año con motor hecho en casa. Si falla, no hay a quién llamar.',
  ferrari: 'Sin título de constructores desde 2008. Cada domingo es un plebiscito.', williams: 'Nueve títulos en la vitrina, ninguno desde 1997. Hay plan, hay motor Mercedes, falta tiempo.', racingbulls: 'El segundo equipo de la casa: formás pilotos y te los sacan cuando andan.',
  astonmartin: 'Fábrica nueva, túnel nuevo y Honda para vos solo. La plata está. El resultado todavía no.', haas: 'El plantel más chico de la parrilla. Acá nadie tiene un solo trabajo.', audi: 'Una marca enorme en su primer año. Motor propio y todo por aprender.',
  alpine: 'Último en 2025 y sin motor propio: ahora le compra a Mercedes. Desde acá sólo se sube.', cadillac: 'El equipo número once. Nadie espera puntos y todos te miran.',
};
/** cuánto le falta al auto para lo que piden: de ahí sale lo difícil */
export const pressure = (t: RawTeam): { text: string; level: 1 | 2 | 3 | 4 } => {
  const gap = rankOf(t, 'car') - t.boardExpectation, poor = rankOf(t, 'money') >= 9 ? 1 : 0, n = gap + poor;
  return n <= -2 ? { level: 1, text: 'Tranquilo: el auto da más de lo que te piden' } : n <= 0 ? { level: 2, text: 'Parejo: el auto está para lo que te piden' } : n <= 2 ? { level: 3, text: 'Cuesta arriba: te piden más de lo que da el auto' } : { level: 4, text: 'Muy difícil: te piden mucho más de lo que da el auto' };
};
export const CITIES: { city: string; country: string; nat: string; lat: number; lon: number }[] = [
  { city: 'Buenos Aires', country: 'Argentina', nat: 'AR', lat: -34.69, lon: -58.46 }, { city: 'Córdoba', country: 'Argentina', nat: 'AR', lat: -31.42, lon: -64.18 }, { city: 'San Pablo', country: 'Brasil', nat: 'BR', lat: -23.55, lon: -46.63 }, { city: 'Montevideo', country: 'Uruguay', nat: 'UY', lat: -34.9, lon: -56.16 }, { city: 'Santiago', country: 'Chile', nat: 'CL', lat: -33.45, lon: -70.67 }, { city: 'Ciudad de México', country: 'México', nat: 'MX', lat: 19.43, lon: -99.13 },
  { city: 'Banbury', country: 'Reino Unido', nat: 'GB', lat: 52.06, lon: -1.34 }, { city: 'Bicester', country: 'Reino Unido', nat: 'GB', lat: 51.9, lon: -1.15 }, { city: 'Módena', country: 'Italia', nat: 'IT', lat: 44.65, lon: 10.93 }, { city: 'Colonia', country: 'Alemania', nat: 'DE', lat: 50.94, lon: 6.96 }, { city: 'Magny-Cours', country: 'Francia', nat: 'FR', lat: 46.86, lon: 3.16 }, { city: 'Barcelona', country: 'España', nat: 'ES', lat: 41.39, lon: 2.17 }, { city: 'Charlotte', country: 'Estados Unidos', nat: 'US', lat: 35.23, lon: -80.84 }, { city: 'Gotemba', country: 'Japón', nat: 'JP', lat: 35.31, lon: 138.93 },
];
export const ORIGINS = [
  { id: 'engineer', name: 'Ingeniería', text: 'Venís de los planos. Leés un informe técnico sin que te lo traduzcan.', up: 'Técnica y estrategia', down: 'Prensa y política' },
  { id: 'exDriver', name: 'Pilotaje', text: 'Corriste. Los pilotos te creen, y los mecánicos también.', up: 'Motivación y prensa', down: 'Política' },
  { id: 'business', name: 'Negocios', text: 'Sabés cuánto vale un contrato antes de que lo impriman.', up: 'Negociación y política', down: 'Técnica' },
  { id: 'strategist', name: 'Estrategia', text: 'Años en el muro. Pensás en ventanas, no en vueltas.', up: 'Estrategia y técnica', down: 'Prensa' },
  { id: 'journalist', name: 'Periodismo', text: 'Conocés a todos en el paddock y todos saben que hablás.', up: 'Prensa y política', down: 'Técnica' },
] as const;
export const LEVELS = [
  { id: 'accesible', name: 'Accesible', rivals: 'Los rivales se equivocan seguido', info: 'Los informes traen rangos angostos', board: 'El directorio espera dos temporadas', live: 'La carrera se frena en cada decisión' },
  { id: 'realista', name: 'Realista', rivals: 'Los rivales deciden bien casi siempre', info: 'Los informes dudan un poco', board: 'El directorio te da una temporada', live: 'La carrera se frena en cada decisión' },
  { id: 'exigente', name: 'Exigente', rivals: 'Los rivales deciden como los mejores muros', info: 'Los rangos son anchos: hay que investigar', board: 'El directorio mira cada tercio del año', live: 'Las decisiones corren con el reloj de carrera' },
  { id: 'leyenda', name: 'Leyenda', rivals: 'Los rivales casi no fallan', info: 'Sabés poco y tarde, como en la vida real', board: 'El directorio pierde la paciencia rápido', live: 'Las decisiones corren con el reloj de carrera' },
] as const;
