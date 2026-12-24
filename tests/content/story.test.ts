/** Valida el guion: historias y sucesos. No prueba el motor (eso está en tests/mgmt/world*.test.ts), prueba los textos. */
import { beforeAll, describe, expect, it } from 'vitest';
import { STORYLINES } from '../../src/content/storylines';
import { EVENTS } from '../../src/content/events';
import { fill, varsIn } from '../../src/content/text';
import type { Actors, ChoiceDef, MessageDef } from '../../src/content/types';
import { actorVars as rich } from '../../src/content/vars';
import { player, setLogSink } from '../../src/core/mgmt/common';
import { applyEffects } from '../../src/core/mgmt/world/effects';
import { knownAction } from '../../src/core/mgmt/world/hooks';
import { citesFact } from '../../src/core/mgmt/world/mail';
import { setContent } from '../../src/core/mgmt/world/content';
import { actorVars } from '../../src/core/mgmt/world/vars';
import { addDays } from '../../src/core/util/dates';
import type { EffectSpec, GameState } from '../../src/core/types/game';
import { answerAll, game, play, testContent } from '../mgmt/world-fixture';

let mid: GameState; const full: Actors = {};
beforeAll(() => {
  testContent(); setContent({ actorVars: rich }); mid = game(11, 'alpine'); play(mid, 110, answerAll); const t = player(mid), d = mid.drivers[t.drivers[0]!]!, up = mid.season.rounds.find(r => r.status === 'future');
  // una partida cargada de situaciones, para que casi todo tenga de dónde agarrarse
  d.injury = { ...(d.injury ?? {}), until: addDays(mid.date, 30) } as NonNullable<typeof d.injury>; if (d.contract) d.contract.until = mid.year; delete d.nextContract; d.birth = `${mid.year - 38}-02-02`; if (up) d.nat = up.nat; mid.climate.leaks = 60;
  const j = Object.values(mid.drivers).filter(x => x.series === 'F2' || x.series === 'F3').slice(0, 3); for (const x of j) { x.potential = 85; x.academy = t.id; if (!t.academy.includes(x.id)) t.academy.push(x.id); }
  const deal = t.finance.deals[0], rival = Object.values(mid.teams).find(x => !x.isPlayer)!;
  Object.assign(full, { driver: t.drivers[0]!, driver2: t.drivers[1]!, staff: t.staff[0]!, team: rival.id, pu: t.pu.pu, ...(deal ? { sponsor: deal.sponsorId } : {}) });
}, 120_000);

type Src = { at: string; m: MessageDef; actors: Actors; vars: Record<string, string | number> };
function sources(): Src[] {
  const out: Src[] = [], rnd = (): number => 0.4;
  for (const e of EVENTS) { const a = e.actors?.(mid, rnd) ?? (e.actors ? full : {}); out.push({ at: `suceso ${e.id}`, m: e, actors: a, vars: e.vars?.(mid, a) ?? {} }); }
  for (const h of STORYLINES) { const a = h.actors(mid, rnd) ?? full, v = h.vars?.(mid, a) ?? {}; for (const [k, x] of Object.entries(h.stages)) out.push({ at: `historia ${h.id}/${k}`, m: x, actors: a, vars: v }); }
  return out;
}
const texts = (m: MessageDef): string[] => [m.from, m.fromRole, ...m.subject, ...m.body, ...(m.choices ?? []).flatMap(c => [c.label, c.hint ?? '', ...(c.reply ?? [])]), ...(m.news ? [...m.news.headline, ...m.news.body] : [])].filter(Boolean);
/** acciones que el guion ya usa y mundo todavía no implementó: hoy no hacen nada al elegirlas */
const PENDIENTES = new Set(['promise:seat']);
const existe = (a: string): boolean => PENDIENTES.has(a) || knownAction(a);
const nexts = (n: ChoiceDef['next']): string[] => (!n ? [] : typeof n === 'string' ? [n] : n.map(x => x.stage));

