/** Íconos: base lucide a trazo 1,75 y propios de F1 en la misma grilla de 24. Uso: <Icono n="aleron" />. */
import {
  Activity, ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUp, ArrowUpDown, Banknote, BatteryCharging, Bell, Binoculars, BriefcaseBusiness, Building2, Calendar, CalendarClock, CalendarDays, Check, ChevronDown,
  ChevronLeft, ChevronRight, ChevronsRight, ChevronUp, CircleQuestionMark, ClipboardList, Clock, Cloud, CloudRain, CloudSun, Cog, Construction, Copy, Cpu, Database, Download, Droplets, Ellipsis, Eye, Factory, FastForward, Flag, FlagTriangleRight, FlaskConical, FolderOpen, Gauge, Gavel,
  GraduationCap, Hammer, Handshake, Heart, History, House, Info, Keyboard, Landmark, LayoutDashboard, ListOrdered, Lock, LogOut, Mail, MailOpen, MapPin, Medal, Megaphone, Menu, MessageSquare, Mic, Minus, Monitor, Moon, Newspaper, Pause, PersonStanding,
  Pencil, Pin, Play, Plus, Radio, RotateCcw, Save, Scale, Search, Settings, Shield, SlidersHorizontal, Star, Sun, Swords, Thermometer, Timer, Trash2, TrendingDown, TrendingUp, TriangleAlert, Trophy, Upload, User, UserPlus, UserSearch, Users, UsersRound, Volume2, VolumeX, Vote, Wallet, Wind, Wrench, X, Zap,
} from 'lucide-react';
import type { ComponentType, ReactNode, SVGProps } from 'react';

type P = { size?: number; className?: string; title?: string };
const own = (d: ReactNode) => function Propio({ size = 20, className, ...r }: P & SVGProps<SVGSVGElement>) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={className} {...r}>{d}</svg>;
};

