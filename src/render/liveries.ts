/** Decoraciones disponibles. Sin three: lo puede importar la interfaz. Los ids coinciden con public/liveries/index.json. */
export interface LiveryInfo { id: string; name: string }
export const LIVERIES: LiveryInfo[] = [
  { id: 'flecha', name: 'Flecha' },
  { id: 'franjas', name: 'Franjas' },
  { id: 'corte', name: 'Corte diagonal' },
  { id: 'clasica', name: 'Clásica' },
  { id: 'ola', name: 'Ola' },
  { id: 'bloques', name: 'Bloques' },
  { id: 'lomo', name: 'Lomo' },
  { id: 'filo', name: 'Filo' },
];
