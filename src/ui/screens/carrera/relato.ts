/**
 * Lo que el ingeniero y el piloto se dicen vuelta a vuelta, sacado de lo que está pasando de verdad: a quién alcanza, quién lo persigue,
 * cuánto queda, qué goma tiene el otro, qué se juega en el campeonato, qué trae el radar. Una frase por vuelta y por auto como mucho, y callan
 * cuando no hay nada que decir. Acá se decide de qué hablar; las frases están en src/content/race/relato.ts.
 */
import type { CarFrame, SessionFrame } from '@core/types/session';
import { enJuego, hechos, lluviaCerca, nombreGoma, RELATO, suman } from '../../../content/race';
import { pelea, quedan, type Pelea } from './duelo';
import type { Vivo } from './sesion';
import { cron, gomas, n1, recuerdo, vueltas, type Linea } from './textos';

type Hechos = Record<string, string | number | undefined>;
interface Memoria { lap: number; dicho: Record<string, number>; hablo: number; boxAd: number; boxAt: number; ad: number; faltas: number; san: number }
interface Dicho { /** tema, para no volver sobre él enseguida */ k: string; /** grupo del banco */ g: string; h?: Hechos; tono?: Linea['tono'] }
const NUMERO = ['', 'Última vuelta', 'Quedan dos', 'Quedan tres', 'Quedan cuatro', 'Quedan cinco'];
const si = (x: unknown): 1 | undefined => (x ? 1 : undefined);

