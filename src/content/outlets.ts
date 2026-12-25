/**
 * Medios ficticios. Cada uno tiene su manera de contar: conviene respetarla al escribir.
 * - vespertino: diario de papel, sobrio, trata de usted, busca el antecedente.
 * - chicana: portal de versiones, frases cortas, malicia sin insulto.
 * - carga: revista técnica, piezas y milímetros, desconfía de los adjetivos.
 * - horquilla: radio, oral, le habla al oyente.
 * - previa: agencia, seca, datos y nada más.
 * - tercera: análisis de estrategia y ritmo, le gustan las cuentas.
 * - balance: negocio del deporte, contratos y plata.
 * - escalon: F2, F3 y academias; escribe con cariño por los pibes.
 * - goma: cuenta de humor.
 * - cordolo, kurven, row, corde: medios de Italia, Alemania, Inglaterra y Francia, traducidos.
 */
export const OUTLETS = {
  vespertino: 'El Vespertino', chicana: 'Chicana', carga: 'Cuaderno de Carga', horquilla: 'Radio Horquilla', previa: 'Vuelta Previa', tercera: 'Tercera Cuerda', balance: 'Balance de Pista', escalon: 'El Escalón', goma: 'Goma Vieja',
  cordolo: 'Il Cordolo', kurven: 'Kurvenblatt', row: 'Paddock Row', corde: 'À la Corde', fia: 'Moderación de la FIA',
} as const;
export type Outlet = keyof typeof OUTLETS;
export const outletName = (o: Outlet): string => OUTLETS[o];