const ICONS = {
  // propios
  auto: own(<><circle cx="6" cy="16" r="2.75" /><circle cx="18" cy="16" r="2.75" /><path d="M1.5 14.2 8 12.6l3-3.4h2.4l1.8 3 6 .9M9 16.4h6M20 7.5h2.8v4.8M20 9.5h2.8" /></>),
  aleron: own(<><path d="m10.2 4-1 9M13.8 4l1 9M10.2 4c.5-.9 3.1-.9 3.6 0M2.5 13.5h19M3 17c3.5 1 14.5 1 18 0M2.5 11v8.500M21.5 11v8.5" /></>),
  aleronTrasero: own(<path d="M4 4v14M20 4v14M4 6.500c4 1.2 12 1.2 16 0M4 10.500h16M10 10.500V20M14 10.500V20M7.5 20h9" />),
  piso: own(<path d="M10 2.500h4l.7 5L19 10v8.500L17 21.500H7L5 18.500V10l4.3-2.500zM12 8v13.500M5 13.500h3M16 13.500h3" />),
  pontones: own(<path d="M2.5 17V9.500L8 7h9l4.5 5.500V17zM5 11h4v3.500H5zM13 10.500h3M13 13h4.5" />),
  suspension: own(<><rect x="2.5" y="4.5" width="5.5" height="15" rx="1.5" /><path d="m8 8 12 2.500M8 16l12-2.500M8 9.500l12 8M20 7v12" /></>),
  freno: own(<><circle cx="10.5" cy="13.5" r="7.5" /><circle cx="10.5" cy="13.5" r="2.5" /><path d="M14 2.800a11 11 0 0 1 7.2 7.200l-3.9 1.300M14 2.800l-1 3.6" /></>),
  caja: own(<path d="M3 8h6l3-2.500h6V9l3 1v5l-3 1v3H9l-2-2H3zM12 9v7M15.5 9v7" />),
  chasis: own(<path d="m1.5 15.5 5-3 5-1L13.5 6h2.300l1.7 5 5 1v4.500H5zM11.5 11.500h3" />),
  motor: own(<path d="M6 11h12v7H6zM8.2 11 6 4.500h4l1.2 6.500M15.8 11 18 4.500h-4L12.8 11M2.5 13v3.500M21.5 13v3.500M2.5 14.800H6M18 14.800h3.500M9 18v2.500M15 18v2.5" />),
  tunel: own(<path d="M2 5c5 0 6 3.5 10 3.500S17 5 22 5M2 19c5 0 6-3.5 10-3.500S17 19 22 19M4 12h13M14 9.5 16.8 12 14 14.5" />),
  casco: own(<path d="M3.5 14.500A8.5 8.5 0 0 1 20.3 11l.7 4.500c.2 2-1 3.5-3 3.500h-4l-2-2.800H5.200a1.7 1.7 0 0 1-1.7-1.700ZM20.3 11h-7.600a1.9 1.9 0 0 0 0 3.800h8.2" />),
  semaforo: own(<><path d="M2.5 7h19v9h-19zM12 3v4" /><circle cx="6.5" cy="11.5" r="1.6" /><circle cx="12" cy="11.5" r="1.6" /><circle cx="17.5" cy="11.5" r="1.6" /></>),
  gato: own(<><path d="M2.5 19.500h11L20.5 5M18.5 4.200l4 1.700M5 19.500l6.5-7H16" /><circle cx="13.5" cy="19.5" r="1.8" /></>),
  neumatico: own(<><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.3" /><path d="M12 7v3.700M7.2 13.500l3.5-1.100M16.8 13.500l-3.5-1.1" /></>),
  volante: own(<><path d="M6 6.500h12a2 2 0 0 1 2 1.700l1.3 7a2.7 2.7 0 0 1-4.7 2.200L15 15.500H9l-1.6 1.900a2.7 2.7 0 0 1-4.7-2.200l1.3-7a2 2 0 0 1 2-1.700Z" /><path d="M9.2 9.200h5.600v3H9.200zM6.6 10.500h.01M17.4 10.500h.01" /></>),
  muro: own(<path d="M2.5 10h19M4.5 10V4.500H11V10M13 10V4.500h6.500V10M4 10v11M20 10v11M2.5 15.500h19" />),
  precinto: own(<path d="M2.5 7.500h8.500v9H2.500zM11 12h6M13 12v1.700M15 12v1.700M17 8.500h4.500v7H17zM5 10.500h3.500M5 13.500h2" />),
  parrilla: own(<path d="M3 8V4h6v4M15 11V7h6v4M3 16v-4h6v4M15 19v-4h6v4" />),
  pistola: own(<path d="M2.5 7H15l2.5 2v3H2.500zM5.5 12l-1 7.500h4.500L10 12M17.5 10.500h4M21.5 8.500v4" />),
  pizarra: own(<path d="M4.5 3h15v12.500h-15zM12 15.500V21.500M8 7h8M8 11h4.5" />),
  fia: own(<path d="M5 2.500h10l4 4v15H5zM15 2.500v4h4M8 11h8M8 14.500h8M8 18h4" />),
  // lucide
  actividad: Activity, abajo: ArrowDown, atras: ArrowLeft, cambiar: ArrowLeftRight, adelante: ArrowRight, arriba: ArrowUp, ordenar: ArrowUpDown, plata: Banknote, bateria: BatteryCharging, campana: Bell, ojeador: Binoculars, maletin: BriefcaseBusiness, sede: Building2, calendario: Calendar, agenda: CalendarClock, dias: CalendarDays,
  tilde: Check, chevAbajo: ChevronDown, chevIzq: ChevronLeft, chevDer: ChevronRight, avanzar: ChevronsRight, chevArriba: ChevronUp, ayuda: CircleQuestionMark, lista: ClipboardList, reloj: Clock, nube: Cloud, lluvia: CloudRain, nubeSol: CloudSun, engranaje: Cog, obra: Construction, copiar: Copy, chip: Cpu, datos: Database, descargar: Download, humedad: Droplets, mas: Ellipsis,
  ojo: Eye, fabrica: Factory, rapido: FastForward, bandera: Flag, meta: FlagTriangleRight, desarrollo: FlaskConical, abrir: FolderOpen, medidor: Gauge, martillo: Gavel, academia: GraduationCap, taller: Hammer, acuerdo: Handshake, corazon: Heart, historia: History, casa: House, info: Info, teclado: Keyboard, directorio: Landmark, tablero: LayoutDashboard, clasificacion: ListOrdered,
  candado: Lock, salir: LogOut, correo: Mail, correoAbierto: MailOpen, lugar: MapPin, medalla: Medal, megafono: Megaphone, menu: Menu, mensaje: MessageSquare, microfono: Mic, menos: Minus, monitor: Monitor, luna: Moon, prensa: Newspaper, pausa: Pause, accesibilidad: PersonStanding, editar: Pencil, fijar: Pin, play: Play, sumar: Plus, radio: Radio, repetir: RotateCcw, guardar: Save, balanza: Scale,
  buscar: Search, opciones: Settings, escudo: Shield, ajustes: SlidersHorizontal, estrella: Star, sol: Sun, rivales: Swords, temperatura: Thermometer, cronometro: Timer, borrar: Trash2, baja: TrendingDown, sube: TrendingUp, alerta: TriangleAlert, trofeo: Trophy, subir: Upload, persona: User, fichar: UserPlus, mercado: UserSearch, gente: Users, personal: UsersRound, sonido: Volume2, silencio: VolumeX, politica: Vote, finanzas: Wallet, viento: Wind,
  llave: Wrench, cerrar: X, rayo: Zap,
} satisfies Record<string, ComponentType<any>>;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];
export function Icono({ n, size = 20, className, title }: { n: IconName; size?: number; className?: string; title?: string }) {
  const C = ICONS[n] as ComponentType<any>;
  return <C size={size} strokeWidth={1.75} className={className} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} aria-label={title} focusable="false" />;
}