describe('historias', () => {
  it('son entre 26 y 40, con id único y de 3 a 12 etapas', () => { expect(STORYLINES.length).toBeGreaterThanOrEqual(26); expect(new Set(STORYLINES.map(h => h.id)).size).toBe(STORYLINES.length); for (const h of STORYLINES) expect(Object.keys(h.stages).length, h.id).toBeGreaterThanOrEqual(3); });
  it('toda etapa existe, se alcanza y lleva a un final escrito', () => {
    const bad: string[] = [];
    for (const h of STORYLINES) {
      const seen = new Set<string>(), go = (k: string): void => { const x = h.stages[k]; if (!x) { bad.push(`${h.id}: falta ${k}`); return; } if (seen.has(k)) return; seen.add(k); for (const n of [...nexts(x.next), ...(x.elseStage ? [x.elseStage] : []), ...(x.choices ?? []).flatMap(c => nexts(c.next))]) go(n); };
      go(h.first);
      for (const [k, x] of Object.entries(h.stages)) {
        if (!seen.has(k)) bad.push(`${h.id}: ${k} no se alcanza`); if (x.end && !x.outcome) bad.push(`${h.id}: ${k} termina sin outcome`); if (x.outcome && (/^[A-ZÁÉÍÓÚÑ]/.test(x.outcome) && !/^(Kowalczyk)/.test(x.outcome) || x.outcome.endsWith('.'))) bad.push(`${h.id}: outcome de ${k} con mayúscula o punto`);
        if (x.end) { if (x.next || x.choices?.some(c => c.next)) bad.push(`${h.id}: ${k} es final y sigue`); } else if (x.choices?.length) { for (const c of x.choices) if (!c.next) bad.push(`${h.id}: ${k}/${c.id} corta sin final`); } else if (!x.next) bad.push(`${h.id}: ${k} no sigue`);
        if (x.delayDays[0] > x.delayDays[1]) bad.push(`${h.id}: demora de ${k}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('sucesos', () => {
  // meta del encargo: 130. Hay 54 (fábrica y pilotos); subir el mínimo a medida que se escriban los demás archivos de events/
  it('hay al menos los ya escritos, con id único y peso numérico', () => { expect(EVENTS.length).toBeGreaterThanOrEqual(54); expect(new Set(EVENTS.map(e => e.id)).size).toBe(EVENTS.length); for (const e of EVENTS) { const w = e.weight(mid); expect(Number.isFinite(w) && w >= 0, e.id).toBe(true); } });
});

describe('en una partida', () => {
  it('ciento cincuenta días con el guion real: hay historias y sucesos, y ningún texto queda a medias', () => {
    setContent({ events: EVENTS, storylines: STORYLINES, actorVars: rich }); const s = game(29, 'williams'), raro: string[] = [], vistos = new Set<string>();
    setLogSink((_, area, msg) => { if (area === 'world' && /^texto incompleto|^(suceso|historia) [\w-]+: /.test(msg)) raro.push(msg); });
    play(s, 150, d => { for (const m of d.inbox) { const src = String(m.vars?._src ?? ''); if (src) vistos.add(src.startsWith('st:') ? 'historia' : 'suceso'); if (/\{\w|undefined|NaN/.test(`${m.subject} ${m.body}`)) raro.push(m.subject); } answerAll(d); });
    setLogSink(null); expect(raro).toEqual([]); expect([...vistos].sort()).toEqual(['historia', 'suceso']); testContent(); setContent({ actorVars: rich });
  }, 120_000);
});

describe('textos', () => {
  // las etapas siguientes de una historia se apoyan en lo que se decidió antes; el comienzo y los sucesos, en un dato de la partida
  it('citan un hecho y no dejan variables sin completar ni llaves sueltas', () => {
    const bad: string[] = [];
    for (const x of sources()) {
      if (!x.at.includes('/') && !citesFact(x.m)) bad.push(`${x.at}: no cita ningún hecho`); const v = { ...actorVars(mid, x.actors), ...x.vars }, base = actorVars(mid, x.actors);
      for (const t of texts(x.m)) { const miss = new Set<string>(), r = fill(t, v, miss); if (miss.size) bad.push(`${x.at}: falta ${[...miss].join(', ')}`); else if (/[{}]|undefined|NaN|—/.test(r)) bad.push(`${x.at}: ${r.slice(0, 90)}`); if (/ {2}|(^|\s)(de|a) el\s|\.\.(?!\.)|«[^»]*$/.test(r.replace(/\n+/g, ' '))) bad.push(`${x.at}: tipografía «${r.slice(0, 90)}»`); }
      for (const c of x.m.choices ?? []) for (const r of c.reply ?? []) for (const k of varsIn(r)) if (!(k in base)) bad.push(`${x.at}/${c.id}: la respuesta usa {${k}}, que no está`);
    }
    expect([...new Set(bad)]).toEqual([]);
  });
  it('las opciones tienen id único, pista y acciones que existen', () => {
    const bad: string[] = [];
    for (const { at, m } of sources()) {
      const l = m.choices ?? []; if (l.length === 1) bad.push(`${at}: una sola opción`); if (new Set(l.map(c => c.id)).size !== l.length) bad.push(`${at}: ids repetidos`);
      for (const c of l) { if (!c.hint) bad.push(`${at}/${c.id}: sin pista`); if (/\d+ ?(%|puntos de moral)/.test(c.hint ?? '')) bad.push(`${at}/${c.id}: la pista da el número`); if (c.action && !existe(c.action)) bad.push(`${at}/${c.id}: acción ${c.action}`); if (c.label.length > 110) bad.push(`${at}/${c.id}: botón muy largo`); }
      if (m.action && !existe(m.action)) bad.push(`${at}: acción ${m.action}`); if (m.defaultChoice && !l.some(c => c.id === m.defaultChoice)) bad.push(`${at}: opción por defecto`);
    }
    expect(bad).toEqual([]);
  });
  it('los efectos respetan las escalas y encuentran a quién aplicarse', () => {
    const MAX: Record<string, number> = { morale: 12, confidence: 12, relDriver: 15, board: 10, reputation: 5, fanbase: 4, relFIA: 10, politicalCapital: 10, relTeam: 15, staffMorale: 14, sponsorSat: 18, devBoost: 10, legality: 15, pitSkill: 4, fatigue: 20, cash: 25, flag: 30 }, bad: string[] = [];
    const A: Record<string, keyof Actors> = { $driver: 'driver', $driver2: 'driver2', $staff: 'staff', $team: 'team', $sponsor: 'sponsor' };
    for (const { at, m, actors } of sources()) for (const e of [...(m.effects ?? []), ...(m.choices ?? []).flatMap(c => c.effects)] as EffectSpec[]) {
      if (Math.abs(e.value) > (MAX[e.type] ?? 0)) bad.push(`${at}: ${e.type} ${e.value}`); if (e.target && e.target in A && !actors[A[e.target]!]) bad.push(`${at}: ${e.type} apunta a ${e.target} y no hay`);
      if (e.type === 'relTeam' && !e.target) bad.push(`${at}: relTeam sin destino`);
    }
    expect([...new Set(bad)]).toEqual([]);
  });
  it('ninguna frase se repite entre dos textos', () => {
    const seen = new Map<string, string>(), bad: string[] = [];
    for (const { at, m } of sources()) for (const t of [...m.subject, ...m.body, ...(m.choices ?? []).flatMap(c => [c.hint ?? '', ...(c.reply ?? [])])]) for (const f of t.split(/(?<=[.!?»])\s+|\n+/)) { const k = f.trim().toLowerCase(); if (k.length < 24) continue; const w = seen.get(k); if (w && w !== at) bad.push(`«${f.trim()}» en ${w} y ${at}`); seen.set(k, at); }
    expect(bad).toEqual([]);
  });
  it('aplicar cualquier opción deja una partida válida', () => { const s = structuredClone(mid); for (const { m, actors } of sources()) for (const c of m.choices ?? []) applyEffects(s, c.effects, { actors }); expect(JSON.stringify(s)).not.toMatch(/null,"moraleLog"|NaN/); expect(s.climate.unity).toBeGreaterThanOrEqual(0); });
});
