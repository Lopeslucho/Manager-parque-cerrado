import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AREA_HELP, ATTR_HELP, COMPOUND_HELP, FACILITY_HELP, GLOSSARY, GRUPOS, MODE_HELP, ONBOARDING, PART_HELP, ROLE_HELP, SCREEN_TIPS, TRAIT_INFO } from '../../src/content/help';
import { L } from '../../src/content/labels';
import regs from '../../src/core/data/json/regs.json';

const src = readFileSync('src/ui/screens/registry.ts', 'utf8'), pantallas = [...new Set([...src.matchAll(/\{ id: '([a-z]+)', title: '[^']+', icon/g)].map((m) => m[1]!).filter((x) => x !== 'muestrario' && !['hoy', 'gente', 'negocio', 'paddock', 'temporada'].includes(x)))];
const claves = (x: object): string[] => Object.keys(x), g = (id: string) => GLOSSARY.find((t) => t.id === id || t.key === id)!, texto = (id: string): string => `${g(id).short} ${g(id).long}`;
const todos: string[] = [...GLOSSARY.flatMap((t) => [t.short, t.long]), ...ONBOARDING.map((p) => p.text), ...Object.values(SCREEN_TIPS).flat(), ...[ATTR_HELP, PART_HELP, FACILITY_HELP, COMPOUND_HELP, AREA_HELP, ROLE_HELP].flatMap((o) => Object.values(o)), ...Object.values(TRAIT_INFO).map((t) => t.text), ...Object.values(MODE_HELP).flatMap((o) => Object.values(o))];

describe('ayudas', () => {
  it('glosario: 90 términos o más, completos y sin claves repetidas', () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(120); const ids = GLOSSARY.flatMap((t) => [t.id, ...(t.key ? [t.key] : [])]); expect(new Set(ids).size).toBe(ids.length); expect(new Set(GLOSSARY.map((t) => t.title)).size).toBe(GLOSSARY.length);
    for (const t of GLOSSARY) { expect(GRUPOS[t.grupo]).toBeTruthy(); expect(t.title && t.short && t.long, t.id).toBeTruthy(); expect(t.short.length, t.id).toBeLessThanOrEqual(150); expect(t.long.length, t.id).toBeGreaterThan(80); expect(t.long.length, t.id).toBeLessThan(520); }
    for (const k of ['tope-gastos', 'costCap', 'atr', 'parque-cerrado']) expect(g(k), k).toBeTruthy();
    const ui = readFileSync('src/ui/kit/text.ts', 'utf8'); expect(ui).toContain('content/help/index.ts');
  });
  it('cubre todas las claves del juego', () => {
    expect(ONBOARDING).toHaveLength(12); for (const p of ONBOARDING) expect(pantallas).toContain(p.screen);
    expect(claves(SCREEN_TIPS).sort()).toEqual([...pantallas].sort()); for (const [k, v] of Object.entries(SCREEN_TIPS)) expect(v.length, k).toBeGreaterThanOrEqual(k === 'creditos' ? 1 : 3);
    for (const k of [...claves(L.driverAttr), ...claves(L.staffAttr)]) expect(ATTR_HELP[k], k).toBeTruthy(); for (const k of [...claves(L.carArea), ...claves(L.puArea)]) expect(AREA_HELP[k], k).toBeTruthy();
    expect(claves(PART_HELP).sort()).toEqual(claves(L.partType).sort()); expect(claves(FACILITY_HELP).sort()).toEqual(claves(L.facility).sort()); for (const k of [...claves(L.compound), ...claves(L.tyre)]) expect(COMPOUND_HELP[k], k).toBeTruthy();
    for (const k of ['paceMode', 'ersMode', 'fightMode', 'teamOrders', 'runProgram', 'projectFocus', 'ambition'] as const) expect(claves(MODE_HELP[k]!).sort(), k).toEqual(claves(L[k]).sort());
    for (const k of claves(L.staffRole)) if (k !== 'teamPrincipal') expect(ROLE_HELP[k], k).toBeTruthy();
    const traits = readFileSync('docs/DESIGN.md', 'utf8').match(/`(rainMaster[^`]+)`/)![1]!.split(', '); expect(claves(TRAIT_INFO).sort()).toEqual(traits.sort());
  });
  it('las cifras son las del reglamento que usa el juego', () => {
    const y = regs.seasons['2026'], q = regs.sessionRules['2026'].qualiSegments;
    expect(texto('tope-gastos')).toContain(`${y.costCapM} millones`); expect(texto('peso-minimo')).toContain(`${y.minMassKg} kilos`); expect(texto('unidad-de-potencia')).toContain(`${y.iceKW} kW`); expect(texto('motor-electrico')).toContain(`${y.mgukKW} kW`); expect(texto('recarga')).toContain(`${String(y.harvestMJ).replace('.', ',')} MJ`); expect(texto('bateria')).toContain(`${y.extra.esMJ} MJ`);
    expect(texto('puntos')).toContain('25, 18, 15, 12, 10, 8, 6, 4, 2 y 1'); expect(y.points).toEqual([25, 18, 15, 12, 10, 8, 6, 4, 2, 1]); expect(y.sprintPoints).toEqual([8, 7, 6, 5, 4, 3, 2, 1]); expect(q.map((x) => x.durationS / 60)).toEqual([18, 15, 13]);
    const p = regs.sporting.penalties; expect([p.licencePointsBan, p.reprimandsForGrid, p.reprimandGridDrop, p.stopGoS]).toEqual([12, 5, 10, 10]); const a = regs.sporting.powerUnits; expect([a.allocation['2026'].ICE, a.allocation['2026'].ES, a.firstExtraGrid, a.nextExtraGrid]).toEqual([4, 3, 10, 5]);
    const t = regs.sporting.tyres.standard; expect([t.H, t.M, t.S, t.I, t.W]).toEqual([2, 3, 8, 5, 2]); expect([regs.aero.atr.pctByPosition['1'], regs.aero.atr.pctByPosition['11'], regs.financial.breaches.minorPct]).toEqual([70, 115, 2]);
  });
  it('sin frases repetidas, sin tuteo y con punto final', () => {
    expect(new Set(todos).size).toBe(todos.length);
    for (const t of todos) { expect(/[.!?»)]$/.test(t), t).toBe(true); expect(/\b(tienes|puedes|quieres|debes|haces|eres|mira que|vosotros|neumático pinchado)\b|\bundefined\b|\{|\s\s|\.\./.test(t), t).toBe(false); }
  });
});
