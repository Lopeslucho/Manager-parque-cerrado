/**
 * Lo que el ingeniero y el piloto se dicen vuelta a vuelta, sacado de lo que está pasando de verdad: a quién alcanza, quién lo persigue,
 * cuánto queda, qué goma tiene el otro. Una frase por vuelta y por auto como mucho, y callan cuando no hay nada que decir.
 */
import type { SessionFrame } from '@core/types/session';
import { pelea, quedan } from './duelo';
import type { Vivo } from './sesion';
import { gomas, n1, vueltas, type Linea } from './textos';

interface Memoria { lap: number; dicho: Record<string, number>; hablo: number; boxAd: number; boxAt: number }
const NUMERO = ['', 'Última vuelta', 'Quedan dos', 'Quedan tres', 'Quedan cuatro', 'Quedan cinco'];
export class Relato {
  private m = new Map<number, Memoria>(); private n = 0;
  constructor(private v: Vivo, private decir: (l: Linea) => void) {}
  /** elige una variante sin repetir la última; no usa azar para que una carrera retomada diga lo mismo */
  private una(x: readonly string[]): string { return x[(this.n * 7 + 3) % x.length]!; }
  paso(f: SessionFrame): void {
    if (f.phase !== 'running') return;
    for (const i of this.v.mios) {
      const c = f.cars[i]!; let m = this.m.get(i); if (!m) this.m.set(i, (m = { lap: c.lap, dicho: {}, hablo: 0, boxAd: -1, boxAt: -1 }));
      if (c.status !== 'track') { m.lap = c.lap; continue; } if (c.lap === m.lap) continue; m.lap = c.lap; if (f.flag !== 'green' || c.lap < 3) continue;
      const x = this.elige(f, i, m); if (!x) continue; m.dicho[x.k] = c.lap; m.hablo = c.lap; this.n++;
      this.decir({ id: 7e6 + this.n, t: f.t, lap: f.lap, voz: x.voz ?? 'ingeniero', texto: x.t, car: i, peso: 2, ...(x.tono ? { tono: x.tono } : {}) });
    }
  }
  private elige(f: SessionFrame, i: number, m: Memoria): { k: string; t: string; voz?: Linea['voz']; tono?: Linea['tono'] } | null {
    const v = this.v, c = f.cars[i]!, q = quedan(f), hace = (k: string): number => c.lap - (m.dicho[k] ?? -99), o = v.orden, k = o.indexOf(i), ad = o[k - 1], at = o[k + 1];
    const A = ad === undefined ? null : pelea(v, f, ad, i), D = at === undefined ? null : pelea(v, f, i, at), na = ad === undefined ? '' : v.apellido(ad), nd = at === undefined ? '' : v.apellido(at);
    const propio = ad !== undefined && v.esMio.has(ad), propioD = at !== undefined && v.esMio.has(at), gA = A ? n1(A.gap) : '', gD = D ? n1(D.gap) : '';
    const viejo = ad === undefined ? 0 : f.cars[ad]!.tyre.age - c.tyre.age;
    // el final: cuenta regresiva con lo que hay en juego
    if (q <= 5 && q >= 2 && hace(`q${q}`) > 90 && (q !== 4)) {
      const n = NUMERO[q]!;
      if (A && A.gap <= 1.2 && !propio) return { k: `q${q}`, tono: 'bien', t: this.una([`${n}. ${na} a ${gA}. Es ahora, dale.`, `${n}. Lo tenés ahí, a ${gA}. Guardá batería para la recta y tirate.`, `${n}. ${na} está a ${gA}${viejo > 5 ? ` y su goma tiene ${viejo} vueltas más` : ''}. Vamos por él.`]) };
      if (D && D.gap <= 1.2 && !propioD) return { k: `q${q}`, tono: 'ojo', t: this.una([`${n}. ${nd} a ${gD} atrás. Tapá el interior.`, `${n}. Aguantalo. ${nd} está a ${gD}.`, `${n}. ${nd} te respira en la nuca, ${gD}. Batería en la salida de las lentas.`]) };
      if (A?.llega && !propio) return { k: `q${q}`, tono: 'bien', t: `${n}. ${na} a ${gA}: llegás en ${vueltas(A.faltan!)}. No aflojes.` };
      if (D?.llega && !propioD) return { k: `q${q}`, tono: 'ojo', t: `${n}. ${nd} llega en ${vueltas(D.faltan!)}. Necesito dos vueltas perfectas.` };
      if (q !== 5 && q !== 2) return null;
      if ((A && propio && A.gap <= 2) || (D && propioD && D.gap <= 2)) return { k: `q${q}`, t: `${n}. Tenés a tu compañero a ${A && propio && A.gap <= 2 ? gA : gD}. Entre ustedes, sin riesgos.` };
      if (D && D.gap <= 3) return { k: `q${q}`, t: this.una([`${n}. ${nd} a ${gD} atrás. Mantené este ritmo y no llega.`, `${n}. ${gD} con ${nd}. No le regales nada.`]) };
      if (A && A.gap <= 3) return { k: `q${q}`, t: this.una([`${n}. ${na} a ${gA}. Si se equivoca, tenés que estar ahí.`, `${n}. Dame todo lo que quede: ${na} a ${gA}.`]) };
      return { k: `q${q}`, t: this.una([`${n}. Estás solo, ${c.pos}.º. Traelo a casa.`, `${n}. Sin riesgos: ${c.pos}.º está bien.`, `${n}. Cuidá el auto y evitá los pianos.`]) };
    }
    // los de al lado pararon
    if (ad !== undefined && !propio && f.cars[ad]!.status.startsWith('pit') && m.boxAd !== ad) { m.boxAd = ad; const ya = c.stops > f.cars[ad]!.stops - (f.cars[ad]!.status === 'pitExit' ? 1 : 0); if (ya || hace('boxAd') < 3) return ya && hace('boxGana') > 4 ? { k: 'boxGana', tono: 'bien', t: this.una([`${na} entró a boxes: le ganás el puesto.`, `Paró ${na}. Ese puesto es nuestro.`]) } : null; return { k: 'boxAd', t: this.una([`${na} entró a boxes. Pista libre: dame todo en esta vuelta.`, `Para ${na}. Empujá ahora, que se define acá.`, `${na} a boxes. Necesito dos vueltas fuertes.`]) }; }
    if (at !== undefined && !propioD && f.cars[at]!.status.startsWith('pit') && m.boxAt !== at) { m.boxAt = at; if (c.stops > f.cars[at]!.stops || hace('boxAt') < 5) return null; return { k: 'boxAt', tono: 'ojo', t: this.una([`Paró ${nd}. Va a venir fuerte con goma nueva.`, `${nd} entró a boxes para pasarnos ahí. Estamos mirando.`]) }; }
    if (c.lap - m.hablo < 2) return null;
    // la persecución
    if (A && !propio && A.gap <= 1 && hace('tiro') > 7) return { k: 'tiro', tono: 'bien', t: this.una([`Estás a ${gA} de ${na}. Tenés el modo adelantamiento.`, `${na} a tiro, ${gA}.${viejo > 5 ? ` Su goma tiene ${viejo} vueltas más.` : ' Elegí bien dónde.'}`, `Menos de un segundo con ${na}. Presionalo, que se equivoque.`]) };
    if (D && !propioD && D.gap <= 1 && hace('atras') > 7) return { k: 'atras', tono: 'ojo', t: this.una([`${nd} está a ${gD}. Tiene el modo adelantamiento.`, `Defendé: ${nd} a ${gD}.`, `${nd} encima, ${gD}. Cuidá la salida de la última curva.`]) };
    if (A?.llega && !propio && A.faltan! > 0 && A.faltan! <= 6 && hace('caza') > 4) return { k: 'caza', tono: 'bien', t: this.una([`${na} a ${gA}. Le sacás ${n1(-A.ritmo!, 2)} por vuelta.`, `Vas a alcanzar a ${na} en ${vueltas(A.faltan!)}. Buen ritmo.`, `${gA} con ${na} y bajando. Seguí así.`]) };
    if (D?.llega && !propioD && D.faltan! > 0 && D.faltan! <= 5 && hace('viene') > 4) return { k: 'viene', tono: 'ojo', t: this.una([`${nd} viene más rápido: ${gD}, y baja ${n1(-D.ritmo!, 2)} por vuelta.`, `Ojo atrás: ${nd} te alcanza en ${vueltas(D.faltan!)}.`, `${nd} a ${gD}. Necesitamos dos décimas más.`]) };
    // lo que siente el piloto
    const cae = v.muro.get(i)?.tyreCliffLap ?? 0; if (cae && cae - c.lap <= 4 && c.tyre.age > 6 && hace('goma') > 12) return { k: 'goma', voz: 'piloto', tono: 'ojo', t: cae - c.lap <= 1 ? this.una(['Las gomas están al límite. Así no puedo seguir mucho más.', 'No me queda goma. Paremos ya.']) : this.una(['Se me empiezan a ir las de atrás.', 'Pierdo agarre a la salida de las curvas. ¿Cuánto falta para parar?', 'La delantera izquierda ya no responde igual.']) };
    if (A && !propio && A.gap <= 1.6 && A.ritmo !== null && Math.abs(A.ritmo) < 0.12 && A.historia.length > 4 && A.historia.slice(-5).every((x) => x < 2) && hace('sucio') > 14) return { k: 'sucio', voz: 'piloto', t: this.una([`No puedo seguir a ${na} tan de cerca. Se me calientan las gomas.`, `Soy más rápido, pero no tengo por dónde pasar.`, `Me estoy comiendo todo el aire de ${na}. Hagan algo con la estrategia.`]) };
    if (hace('info') > 9 && c.lap - m.hablo > 5) {
      const plan = v.proxima(i), base = `${c.pos}.º.${A ? ` ${na} a ${gA}` : ad === undefined ? ' Adelante no hay nadie' : ''}${D ? `${A || ad === undefined ? ',' : ''} ${nd} a ${gD} atrás` : ''}${A || D || ad === undefined ? '.' : ' Estás solo.'}`;
      return { k: 'info', t: `${base} ${plan ? (plan.lap - c.lap <= 6 && plan.lap > c.lap ? `Pensamos parar en ${vueltas(plan.lap - c.lap)}, por ${gomas(plan.kind)}.` : 'Seguimos con el plan.') : 'Con esta goma, hasta el final.'}` };
    }
    return null;
  }
}
