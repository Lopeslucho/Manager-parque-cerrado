/**
 * Formato de las frases de carrera. Un grupo por suceso, una variante por renglón: `condición ~ texto` o sólo `texto`.
 * La condición usa los hechos de `textos.ts` (`punta`, `!mojado`, `dGoma>=6`), con la misma sintaxis que las preguntas de prensa.
 * Una variante sale sólo si se cumple su condición y están todas las variables que nombra: así ninguna frase dice algo que no pasó.
 * `dice`: frases grabadas (tools/audio/guion.json) que significan lo mismo; la prueba comprueba que la voz nunca diga otra cosa.
 */
import { cumple, pide } from '../press/_kit';
import { fill } from '../text';
import type { Vars } from '../types';

export type VozR = 'direccion' | 'ingeniero' | 'piloto' | 'muro' | 'pista';
export interface Frase { si: string; t: string }
export interface Grupo { voz: VozR; dice: string[]; frases: Frase[] }
export type BancoCarrera = Record<string, Grupo>;

const mk = (voz: VozR) => (dice: string, texto: string): Grupo => ({
  voz, dice: dice.split(' ').filter(Boolean),
  frases: texto.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => { const k = x.indexOf(' ~ '); return k < 0 ? { si: '', t: x } : { si: x.slice(0, k).trim(), t: x.slice(k + 3).trim() }; }),
});
/** relator, ingeniero, piloto, dirección de carrera y muro */
export const P = mk('pista'), I = mk('ingeniero'), D = mk('piloto'), C = mk('direccion'), W = mk('muro');

export const decible = (f: Frase, v: Vars): boolean => cumple(f.si, v) && pide(f.t).every((k) => v[k] !== undefined && v[k] !== '');
const mezcla = (x: string): number => { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return ((h ^ (h >>> 12)) >>> 0) / 4294967296; };

/** Qué se dijo en esta carrera. Sin azar: la misma carrera, retomada, sigue diciendo lo mismo. */
export class Memoria {
  private usos = new Map<string, number>(); private n = 0;
  constructor(private semilla: string, dichas: Iterable<string | undefined> = []) { for (const k of dichas) if (k) this.contar(k); }
  private contar(k: string): void { this.usos.set(k, (this.usos.get(k) ?? 0) + 1); this.n++; }
  /** La variante menos usada entre las que hoy son ciertas; a igual uso gana la que cuenta algo propio del momento. */
  elegir(clave: string, g: Grupo | undefined, v: Vars): { k: string; t: string } | null {
    if (!g) return null; let mejor = -1, nota = Infinity;
    g.frases.forEach((f, i) => { if (!decible(f, v)) return; const x = (this.usos.get(`${clave}#${i}`) ?? 0) - (f.si ? 0.55 : 0) + mezcla(`${this.semilla}|${clave}|${i}`) * 0.5; if (x < nota) { nota = x; mejor = i; } });
    if (mejor < 0) return null; const k = `${clave}#${mejor}`; this.contar(k); return { k, t: fill(g.frases[mejor]!.t, v) };
  }
}
/** Para textos que se redibujan (decisiones): siempre la misma variante para el mismo caso. */
export const fija = (l: readonly string[], caso: string, v: Vars): string => { const ok = l.map((t) => ({ si: '', t })).filter((f) => decible(f, v)); return ok.length ? fill(ok[Math.floor(mezcla(caso) * ok.length)]!.t, v) : ''; };
