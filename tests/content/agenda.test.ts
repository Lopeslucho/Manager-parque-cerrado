import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../../src/content/achievements';
import { AGENDA } from '../../src/content/agenda';
import { actorVars as rich } from '../../src/content/vars';
import { ACHIEVEMENTS as LOGROS } from '../../src/core/mgmt/world/achievements';
import { ACTIVITIES, planAgenda, agendaOptions } from '../../src/core/mgmt/world/agenda';
import { setContent } from '../../src/core/mgmt/world/content';
import type { AgendaActivity } from '../../src/core/types';
import { answerAll, game, play, testContent } from '../mgmt/world-fixture';

const claves = Object.keys(ACTIVITIES) as AgendaActivity[];
describe('agenda', () => {
  it('cada actividad tiene nombre, ayuda y variantes propias', () => {
    const vistas = new Set<string>();
    for (const k of claves) { const a = AGENDA[k]; expect(a.name && a.hint, k).toBeTruthy(); expect([a.good.length, a.ok.length, a.bad.length].every((n) => n >= 3), k).toBe(true); for (const t of [...a.good, ...a.ok, ...a.bad]) { expect(vistas.has(t), t).toBe(false); vistas.add(t); expect(t).not.toMatch(/—| {2}|(?<!\p{L})(de|a) el(?!\p{L})/u); expect(t.length).toBeLessThan(230); } }
    expect(vistas.size).toBeGreaterThanOrEqual(250);
  });
  it('en partida se completan sin variables sueltas y usan el banco nuevo', () => {
    testContent(); setContent({ actorVars: rich, agenda: AGENDA }); const s = game(7, 'williams'), textos = new Map<string, string>(), veces: Record<string, number> = {}; let i = 0;
    play(s, 420, (d) => { answerAll(d); for (const o of agendaOptions(d).filter((x) => x.available).sort((a, b) => (veces[a.activity] ?? 0) - (veces[b.activity] ?? 0)).slice(0, 2)) if (planAgenda(d, o.activity, o.targets?.[i++ % (o.targets.length || 1)]?.id).ok) veces[o.activity] = (veces[o.activity] ?? 0) + 1; d.agenda.energy = 80;
      for (const p of [...d.agenda.planned, ...d.agenda.log]) if (p.done && p.vars?.text) textos.set(`${p.activity}|${p.id}`, String(p.vars.text)); });
    const l = [...textos.entries()]; for (const [k, t] of l) expect(t, k).not.toMatch(/[{}]|undefined|NaN|(?<!\p{L})(de|a) el(?!\p{L})/u);
    if (process.env.VER) writeFileSync(process.env.VER, l.filter((_, n) => n % 4 === 0).map(([k, t]) => `${k.split('|')[0]}: ${t}`).join('\n'));
    const nuevas = l.filter(([k, t]) => { const a = AGENDA[k.split('|')[0] as AgendaActivity]; return [...a.good, ...a.ok, ...a.bad].some((x) => t.includes(x.split(/\{[^}]*\}/).sort((p, q) => q.length - p.length)[0]!.trim())); }).length;
    expect(l.length).toBeGreaterThan(60); expect(nuevas / l.length).toBeGreaterThan(0.6); expect(Object.keys(veces).length).toBeGreaterThanOrEqual(18);
  }, 60_000);
});
describe('logros', () => {
  it('hay un texto por logro, sin títulos repetidos y con las mismas cifras', () => {
    expect(Object.keys(ACHIEVEMENTS).sort()).toEqual(LOGROS.map((l) => l.id).sort()); expect(new Set(Object.values(ACHIEVEMENTS).map((a) => a.title)).size).toBe(LOGROS.length);
    for (const l of LOGROS) for (const n of l.desc.match(/\d+(,\d+)?/g) ?? []) if (n !== '2023') expect(ACHIEVEMENTS[l.id]!.desc, l.id).toContain(n);
  });
});
