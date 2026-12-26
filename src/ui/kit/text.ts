/** Puerta a los textos de src/content: tolera que un banco todavía no exista. */
import { causa } from './causas';
type Any = Record<string, unknown>;
const labelsMod = import.meta.glob<Any>('../../content/labels.ts', { eager: true });
const helpMod = import.meta.glob<Any>('../../content/help/index.ts', { eager: true });
const explainMod = import.meta.glob<Any>('../../content/explain.ts', { eager: true });
const first = (m: Record<string, Any>): Any => Object.values(m)[0] ?? {};
const L = (first(labelsMod).L ?? {}) as Record<string, Record<string, string>>;
const G = (first(helpMod).GLOSSARY ?? {}) as Record<string, unknown> | unknown[];

/** nombres base: si src/content/labels.ts trae el grupo, gana ese */
const BASE: Record<string, Record<string, string>> = {
  partType: { frontWing: 'Alerón delantero', rearWing: 'Alerón trasero', floor: 'Piso', sidepods: 'Pontones', suspension: 'Suspensión', brakes: 'Frenos', gearbox: 'Caja', chassis: 'Chasis' },
  facility: { windTunnel: 'Túnel de viento', cfd: 'Centro de cálculo', simulator: 'Simulador', factory: 'Taller', designOffice: 'Oficina técnica', pitTraining: 'Centro de paradas', academy: 'Academia', hq: 'Sede' },
  staffRole: { teamPrincipal: 'Jefatura de equipo', technicalDirector: 'Dirección técnica', headAero: 'Aerodinámica', chiefDesigner: 'Diseño', headPerformance: 'Rendimiento del auto', headStrategy: 'Estrategia', sportingDirector: 'Dirección deportiva', raceEngineer: 'Ingeniería de carrera', pitCrewChief: 'Jefatura de boxes', commercialDirector: 'Área comercial', academyDirector: 'Academia', scout: 'Ojeo', headPU: 'Motores' },
  inboxKind: { info: 'Fábrica', decision: 'Para decidir', report: 'Informes', offer: 'Ofertas', board: 'Directorio', fia: 'FIA', press: 'Prensa', staff: 'Personal', driver: 'Pilotos', sponsor: 'Patrocinadores', academy: 'Academia', result: 'Resultados' },
};
const human = (k: string): string => { const x = (k.split(/[.:]/).pop() ?? k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').toLocaleLowerCase('es'); return x.charAt(0).toLocaleUpperCase('es') + x.slice(1); };
/** nombre en español de un valor enumerado: label('partType', 'frontWing') → «Alerón delantero» */
export const label = (group: string, v: string): string => L[group]?.[v] ?? BASE[group]?.[v] ?? human(v);

/** texto de una clave con variables ({reason, messageKey, reasonKey, explanation…}); si es prosa, vuelve igual */
export const say = (key: string | undefined, vars: Record<string, string | number> = {}): string => {
  if (!key) return '';
  if (/\s/.test(key)) return key;
  const f = first(explainMod).explainKey as ((k: string, v: Any) => string) | undefined;
  if (f) { try { const r = f(key, vars); if (r && r !== key) return r; } catch { /* sigue */ } }
  return causa(key, vars) ?? human(key);
};

export interface Term { title: string; text: string; long?: string }
const PROPIOS: Record<string, Term> = {
  'tope-gastos': { title: 'Tope de gastos', text: 'Lo máximo que el equipo puede gastar en el año en todo lo que hace al rendimiento del auto. Quedan afuera los sueldos de los pilotos, los tres sueldos más altos y el marketing. Pasarse trae multa, menos túnel o puntos.' },
  atr: { title: 'Horas de túnel (ATR)', text: 'Cuánto podés usar el túnel de viento y la simulación de fluidos. Cuanto mejor terminaste, menos horas tenés: el campeón recibe el 70 % de la base y la cuota sube puesto a puesto.' },
  'parque-cerrado': { title: 'Parque cerrado', text: 'Desde que empieza la clasificación, el auto queda precintado: ya no se puede cambiar la puesta a punto sin largar desde boxes.' },
};
export const glossary = (key: string): Term | null => {
  const raw = (Array.isArray(G) ? G.find((x) => (x as Any).id === key || (x as Any).key === key) : G[key]) as Any | string | undefined;
  if (typeof raw === 'string') return { title: human(key), text: raw };
  if (raw) return { title: String(raw.title ?? raw.term ?? raw.name ?? human(key)), text: String(raw.short ?? raw.text ?? raw.body ?? raw.def ?? ''), long: raw.long || raw.body ? String(raw.long ?? raw.body) : undefined };
  return PROPIOS[key] ?? null;
};
export const glossaryKeys = (): string[] => [...new Set([...(Array.isArray(G) ? G.map((x) => String((x as Any).id ?? (x as Any).key)) : Object.keys(G)), ...Object.keys(PROPIOS)])];
/** consejo de la pantalla, si el banco lo trae */
export const screenTip = (id: string): string | null => {
  const t = (first(helpMod).SCREEN_TIPS as Any | undefined)?.[id];
  return typeof t === 'string' ? t : Array.isArray(t) ? String(typeof t[0] === 'string' ? t[0] : ((t[0] as Any)?.text ?? '')) || null : t && typeof t === 'object' ? String((t as Any).text ?? (t as Any).body ?? '') || null : null;
};
