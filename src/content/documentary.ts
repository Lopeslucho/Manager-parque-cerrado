/**
 * Escenas del documental del año (M12). `MOMENTS[clave][0]` pisa el relato de world/documentary.ts; el título lo pone ese archivo.
 * Tono de voz en off: presente, un hecho y un detalle que se pueda filmar.
 */
import type { TextBank } from './types';

export const MOMENTS: TextBank = {
  'mom.admin': ['Los administradores entran a la sede un lunes, con credenciales de visita. Preguntan cuánto vale cada máquina.'],
  'mom.capBreach': ['La FIA cierra las cuentas de {anio}: el equipo se pasó del tope. La multa es de {monto}, y la lee en voz alta Graciela, la de finanzas.'],
  'mom.newOwner': ['Cambia el dueño: ahora es {comprador}. En la recepción alguien descuelga los retratos viejos.'],
  'mom.podiumGuest': ['Al podio del {gp} sube {staff}. No sabía dónde poner las manos hasta que le dieron el trofeo.'],
  'mom.ruleBroken': ['Habían firmado una regla en febrero: {regla}. Ese día no se cumplió, y los dos lados del box se enteraron por la radio.'],
  'mom.firstWin': ['{piloto} gana el {gp}. Es la primera del equipo con vos al mando y en el muro nadie se acuerda de sacarse los auriculares.'],
  'mom.zero': ['{gp}: dos autos en la grilla, ninguno en la meta. Los mecánicos guardan las gomas sin usar.'],
  'mom.clash': ['{piloto} y {companero} se tocan en el {gp}. La repetición pasa seis veces antes de que alguien baje el volumen.'],
  'mom.driverSacked': ['{piloto} se lleva el casco, los guantes y una foto de la puerta de la heladera. La decisión fue tuya.'],
  'mom.staffGone': ['{staff} ({rol}) deja el equipo. El café de la despedida dura veinte minutos.'],
  'mom.ultimatum': ['El directorio pone un número, {n}, y una fecha, el {gp}. Lo dicen de pie, sin sentarse.'],
};
