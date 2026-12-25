/** Relato y radio de carrera: que cada frase cierre, que la voz grabada nunca diga otra cosa y que en una carrera de verdad no se repitan. */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dicho } from '../../src/audio/frases';
import { BANCOS, DECISIONES, fija, nombreCurva, proyectar, type Tabla } from '../../src/content/race';
import { fill } from '../../src/content/text';
import { correr } from './_carrera';

const MAL = /[{}~]|undefined|NaN|—|(^|\s)(de|a) el\s| {2}|(?<!\.)\.\.(?!\.)|\b1 (puntos|puestos|vueltas)\b|\[object|\.º\.º/;
/** todas las variables que puede traer un suceso, con la forma que tienen en el juego */
export const TODO = {
  q: 'Colapinto', o: 'Albon', eq: 'Alpine', eqO: 'Williams', gp: 'Gran Premio de Bélgica', gpEn: 'el Gran Premio de Bélgica', lugar: 'Spa', pos: 7, curva: 'la curva 11', gomaQ: 'medios', gomaO: 'duros', dGoma: 8, edadQ: 16, edadO: 24, quedan: 3, larga: 14, ganados: 7, perdidos: 5, difC: 6, tiempo: '1:44.321', ant: 'Norris', mejora: '0,214 s', t: '2,41', goma: 'duros', lost: 4.2, causa: 'la caja de cambios',
  iba: 7, quedanAutos: 17, by: '0,214', seg: 'Q2', ganaN: 3, vueltasT: 44, pole: 'Russell', segundo: 'Leclerc', mia: 'Colapinto', miaPos: 12, mia2: 'Gasly', mia2Pos: 15, lider: 'Russell', dif: 3.4, porque: 'por la lluvia', san: 5, el: 'Albon', dEl: '1,8', ad: 'Sainz', at: 'Bearman', gA: '0,8', gD: '0,6', gC: '1,2', n: 'Quedan tres', viejo: 8, viejo2: 9, vueltasDetras: 9, falA: '4 vueltas', falD: '3 vueltas', rA: '0,31', rD: '0,22', posAd: 3,
  campDif: 4, campDif2: 5, campRival: 'Sainz', campPos: 9, campPts: 48, campCorte: 6, campVent: 12, eqRival: 'Haas', eqPos: 6, eqHoy: 10, edadYo: 19, gomaYo: 'medios', gomaAd: 'duros', gomaAt: 'blandos', parte: '7.º. Sainz a 2,4, Bearman a 1,1 atrás.', plan: 'Seguimos con el plan.', falP: '4 vueltas', gomaP: 'duros', tpo: '1:46.210', tpoC: '1:46.502', comp: 'Gasly', posC: 12, gomaC: 'duros', faltas: 3, caido: 'Ocon', lluMin: 15, lluProb: '60 %', secMojado: 2, ventaja: 9, atraso: 12, margen: '0,8', left: 95, sector: 2, min: 24, fin: 31, hizo: 'entra a boxes',
};
/** grupos de fórmula fija o de una sola idea: no piden seis variantes */
const CORTOS = /^(direccion|muro)\.|\.(info|plan|planPara|planFin|fin\.camp|radio\.(oppose|sc|quali|dummy|order).*|quali\..*|boxGana|q\.(llega|viene|comp|atras|adelante)|vsc|roja|azul|damage|start\.turboLag|tyres.*|graining|batteryLow|puncture)$|^prueba\./;
const grupos = Object.entries(BANCOS).flatMap(([b, G]) => Object.entries(G).map(([k, g]) => ({ id: `${b}.${k}`, k, g })));
const frases = grupos.flatMap(({ id, k, g }) => g.frases.map((f, i) => ({ id: `${id}#${i}`, k, g, f, t: fill(f.t, TODO) })));
const base = (x: string): string => x.split('#')[0]!.split('.')[0]!;

describe('relato y radio', () => {
  it('hay variedad y ninguna frase se repite', () => {
    const vistas = new Map<string, string>(), rep: string[] = []; for (const x of frases) { const y = vistas.get(x.f.t); if (y && x.f.t.length > 25 && !/pit(Stop|Error)#0/.test(y)) rep.push(`${y} = ${x.id}: ${x.f.t}`); vistas.set(x.f.t, x.id); } expect(rep).toEqual([]);
    expect(grupos.filter((x) => x.g.frases.length < (CORTOS.test(x.id) ? 1 : 6)).map((x) => `${x.id}: ${x.g.frases.length}`)).toEqual([]); expect(frases.length).toBeGreaterThan(620);
  });
  it('todas cierran, sin huecos, y entran en un subtítulo', () => { expect(frases.filter((x) => MAL.test(x.t) || x.t.length > 125 || !/[.!?]$/.test(x.t)).map((x) => `${x.id} (${x.t.length}): ${x.t}`)).toEqual([]); });
  it('siempre hay una frase sin condiciones, salvo donde el tema las pide', () => {
    const CON = /campPiloto|campEquipo|fin\.camp|direccion\.yellow|radio\.(damage|radio\.quali\.goNow)/; expect(grupos.filter((x) => !CON.test(x.id) && !x.g.frases.some((f) => !f.si)).map((x) => x.id)).toEqual([]);
  });
  it('la voz grabada dice lo mismo que el texto', () => {
    const mal: string[] = [], mudas: string[] = [];
    for (const x of frases) { if (/\.(plan|planPara|planFin|info)#/.test(x.id)) continue; const d = dicho(x.g.voz, x.t); if (!d) { mudas.push(`${x.id} ${x.t}`); continue; } const fuera = d.claves.map((k) => k.split('#')[0]!).filter((k) => !x.g.dice.includes(k) && !x.g.dice.includes(base(k)) && !(x.g.voz === 'piloto' && k === x.k)); if (fuera.length) mal.push(`${x.id} «${x.t}» → ${fuera.join(' ')}`); }
    if (process.env.MUDAS) writeFileSync(process.env.MUDAS, mudas.join('\n')); expect(mal).toEqual([]);
  });
  it('las decisiones tienen título y detalle para todos los casos', () => {
    const v = { yo: 'Colapinto', rival: 'Albon', costo: '11,2', edad: '14 vueltas', mate: ' ', dif: '1,4', gana: '1,9', pierde: '0,3', fin: 24, cae: 20, grados: 127, quedan: '18 vueltas', estado: 'Llueve', cuando: 'La goma lisa ya pierde contra la de agua.' };
    expect(Object.keys(DECISIONES).sort()).toEqual(['cover', 'dry', 'extend', 'grid', 'heat', 'penalty', 'rain', 'red', 'sc', 'swap', 'swapBack', 'tyres', 'undercut', 'vsc', 'wing']);
    for (const [k, d] of Object.entries(DECISIONES)) { for (const t of [...d.titulo, ...d.detalle]) expect(MAL.test(fill(t, v)), `${k}: ${fill(t, v)}`).toBe(false); expect(fija(d.titulo, 'x', v)).toBeTruthy(); expect(fija(d.detalle, 'x', v)).toBeTruthy(); for (const t of d.titulo) expect(fill(t, v).length).toBeLessThan(56); }
  });
  it('los nombres de curva llevan su artículo', () => { expect([nombreCurva(4), nombreCurva(1, 'S de Senna'), nombreCurva(9, 'Copse'), nombreCurva(2, 'Nigel Mansell'), nombreCurva(11, 'Alboreto (Parabolica)')]).toEqual(['la curva 4', 'la S de Senna', 'Copse', 'la curva 2', 'la Parabólica']); });
  it('el campeonato en vivo suma bien', () => {
    const f = (id: string, puntos: number, pos: number) => ({ id, puntos, pos, victorias: 0 }), t: Tabla = { pilotos: [f('a', 100, 1), f('b', 90, 2), f('c', 80, 3)], equipos: [], quedan: 50, fechas: 5 };
    expect(proyectar(t, new Map([['b', 25], ['a', 10], ['c', 0]]), 'pilotos').map((x) => `${x.id}${x.puntos}`)).toEqual(['b115', 'a110', 'c80']); expect(proyectar(t, new Map([['b', 10]]), 'pilotos')[0]!.id).toBe('a');
  });
  it('en carrera: nada mal armado, poca repetición y sin hablarle al que no es tuyo', async () => {
    const total: string[] = []; for (const [id, seed, player, campeonato] of [['interlagos', 4, 'mclaren', 3], ['spa', 2, 'haas', 5]] as const) {
      const { lineas, v } = await correr(id, { seed, weatherSeed: seed * 7, player, campeonato }), con = lineas.filter((l) => l.k); total.push(...lineas.map((l) => `V${l.lap} ${l.voz.slice(0, 3)} ${l.car === undefined ? '-' : v.entries[l.car]!.code} [${l.k ?? ''}] ${l.texto}`));
      expect(lineas.filter((l) => MAL.test(l.texto)).map((l) => l.texto)).toEqual([]); expect(new Set(lineas.map((l) => l.id)).size).toBe(lineas.length);
      expect(lineas.filter((l) => l.voz === 'ingeniero' && l.car !== undefined && !v.esMio.has(l.car)).map((l) => l.texto)).toEqual([]);
      // una misma variante no vuelve hasta que se dijeron las otras del grupo que eran ciertas: pocas pasan de dos usos
      const usos = new Map<string, number>(); for (const l of con) if (l.voz !== 'direccion' && l.voz !== 'muro') usos.set(l.k!, (usos.get(l.k!) ?? 0) + 1); expect([...usos].filter(([k, n]) => n > 3 && !/^(plan|info|radio\.box|pitStop)/.test(k))).toEqual([]);
      const hab = lineas.filter((l) => l.voz !== 'direccion'); expect(new Set(hab.map((l) => l.texto)).size / hab.length).toBeGreaterThan(0.97);
    }
    if (process.env.VER) writeFileSync(process.env.VER, total.join('\n')); expect(total.length).toBeGreaterThan(200); expect(total.some((x) => /\[camp(Piloto|Equipo)#/.test(x))).toBe(true);
  }, 60000);
});
