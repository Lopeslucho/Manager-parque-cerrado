/** Descripción visual de cada auto. La arma quien crea la sesión a partir de Team + Driver. */
export interface TeamColors { primary: string; secondary: string; accent: string; text: string }
export type PaintFinish = 'gloss' | 'satin' | 'matte' | 'metallic';
export interface CarVisual {
  idx: number;
  teamId: string;
  /** orden del garaje, 0..n-1. Si falta, se asigna por aparición del equipo */
  garage?: number;
  teamName: string;
  colors: TeamColors;
  livery: string;
  finish?: PaintFinish;
  number: number;
  code: string;
  driverName?: string;
  helmet: [string, string, string];
  puId?: string;
  /** segundo auto del equipo: T-cam amarilla */
  second?: boolean;
  isPlayer?: boolean;
  /** patrocinadores vigentes, del principal al menor; se pintan como leyendas propias (sin logos reales) */
  sponsors?: string[];
}
/** baja = celular; ultra = PC con placa dedicada */
export type Quality = 'baja' | 'media' | 'alta' | 'ultra';
