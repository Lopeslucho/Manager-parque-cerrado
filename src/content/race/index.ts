/**
 * Relato y radio de carrera. Lo usa `ui/screens/carrera/{textos,relato}.ts`, que arma los hechos con los datos del motor
 * (src/core/engine/EVENTOS.md) y elige con `Memoria`: la variante menos dicha hoy entre las que son ciertas en ese momento.
 *   pista.ts      relator: pases, tiempos, errores, choques, abandonos, final
 *   radio.ts      ingeniero y piloto ante un suceso propio; DEVOLUCION = lo que siente el piloto en las prácticas
 *   relato.ts     lo que se dicen vuelta a vuelta, y al cruzar la meta
 *   decisiones.ts la pregunta de cada decisión en vivo
 *   direccion.ts  dirección de carrera (fórmulas fijas) y el muro
 * Hechos y condiciones: `textos.ts › hechos` y `relato.ts › situacion`. Las frases sin grabar están en docs/progreso/audio-frases.md.
 */
import type { BancoCarrera } from './_kit';
import { DECISIONES } from './decisiones';
import { DIRECCION, MURO } from './direccion';
import { PISTA } from './pista';
import { DEVOLUCION, RADIO } from './radio';
import { RELATO } from './relato';

export { fija, Memoria, type BancoCarrera, type Grupo, type VozR } from './_kit';
export { DECISIONES, DEVOLUCION, DIRECCION, MURO, PISTA, RADIO, RELATO };
/** todos los grupos con prefijo, para pruebas e índice */
export const BANCOS: Record<string, BancoCarrera> = { pista: PISTA, radio: RADIO, relato: RELATO, direccion: DIRECCION, muro: MURO, prueba: DEVOLUCION };
export * from './hechos';
export { nombreCurva } from './curvas';
