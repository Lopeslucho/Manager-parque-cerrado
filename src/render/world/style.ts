/** Carácter visual de cada circuito: pianos, pintura, pasto, asfalto, barreras y alrededores. Colores mirados en transmisiones y fotos recientes; lo que no se encontró va con el valor general. */
export interface TrackStyle {
  /** colores del piano, en orden, y largo de cada bloque en m */ kerb: string[]; kerbLen: number;
  /** franjas pintadas en la escapatoria de asfalto, desde el borde */ paint: string[];
  /** tinte del pasto y sequedad 0-1 */ grass: string; dry: number;
  /** suelo sin pasto (desierto o ciudad) */ bare: 'no' | 'arena' | 'ciudad';
  /** claridad del asfalto, 1 = normal */ asphalt: number;
  barrier: 'guardrail' | 'muro'; /** color del muro o de la valla */ wall: string;
  /** carteles: colores de fondo */ ads: string[];
  /** torres de iluminación de carrera */ flood: boolean;
  /** resplandor de ciudad 0-1 */ glow: number;
  trees: ('hoja' | 'conifera' | 'palmera' | 'pino')[];
  /** bruma habitual 1-4 */ haze: number;
  /** color de las veredas y de la raya central de las calles de alrededor */ acera?: string; raya?: string;
}
const G: TrackStyle = { kerb: ['#b8211c', '#e4e2dc'], kerbLen: 1.6, paint: [], grass: '#6d8a3a', dry: 0.15, bare: 'no', asphalt: 1, barrier: 'guardrail', wall: '#c9cbcb', ads: ['#1d2f55', '#f2f2ee', '#8d1f22', '#0f5b4d', '#d8a21b', '#23262a'], flood: false, glow: 0.15, trees: ['hoja'], haze: 1.3 };
const S = (o: Partial<TrackStyle>): TrackStyle => ({ ...G, ...o });
const CITY: Partial<TrackStyle> = { barrier: 'muro', bare: 'ciudad', glow: 0.8 };
export const STYLES: Record<string, TrackStyle> = {
  monza: S({ kerb: ['#b51f1c', '#e6e4de', '#1c7a3c', '#e6e4de'], paint: ['#1c6e3b', '#d9d8d2', '#b2201e'], grass: '#718c3c', dry: 0.2, haze: 1.9 }),
  spa: S({ kerb: ['#b7201d', '#e2b51e'], paint: ['#b32220', '#d8ab22'], grass: '#5c7d35', dry: 0.05, trees: ['conifera', 'conifera', 'hoja'], haze: 1.5 }),
  monaco: S({ ...CITY, kerb: ['#b9211e', '#e8e6e1'], wall: '#d4d6d6', trees: ['palmera', 'hoja'], haze: 1.3, acera: '#c4b49d' }),
  silverstone: S({ kerb: ['#b61f1c', '#e4e2dd', '#21457f', '#e4e2dd'], paint: ['#24477f', '#dcdbd6', '#b2211f'], grass: '#6a8b3b', haze: 1.4 }),
  suzuka: S({ kerb: ['#b7201d', '#e5e3de'], paint: ['#1d6a3a', '#e0dfda'], grass: '#64853a', trees: ['hoja', 'conifera'], haze: 1.6 }),
  'red-bull-ring': S({ kerb: ['#b7201d', '#e5e3de'], paint: ['#b6241f', '#e2e0da'], grass: '#5f8f35', dry: 0, trees: ['conifera', 'hoja'], haze: 1.2 }),
  zandvoort: S({ kerb: ['#b7201d', '#e5e3de', '#28508c', '#e5e3de'], grass: '#7c8a4a', dry: 0.45, trees: ['pino'], haze: 1.4 }),
  barcelona: S({ kerb: ['#b7201d', '#e2b51e'], paint: ['#b32220', '#d8ab22'], grass: '#86894a', dry: 0.5, trees: ['pino', 'hoja'], haze: 1.6 }),
  hungaroring: S({ kerb: ['#b7201d', '#e5e3de', '#1f7440', '#e5e3de'], paint: ['#1f6e3e', '#dcdbd6'], grass: '#7b8a40', dry: 0.35, haze: 1.7 }),
  imola: S({ kerb: ['#b51f1c', '#e6e4de'], paint: ['#1c6e3b', '#d9d8d2', '#b2201e'], grass: '#6b8a3a', haze: 1.6 }),
  interlagos: S({ kerb: ['#1f7a3e', '#e0b51f'], paint: ['#1e6f3b', '#d9ad20'], grass: '#5f8a35', dry: 0.1, trees: ['hoja', 'palmera'], haze: 1.6, raya: '#cf9a1d' }),
  cota: S({ kerb: ['#b7201d', '#e5e3de', '#234b8f', '#e5e3de'], paint: ['#b3221f', '#e1dfda', '#21468a', '#e1dfda'], grass: '#8a8c4c', dry: 0.5, haze: 1.3, raya: '#cf9a1d' }),
  mexico: S({ kerb: ['#b7201d', '#e5e3de', '#1e7a41', '#e5e3de'], paint: ['#1d6f3c', '#dedcd7', '#b2211f'], grass: '#7a8b42', dry: 0.35, haze: 2.3, raya: '#cf9a1d' }),
  montreal: S({ kerb: ['#b7201d', '#e5e3de'], grass: '#648a38', barrier: 'muro', haze: 1.2, raya: '#cf9a1d' }),
  'albert-park': S({ kerb: ['#b7201d', '#e5e3de'], paint: ['#2a5796', '#e0dfda'], grass: '#7c8d45', dry: 0.3, barrier: 'muro', haze: 1.2 }),
  shanghai: S({ kerb: ['#b7201d', '#e5e3de'], paint: ['#b2211f', '#e0b421'], grass: '#6d8a42', haze: 2.8 }),
  madring: S({ ...CITY, kerb: ['#b7201d', '#e2b51e'], paint: ['#b32220', '#d8ab22'], grass: '#8d8b52', dry: 0.6, bare: 'no', trees: ['pino', 'hoja'], haze: 1.5, acera: '#b3aca2' }),
  miami: S({ ...CITY, bare: 'no', kerb: ['#d9447c', '#e9e7e2', '#1fa3a8', '#e9e7e2'], paint: ['#1f8fa3', '#e6e4df', '#d6477a'], grass: '#6f8c40', trees: ['palmera'], wall: '#dfe3e3', haze: 1.4, acera: '#c9c3b7', raya: '#cf9a1d' }),
  baku: S({ ...CITY, kerb: ['#b7201d', '#e5e3de'], haze: 1.7, acera: '#c6b89c' }),
  'las-vegas': S({ ...CITY, kerb: ['#b7201d', '#e5e3de'], flood: true, glow: 1.4, trees: ['palmera'], haze: 1.1, acera: '#b9b0a2', raya: '#cf9a1d' }),
  singapore: S({ ...CITY, kerb: ['#b7201d', '#e5e3de'], flood: true, glow: 1.2, trees: ['palmera', 'hoja'], grass: '#5b8235', haze: 2.2, acera: '#aba69c' }),
  jeddah: S({ ...CITY, kerb: ['#1c7c41', '#e5e3de'], paint: ['#1c7440', '#dfddd8'], flood: true, glow: 0.9, trees: ['palmera'], haze: 2.2, acera: '#cbbd9e' }),
  bahrain: S({ kerb: ['#b7201d', '#e5e3de'], paint: ['#b2211f', '#e0ded9'], bare: 'arena', grass: '#9c8a5c', dry: 1, asphalt: 1.25, flood: true, glow: 0.35, trees: ['palmera'], haze: 2.4 }),
  lusail: S({ kerb: ['#7a1c3c', '#e5e3de'], paint: ['#6f1b39', '#dfddd8'], bare: 'arena', grass: '#5f8a3a', dry: 0.3, flood: true, glow: 0.4, trees: ['palmera'], haze: 2.2 }),
  'yas-marina': S({ kerb: ['#2459a6', '#e5e3de'], paint: ['#1f5fae', '#59a6d8', '#e0dfda'], bare: 'arena', grass: '#7f8c4c', dry: 0.4, flood: true, glow: 0.7, trees: ['palmera'], haze: 2.4 }),
};
export const styleOf = (id: string, street?: boolean): TrackStyle => STYLES[id] ?? (street ? S(CITY) : G);
