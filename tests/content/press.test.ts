/** Ruedas de prensa: forma del banco y varias partidas con los textos reales. Con `VER=archivo` deja ahí lo que se preguntó, para leerlo. */
import { writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { ARTICULOS } from '../../src/content/press/articulos';
import { decibles, pide } from '../../src/content/press/_kit';
import { pressActors } from '../../src/content/press/facts';
import { pickPress, pressArticle, pressHeadline, pressVars, PREGUNTAS } from '../../src/content/press';
import { fill, varsIn } from '../../src/content/text';
import { actorVars } from '../../src/content/vars';
import { player } from '../../src/core/mgmt/common';
import { setContent } from '../../src/core/mgmt/world/content';
import { actorVars as coreVars } from '../../src/core/mgmt/world/vars';
import type { GameState } from '../../src/core/types/game';
import { answerAll, game, play, testContent } from '../mgmt/world-fixture';

const MAL = /[{}]|undefined|NaN|—|(^|\s)(de|a) el\s| {2}|\.\.(?!\.)|\bun 1\b|\b1 (puntos|carreras|puestos|paradas|fechas|victorias)\b/;
const real = (): void => { testContent(); setContent({ pickPress, pressHeadline, pressArticle, actorVars }); };
const all = PREGUNTAS.flatMap(q => [...q.text, ...q.options.flatMap(o => [o.text, ...o.headline])].map(t => ({ id: q.id, t })));

describe('banco de prensa', () => {
  it('hay 170 o más preguntas, con id único y de tres a cuatro respuestas de tono distinto', () => {
    expect(PREGUNTAS.length).toBeGreaterThanOrEqual(170); expect(new Set(PREGUNTAS.map(q => q.id)).size).toBe(PREGUNTAS.length); const mal: string[] = [];
    for (const q of PREGUNTAS) { const tones = q.options.map(o => o.tone); if (q.options.length < 3 || q.options.length > 4) mal.push(`${q.id}: ${q.options.length} respuestas`); if (new Set(tones).size !== tones.length) mal.push(`${q.id}: tono repetido`); if (!tones.includes('calm') && !tones.includes('evasive')) mal.push(`${q.id}: la jefa de prensa no tiene qué contestar`); for (const o of q.options) { if (!o.headline.length) mal.push(`${q.id}/${o.id}: sin titular`); if (o.headline.some(h => h.length > 105)) mal.push(`${q.id}/${o.id}: titular largo`); if (o.text.length > 230) mal.push(`${q.id}/${o.id}: respuesta larga`); } }
    expect(mal).toEqual([]);
  });
  it('ninguna frase se repite', () => { const seen = new Map<string, string>(), mal: string[] = []; for (const { id, t } of all) { const k = t.toLowerCase(); if (seen.has(k)) mal.push(`${id} y ${seen.get(k)}: ${t}`); seen.set(k, id); } expect(mal).toEqual([]); });
  it('los efectos usan la escala y no apuntan a quien no está', () => {
    const MAX: Record<string, number> = { morale: 9, confidence: 5, relDriver: 5, board: 5, reputation: 2.5, fanbase: 3, relFIA: 7, politicalCapital: 5, relTeam: 8, staffMorale: 8, sponsorSat: 6, devBoost: 2, pitSkill: 1, fatigue: 5, flag: 8 }, mal: string[] = [];
    for (const q of PREGUNTAS) for (const o of q.options) for (const e of o.effects) { if (Math.abs(e.value) > (MAX[e.type] ?? 0)) mal.push(`${q.id}/${o.id}: ${e.type} ${e.value}`); if ((e.target === '$driver' || e.target === '$driver2') && q.quien !== 'd') mal.push(`${q.id}/${o.id}: apunta a un piloto y no hay`); if (e.type === 'relTeam' && q.quien !== 't') mal.push(`${q.id}/${o.id}: apunta a un rival y no hay`); }
    expect(mal).toEqual([]);
  });
});

describe('en partidas de verdad', () => {
  const posibles = new Set<string>(), hechas: string[] = [], mal: string[] = [], titulares: string[] = [];
  beforeAll(() => {
    real(); let i = 0;
    for (const [seed, team] of [[5, 'mclaren'], [21, 'haas'], [33, 'ferrari']] as const) {
      const s = game(seed, team); let prev = '';
      const mirar = (g: GameState): void => {
        if (++i % 6 === 0) for (const a of pressActors(g)) { const v = pressVars(g, a), base = { ...coreVars(g, a), ...actorVars(g, a) }; for (const q of PREGUNTAS) if ((q.quien === 'd') === !!a.driver && (q.quien === 't') === !!a.team) for (const t of decibles(q, v)) { posibles.add(q.id); for (const x of [t, ...q.options.map(o => o.text)]) { const m = new Set<string>(), r = fill(x, v, m); if (m.size || MAL.test(r)) mal.push(`${q.id}: ${r}`); } for (const o of q.options) for (const h of o.headline) { const m = new Set<string>(), r = fill(h, base, m); if (m.size || MAL.test(r)) mal.push(`${q.id}/${o.id} titular: ${r} (${[...m].join(',')})`); } } }
        const p = g.press; if (p && !p.done && p.id !== prev) { prev = p.id; for (const q of p.questions) { hechas.push(`${seed}·${p.context}·${q.outlet}: ${q.text}`); if (MAL.test(q.text) || q.options.some(o => MAL.test(o.text))) mal.push(q.text); } }
        answerAll(g);
      };
      play(s, 290, mirar); const ids = String(s.flags['world:asked'] ?? '').split(',').filter(Boolean); if (new Set(ids).size !== ids.length) mal.push(`repetidas en ${team}`); titulares.push(...s.news.map(n => n.headline)); expect(player(s).id).toBe(team);
    }
    testContent(); setContent({ actorVars: null });
  }, 180_000);
  it('hay ruedas y ningún texto queda a medias', () => { expect(hechas.length).toBeGreaterThan(30); expect([...new Set(mal)].slice(0, 40)).toEqual([]); });
  it('casi todo el banco puede salir en alguna partida', () => { const nunca = PREGUNTAS.filter(q => !posibles.has(q.id)).map(q => q.id); if (process.env.VER) writeFileSync(process.env.VER, `BANCO ${PREGUNTAS.length}\nNUNCA (${nunca.length}) ${nunca.join(' ')}\n\n${hechas.join('\n')}\n\nTITULARES\n${titulares.join('\n')}`); expect(posibles.size).toBeGreaterThan(PREGUNTAS.length * 0.6); });
});

describe('titulares y notas', () => {
  it('cada respuesta da un titular y una nota de dos frases o más', () => {
    const v = { equipo: 'Alpine', jefe: 'Alex Prueba', piloto: 'Ana Ruiz', pilotoApellido: 'Ruiz', companero: 'Leo Paz', rival: 'Haas', jefeRival: 'Otro Jefe', lugar: 'Spa', ultimoLugar: 'Monza', proximoGp: 'Gran Premio de Italia', sede: 'Enstone', motorista: 'Mercedes', chasis: 'A526', dt: 'Una Directora', pos: 5, puntos: 40, anio: 2026, anioProx: 2027, objetivo: 5 };
    for (const q of PREGUNTAS) for (const o of q.options) { const h = pressHeadline({ id: q.id }, o.id, v, () => 0.3); expect(h, `${q.id}/${o.id}`).toBeTruthy(); }
    for (const tono of [-0.3, 0.4, 0.2, 0.1, -0.2]) { const n = pressArticle('Titular', tono, v, () => 0.6); expect(n.body.length).toBeGreaterThan(60); expect(MAL.test(n.body)).toBe(false); }
    for (const g of Object.values(ARTICULOS)) for (const t of [...g.abre, ...g.sigue]) for (const k of varsIn(t)) expect(k in v, `${t}: {${k}}`).toBe(true); expect(pide('{?gano|sí|no} {pos}')).toEqual(['pos']);
  });
});