export class Relato {
  private m = new Map<number, Memoria>(); private n = -1; private bandera: SessionFrame['flag'] = 'green'; private entra = false; private cerro = false; private aviso: { g: string; t: number } | null = null;
  constructor(private v: Vivo, private decir: (l: Linea) => void) {}
  private memoria(c: CarFrame): Memoria { let m = this.m.get(c.idx); if (!m) this.m.set(c.idx, (m = { lap: c.lap, dicho: {}, hablo: 0, boxAd: -1, boxAt: -1, ad: -1, faltas: c.warnings, san: c.penaltyS })); return m; }
  /** arma la frase con los hechos del auto; false = ninguna variante era cierta */
  private di(f: SessionFrame, i: number, d: Dicho, extra: Hechos = {}): boolean {
    const v = this.v, R = recuerdo(v), g = RELATO[d.g]; if (!g) return false; if (this.n < 0) this.n = v.lineas.filter((l) => l.id >= 7e6 && l.id < 8e6).length;
    const h = { ...hechos(v, f, i, undefined, { tabla: R.tabla }), ...extra, ...d.h }, r = R.mem.elegir(d.g, g, Object.fromEntries(Object.entries(h).filter((x): x is [string, string | number] => x[1] !== undefined))); if (!r) return false;
    this.n++; this.decir({ id: 7e6 + this.n, t: f.t, lap: f.lap, voz: g.voz, texto: r.t, car: i, peso: 2, k: r.k, ...(g.dice.length === 1 ? { dice: g.dice[0]! } : {}), ...(d.tono ? { tono: d.tono } : {}) }); return true;
  }
  paso(f: SessionFrame): void {
    if (f.phase === 'finished') { this.final(f); return; }
    this.banderas(f); if (f.phase !== 'running') return;
    for (const i of this.v.mios) {
      const c = f.cars[i]!, m = this.memoria(c);
      if (c.status !== 'track') { m.lap = c.lap; continue; } if (c.lap === m.lap) continue; m.lap = c.lap; if (f.flag !== 'green' || c.lap < 3) continue;
      const s = this.situacion(f, i); for (const x of this.temas(f, i, m, s)) if (this.di(f, i, x, s.h)) { m.dicho[x.k] = c.lap; m.hablo = c.lap; break; }
      m.ad = s.ad ?? -1;
    }
  }
  /** Safety Car, virtual, roja: habla el ingeniero del auto tuyo mejor ubicado, unos segundos después que dirección de carrera */
  private banderas(f: SessionFrame): void {
    const antes = this.bandera, entra = f.sc.active && f.sc.ending; this.bandera = f.flag; const nuevo = f.flag !== antes && (f.flag === 'sc' || f.flag === 'vsc' || f.flag === 'red') ? f.flag : entra && !this.entra ? 'entra' : ''; this.entra = entra; if (nuevo) this.aviso = { g: nuevo === 'red' ? 'roja' : nuevo === 'entra' ? 'scEntra' : nuevo, t: f.t + 5 }; if (!this.aviso || f.t < this.aviso.t) return; const { g } = this.aviso; this.aviso = null; if ((g === 'sc' || g === 'vsc') && f.flag !== g) return;
    const c = this.v.mios.map((i) => f.cars[i]!).filter((x) => x.status === 'track').sort((a, b) => a.pos - b.pos)[0]; if (!c || f.lap < 1) return; const s = this.situacion(f, c.idx), ult = this.v.reg.paradas.filter((p) => p.car === c.idx).at(-1), at = s.at === undefined ? undefined : f.cars[s.at], ad = s.ad === undefined ? undefined : f.cars[s.ad];
    const h: Hechos = { ventaja: at && at.gapAhead >= 0 ? Math.round(at.gapAhead) : undefined, atraso: ad && c.gapAhead >= 0 ? Math.round(c.gapAhead) : undefined, recienParo: si(ult && c.lap - ult.lap <= 3), viejoAt: at ? c.tyre.age - at.tyre.age : undefined, viejoAd: ad ? ad.tyre.age - c.tyre.age : undefined };
    if (this.di(f, c.idx, { k: 'bandera', g, h, tono: g === 'scEntra' ? undefined : 'ojo' }, s.h)) this.memoria(c).hablo = c.lap;
  }
  private situacion(f: SessionFrame, i: number): { ad?: number; at?: number; A: Pelea | null; D: Pelea | null; propioA: boolean; propioD: boolean; h: Hechos } {
    const v = this.v, c = f.cars[i]!, o = v.orden, k = o.indexOf(i), ad = o[k - 1], x = o[k + 1], at = x !== undefined && f.cars[x]!.status !== 'retired' ? x : undefined, A = ad === undefined ? null : pelea(v, f, ad, i), D = at === undefined ? null : pelea(v, f, i, at), a = ad === undefined ? null : f.cars[ad]!, b = at === undefined ? null : f.cars[at]!, n = suman(v);
    const T = recuerdo(v).tabla, de = (q: number): { pos: number; puntos: number } | undefined => T?.pilotos.find((y) => y.id === v.entries[q]!.driverId), yo = de(i), vs = (q: number | undefined): number | undefined => { const y = q === undefined ? undefined : de(q); return yo && y && yo.puntos > 0 && y.puntos > 0 && Math.abs(yo.pos - y.pos) === 1 && Math.abs(yo.puntos - y.puntos) <= 25 && yo.puntos !== y.puntos ? Math.abs(yo.puntos - y.puntos) : undefined; };
    const co = v.mios.find((q) => q !== i), cc = co === undefined ? undefined : f.cars[co]!, pasar = v.cfg.circuit.overtaking, corre = cc && cc.status === 'track', w = f.sectorWet ?? [f.wetness, f.wetness, f.wetness], sec = w.indexOf(Math.max(...w)), otro = Math.max(...w.filter((_, q) => q !== sec));
    let detras = 0; if (ad !== undefined) for (let q = 0; q < 15; q++) { const g = v.reg.brecha(ad, i, q); if (g === null || g < 0 || g > 2) break; detras++; }
    return { ad, at, A, D, propioA: ad !== undefined && v.esMio.has(ad), propioD: at !== undefined && v.esMio.has(at), h: {
      ad: ad === undefined ? undefined : v.apellido(ad), at: at === undefined ? undefined : v.apellido(at), gA: A ? n1(A.gap) : undefined, gD: D ? n1(D.gap) : undefined, posAd: a?.pos, rA: A?.ritmo ? n1(-A.ritmo, 2) : undefined, rD: D?.ritmo ? n1(-D.ritmo, 2) : undefined, poco: si(D?.ritmo && -D.ritmo <= 0.35), mucho: si(D?.ritmo && -D.ritmo >= 0.9), falA: A?.faltan ? vueltas(A.faltan) : undefined, falD: D?.faltan ? vueltas(D.faltan) : undefined,
      viejo: a ? a.tyre.age - c.tyre.age : undefined, viejo2: b ? c.tyre.age - b.tyre.age : undefined, gomaYo: nombreGoma(c.tyre.kind), gomaAd: a ? nombreGoma(a.tyre.kind) : undefined, gomaAt: b ? nombreGoma(b.tyre.kind) : undefined, otraGoma: si(a && a.tyre.kind !== c.tyre.kind), otraGoma2: si(b && b.tyre.kind !== c.tyre.kind), edadYo: c.tyre.age, [`gomaYo${c.tyre.kind}`]: 1,
      podioAd: si(a?.pos === 3 && c.pos === 4), puntaAd: si(a?.pos === 1), bordeAd: si(a?.pos === n), campAd: si(vs(ad)), campDif: vs(ad), campAt: si(vs(at)), campDif2: vs(at), dificil: si(pasar < 45), facil: si(pasar >= 65), bateria: si(c.soc > 0.7), adCerca: si(A && A.gap <= 1.5), vueltasDetras: detras || undefined, quedaParar: si(v.proxima(i)),
      horario: si(v.geom.clockwise ?? v.cfg.circuit.clockwise), antihorario: si(!(v.geom.clockwise ?? v.cfg.circuit.clockwise)), secMojado: otro < w[sec]! * 0.5 ? sec + 1 : undefined, tpo: c.lastLap > 0 ? cron(c.lastLap) : undefined, san: c.penaltyS || undefined, faltas: c.warnings || undefined,
      ...(corre && co !== undefined ? { comp: v.apellido(co), posC: cc.pos, gomaC: nombreGoma(cc.tyre.kind), tpoC: cc.lastLap > 0 ? cron(cc.lastLap) : undefined } : {}),
    } };
  }
  /** de qué se puede hablar en esta vuelta, de lo más urgente a lo menos; sale la primera que tenga una frase cierta */
  private *temas(f: SessionFrame, i: number, m: Memoria, s: ReturnType<Relato['situacion']>): Generator<Dicho> {
    const v = this.v, c = f.cars[i]!, q = quedan(f), hace = (k: string): number => c.lap - (m.dicho[k] ?? -99), { A, D, ad, at } = s, rA = A && !s.propioA ? A : null, rD = D && !s.propioD ? D : null, n = NUMERO[q], callado = c.lap - m.hablo;
    // el final: cuenta regresiva con lo que hay en juego
    if (q <= 5 && q !== 4 && (q > 1 || c.lap === f.totalLaps) && hace(`q${q}`) > 90) {
      const k = `q${q}`, h = { n };
      if (rA && rA.gap <= 1.2) yield { k, g: 'q.ataque', h, tono: 'bien' };
      if (rD && rD.gap <= 1.2) yield { k, g: 'q.defensa', h, tono: 'ojo' };
      if (rA?.llega) yield { k, g: 'q.llega', h, tono: 'bien' };
      if (rD?.llega) yield { k, g: 'q.viene', h, tono: 'ojo' };
      if (q === 3) return;
      const cA = A && s.propioA && A.gap <= 2, cD = D && s.propioD && D.gap <= 2; if (cA || cD) yield { k, g: 'q.comp', h: { ...h, gC: cA ? s.h.gA : s.h.gD } };
      if (D && D.gap <= 3) yield { k, g: 'q.atras', h };
      if (A && A.gap <= 3) yield { k, g: 'q.adelante', h };
      yield { k, g: 'q.solo', h }; return;
    }
    // los de al lado pararon
    if (ad !== undefined && !s.propioA && f.cars[ad]!.status.startsWith('pit') && m.boxAd !== ad) { m.boxAd = ad; const ya = c.stops > f.cars[ad]!.stops - (f.cars[ad]!.status === 'pitExit' ? 1 : 0); if (ya) { if (hace('boxGana') > 4) yield { k: 'boxGana', g: 'boxGana', tono: 'bien' }; return; } if (hace('boxAd') >= 3) yield { k: 'boxAd', g: 'boxAd' }; return; }
    if (at !== undefined && !s.propioD && f.cars[at]!.status.startsWith('pit') && m.boxAt !== at) { m.boxAt = at; if (c.stops <= f.cars[at]!.stops && hace('boxAt') >= 5) yield { k: 'boxAt', g: 'boxAt', tono: 'ojo' }; return; }
    // lo que cambió para tu auto y no puede esperar
    if (m.ad >= 0 && m.ad !== ad && !v.esMio.has(m.ad) && /retired|stopped/.test(f.cars[m.ad]!.status)) yield { k: 'caido', g: 'abandonoAd', h: { caido: v.apellido(m.ad) }, tono: 'bien' };
    if (c.penaltyS > m.san) { m.san = c.penaltyS; yield { k: 'san', g: 'sancion', tono: 'mal' }; } else m.san = c.penaltyS;
    if (c.warnings > m.faltas && c.warnings >= 2) { m.faltas = c.warnings; yield { k: 'faltas', g: 'limites', tono: 'ojo' }; }
    const lisa = 'SMH'.includes(c.tyre.kind), agua = Math.max(...(f.sectorWet ?? [f.wetness]));
    if (lisa && agua > 0.12 && hace('resbala') > 6) yield { k: 'resbala', g: 'resbala', tono: 'mal' };
    if (lisa && f.weather.rain > 0.05 && agua > 0.02 && agua <= 0.12 && hace('gotas') > 9) yield { k: 'gotas', g: 'gotas', tono: 'ojo' };
    if (callado < 2) return;
    // la persecución
    if (rA && rA.gap <= 1 && hace('tiro') > 7) yield { k: 'tiro', g: 'tiro', tono: 'bien' };
    if (rD && rD.gap <= 1 && hace('atras') > 7) yield { k: 'atras', g: 'atras', tono: 'ojo' };
    if (rA?.llega && rA.faltan! > 0 && rA.faltan! <= 6 && hace('caza') > 4) yield { k: 'caza', g: 'caza', tono: 'bien' };
    if (rD?.llega && rD.faltan! > 0 && rD.faltan! <= 5 && hace('viene') > 4) yield { k: 'viene', g: 'viene', tono: 'ojo' };
    // lo que siente el piloto
    const cae = v.muro.get(i)?.tyreCliffLap ?? 0; if (cae && cae - c.lap <= 4 && c.tyre.age > 6 && hace('goma') > 12) yield { k: 'goma', g: cae - c.lap <= 1 ? 'gomaFin' : 'goma', tono: 'ojo' };
    if (rA && rA.gap <= 1.6 && rA.ritmo !== null && Math.abs(rA.ritmo) < 0.12 && rA.historia.length > 4 && rA.historia.slice(-5).every((x) => x < 2) && hace('sucio') > 14) yield { k: 'sucio', g: 'sucio' };
    if (!lisa && f.weather.rain < 0.05 && f.dryLine > 0.55 && agua < 0.2 && hace('seca') > 10) yield { k: 'seca', g: 'seca', tono: 'ojo' };
    // lo que conviene saber
    if (c.lap > 6 && v.nafta(i) < -0.5 && hace('nafta') > 8) yield { k: 'nafta', g: 'nafta', tono: 'ojo' };
    if (hace('radar') > 10 && q > 4) { const h = lluviaCerca(v, f, c.lastLap || v.cfg.circuit.refPole * 1.07); if (h) yield { k: 'radar', g: 'lluviaViene', h, tono: 'ojo' }; }
    if (c.blueFlag && hace('azul') > 12) yield { k: 'azul', g: 'azul' };
    if (callado < 3) return;
    if (c.lap === Math.round(f.totalLaps / 2) + 1 && f.totalLaps > 25) yield { k: 'mitad', g: 'mitad' };
    if (q >= 6 && c.lap > f.totalLaps * 0.55 && hace('camp') > 14) { const J = enJuego(v, recuerdo(v).tabla, i); if (J.piloto) yield { k: 'camp', g: 'campPiloto', h: J.piloto as Hechos }; if (J.equipo && i === v.mios.filter((x) => f.cars[x]!.status !== 'retired').sort((a, b) => f.cars[a]!.pos - f.cars[b]!.pos)[0]) yield { k: 'camp', g: 'campEquipo', h: J.equipo as Hechos }; }
    const larga = v.reg.largada[i] ?? c.pos;
    if (larga - c.pos >= 4 && c.lap >= 5 && hace('remonta') > 25) yield { k: 'remonta', g: 'remonta' };
    if (c.pos - larga >= 3 && c.lap >= 5 && c.lap <= 9 && c.stops === 0 && hace('perdio') > 90) yield { k: 'perdio', g: 'perdio' };
    if (c.lap > 8 && c.lastLap > 0 && c.lastLap === c.bestLap && hace('mejor') > 14) yield { k: 'mejor', g: 'mejorVuelta', tono: 'bien' };
    if (hace('info') > 9 && callado > 5) {
      const parte = `${c.pos}.º.${A ? ` ${s.h.ad} a ${s.h.gA}` : ad === undefined ? ' Adelante no hay nadie' : ''}${D ? `${A || ad === undefined ? ',' : ''} ${s.h.at} a ${s.h.gD} atrás` : ''}${A || D || ad === undefined ? '.' : ' Estás solo.'}`, p = v.proxima(i), cerca = p && p.lap - c.lap <= 6 && p.lap > c.lap;
      const plan = recuerdo(v).mem.elegir(cerca ? 'planPara' : p ? 'plan' : 'planFin', RELATO[cerca ? 'planPara' : p ? 'plan' : 'planFin'], p ? { falP: vueltas(p.lap - c.lap), gomaP: gomas(p.kind) } : {})?.t ?? ''; yield { k: 'info', g: 'info', h: { parte, plan } };
    }
    const otro = v.mios.find((x) => x !== i); if (otro !== undefined && s.h.comp && hace('comp') > 18 && c.lap > 9) { const cA = A && s.propioA && A.gap < 4, cD = D && s.propioD && D.gap < 4, parado = v.reg.paradas.filter((x) => x.car === otro).at(-1); yield { k: 'comp', g: 'comp', h: { compAd: si(cA && s.h.gomaAd !== s.h.gomaYo), compAt: si(cD), gC: cA ? s.h.gA : cD ? s.h.gD : undefined, compParo: si(parado && c.lap - parado.lap <= 8) } }; }
  }
  /** Bandera a cuadros: lo que dice el piloto y cómo quedó el campeonato. Va después del parte oficial del ingeniero, que sale con el resultado. */
  private final(f: SessionFrame): void {
    if (this.cerro) return; this.cerro = true; const v = this.v, r = v.final(), n = suman(v), T = recuerdo(v).tabla;
    queueMicrotask(() => {
      const mios = r.classification.filter((c) => v.esMio.has(c.idx)); for (const c of mios) {
        if (c.status !== 'finished') continue; const larga = v.reg.largada[c.idx] ?? c.gridPos, g = c.pos === 1 ? 'fin.gana' : c.pos <= 3 ? 'fin.podio' : c.points > 0 ? 'fin.puntos' : 'fin.nada';
        const h: Hechos = { pos: c.pos, larga, ganados: larga > c.pos ? larga - c.pos : undefined, perdidos: c.pos > larga ? c.pos - larga : undefined, borde: si(c.pos === n && c.points === 1), porPoco: si(c.pos === n + 1), dosPodio: si(mios.length === 2 && mios.every((x) => x.pos <= 3 && x.status === 'finished')), mojado: si(r.weatherSummary.rainShare > 0.2) };
        this.di(f, c.idx, { k: 'fin', g, h, tono: c.pos <= 3 || c.points ? 'bien' : undefined }); const J = enJuego(v, T, c.idx, r); if (J.piloto && v.clave === 'RACE') this.di(f, c.idx, { k: 'fin', g: 'fin.camp', h: J.piloto as Hechos, tono: 'bien' });
      }
    });
  }
}
