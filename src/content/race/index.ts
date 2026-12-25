/**
 * Relato y radio de carrera. Lo usa `ui/screens/carrera/{textos,relato}.ts`, que arma los hechos con los datos del motor
 * (src/core/engine/EVENTOS.md) y elige con `Memoria`: la variante menos dicha hoy entre las que son ciertas en ese momento.
 *   pista.ts      relator: pases, tiempos, errores, choques, abandonos, final
 *   radio.ts      ingeniero y piloto ante un suceso propio; DEVOLUCION = lo que siente el piloto en las prácticas
 *   relato.ts     lo que se dicen vuelta a vuelta, y al cruzar la meta
 *   direccion.ts  dirección de carrera (fórmulas fijas) y el muro
 * Hechos y condiciones: `textos.ts › hechos` y `relato.ts › situacion`. Las frases sin grabar están en docs/progreso/audio-frases.md.
 */
import type { BancoCarrera } from './_kit';
import { DIRECCION, MURO } from './direccion';
import { PISTA } from './pista';
import { DEVOLUCION, RADIO } from './radio';
import { RELATO } from './relato';

export { fija, Memoria, type BancoCarrera, type Grupo, type VozR } from './_kit';
export { DEVOLUCION, DIRECCION, MURO, PISTA, RADIO, RELATO };
/** todos los grupos con prefijo, para pruebas e índice */
export const BANCOS: Record<string, BancoCarrera> = { pista: PISTA, radio: RADIO, relato: RELATO, direccion: DIRECCION, muro: MURO, prueba: DEVOLUCION };

/** Nombre de una curva con su artículo: «Copse», «la curva 11», «la S de Senna». Los nombres de personas y marcas se dicen por número. */
const POR_NUMERO = /^(Michael|Nelson|Lewis|Nigel|Jean|Ayrton|Niki|Jochen|Hans|Arie|Rob|Louis|Mois|Adri|Red Bull|Elf|Repsol|Renault|Seat|Würth|Banc|Europcar|New Holland|Norte$|Masters|Primera|Segunda)/;
export const nombreCurva = (n: number, name?: string): string => {
  if (!name || POR_NUMERO.test(name)) return `la curva ${n}`;
  if (/Parabolica/.test(name)) return 'la Parabólica'; if (name === 'Túnel') return 'el túnel'; if (/^Muro/.test(name)) return `el ${name}`;
  if (/^(Horquilla|Chicana)/.test(name)) return `la ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  return /^(S |Nueva|Variante|Curva|Subida|Descida|Junção|Ferradura)/.test(name) ? `la ${name}` : name;
};
