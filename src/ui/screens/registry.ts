/**
 * Registro de pantallas. Cada pantalla vive en su carpeta: src/ui/screens/<id>/index.tsx con `export default function X({ param })`.
 * Para hacer la tuya, reemplazá el index.tsx de tu carpeta: no hace falta tocar este archivo.
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { GameState } from '@core/types';
import type { IconName } from '@ui/kit/icons';

export type AreaId = 'hoy' | 'auto' | 'gente' | 'negocio' | 'paddock' | 'temporada';
export interface ScreenProps { /** lo que viene después de la barra en #pantalla/param */ param?: string }
export interface ScreenDef {
  id: string; title: string; icon: IconName; area?: AreaId; /** palabras para el buscador */ find?: string;
  /** no necesita partida abierta */ outside?: boolean; /** 'full': sin riel ni barras (carrera en vivo, menú) */ frame?: 'normal' | 'full';
  /** número en el menú; 0 = nada */ badge?: (s: GameState) => number;
}
export const AREAS: { id: AreaId; title: string; icon: IconName }[] = [
  { id: 'hoy', title: 'Hoy', icon: 'tablero' }, { id: 'auto', title: 'Auto', icon: 'auto' }, { id: 'gente', title: 'Gente', icon: 'gente' },
  { id: 'negocio', title: 'Negocio', icon: 'finanzas' }, { id: 'paddock', title: 'Paddock', icon: 'fia' }, { id: 'temporada', title: 'Temporada', icon: 'trofeo' },
];
const pend = (s: GameState): number => s.inbox.reduce((n, i) => n + (i.choices?.length && !i.chosen ? 1 : i.read || i.fromRole === 'Parte semanal' || i.from === 'Tu cuaderno' ? 0 : 1), 0); // los partes de lo delegado no piden atención
export const SCREENS: ScreenDef[] = [
  { id: 'escritorio', title: 'Escritorio', icon: 'tablero', area: 'hoy', find: 'inicio hoy principal' },
  { id: 'correo', title: 'Correo', icon: 'correo', area: 'hoy', find: 'mensajes decisiones bandeja', badge: pend },
  { id: 'agenda', title: 'Agenda', icon: 'agenda', area: 'hoy', find: 'semana reuniones tiempo' },
  { id: 'calendario', title: 'Calendario', icon: 'dias', area: 'hoy', find: 'fechas circuitos gran premio' },
  { id: 'cuaderno', title: 'Cuaderno', icon: 'lista', area: 'hoy', find: 'decisiones promesas compromisos resultado', badge: (s) => s.decisions?.filter((d) => d.actual !== undefined && !d.reviewed).length ?? 0 },
  { id: 'auto', title: 'El auto', icon: 'auto', area: 'auto', find: 'rendimiento piezas montadas repuestos' },
  { id: 'desarrollo', title: 'Desarrollo', icon: 'tunel', area: 'auto', find: 'proyectos tunel cfd aerodinamica concepto' },
  { id: 'fabrica', title: 'Fábrica', icon: 'fabrica', area: 'auto', find: 'fabricar instalaciones obras taller' },
  { id: 'motor', title: 'Motor', icon: 'motor', area: 'auto', find: 'unidad de potencia motorista elementos sancion' },
  { id: 'pilotos', title: 'Pilotos', icon: 'casco', area: 'gente', find: 'contrato moral titulares reserva' },
  { id: 'mercado', title: 'Mercado', icon: 'mercado', area: 'gente', find: 'fichajes ojeadores asientos silly season', badge: (s) => s.market.negotiations.filter((n) => n.status === 'open' && n.team === s.playerTeam && !n.replyOn).length },
  { id: 'personal', title: 'Personal', icon: 'personal', area: 'gente', find: 'ingenieros director tecnico staff' },
  { id: 'academia', title: 'Academia', icon: 'academia', area: 'gente', find: 'juveniles f2 f3 formula 2' },
  { id: 'boxes', title: 'Boxes', icon: 'gato', area: 'gente', find: 'paradas mecanicos pit stop entrenamiento' },
  { id: 'finanzas', title: 'Finanzas', icon: 'finanzas', area: 'negocio', find: 'caja tope de gastos presupuesto prestamo' },
  { id: 'patrocinadores', title: 'Patrocinadores', icon: 'acuerdo', area: 'negocio', find: 'sponsors ofertas marcas', badge: (s) => s.teams[s.playerTeam]!.finance.offers.length },
  { id: 'directorio', title: 'Directorio', icon: 'directorio', area: 'negocio', find: 'dueño objetivos confianza despido' },
  { id: 'prensa', title: 'Prensa', icon: 'prensa', area: 'paddock', find: 'noticias conferencia entrevistas', badge: (s) => (s.press && !s.press.done ? 1 : 0) },
  { id: 'politica', title: 'Política', icon: 'politica', area: 'paddock', find: 'fia votacion reglamento protesta directiva', badge: (s) => s.politics.proposals.filter((p) => p.status === 'open' && !p.playerVote).length },
  { id: 'rivales', title: 'Rivales', icon: 'rivales', area: 'paddock', find: 'equipos auditoria parrilla espionaje' },
  { id: 'clasificacion', title: 'Clasificación', icon: 'clasificacion', area: 'temporada', find: 'campeonato puntos resultados tabla' },
  { id: 'historia', title: 'Historia', icon: 'historia', area: 'temporada', find: 'records palmares temporadas suerte' },
  { id: 'documental', title: 'Documental', icon: 'estrella', area: 'temporada', find: 'resumen del año momentos' },
  { id: 'logros', title: 'Logros', icon: 'medalla', area: 'temporada', find: 'trofeos vitrina' },
  { id: 'finde', title: 'Fin de semana', icon: 'bandera', find: 'practicas clasificacion estrategia puesta a punto gran premio' },
  { id: 'carrera', title: 'Carrera en vivo', icon: 'semaforo', frame: 'full' },
  { id: 'opciones', title: 'Opciones', icon: 'opciones', outside: true, find: 'ajustes graficos audio accesibilidad guardar' },
  { id: 'cargar', title: 'Partidas guardadas', icon: 'abrir', outside: true, find: 'cargar guardar exportar importar' },
  { id: 'titulo', title: 'Parque Cerrado', icon: 'casa', outside: true, frame: 'full' },
  { id: 'nueva', title: 'Nueva partida', icon: 'sumar', outside: true, frame: 'full' },
  { id: 'desafios', title: 'Desafíos', icon: 'cronometro', outside: true, frame: 'full' },
  { id: 'creditos', title: 'Créditos', icon: 'info', outside: true, frame: 'full' },
];
export const screenDef = (id: string): ScreenDef | undefined => SCREENS.find((s) => s.id === id);
export const areaScreens = (a: AreaId): ScreenDef[] => SCREENS.filter((s) => s.area === a);

if (import.meta.env.DEV) SCREENS.push({ id: 'muestrario', title: 'Muestrario', icon: 'info' });
const files = import.meta.glob<{ default: ComponentType<ScreenProps> }>(['./*/index.tsx', '!./muestrario/index.tsx']);
if (import.meta.env.DEV) files['./muestrario/index.tsx'] = () => import('./muestrario/index');
const made = new Map<string, LazyExoticComponent<ComponentType<ScreenProps>>>();
export const screenComponent = (id: string): LazyExoticComponent<ComponentType<ScreenProps>> | null => {
  const f = files[`./${id}/index.tsx`];
  if (!f) return null;
  let c = made.get(id);
  if (!c) { c = lazy(f); made.set(id, c); }
  return c;
};
/** baja el código de una pantalla antes de entrar (al pasar el mouse por el menú) */
export const warmScreen = (id: string): void => { void files[`./${id}/index.tsx`]?.().catch(() => undefined); };
