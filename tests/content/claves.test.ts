/** Lista sola las claves de texto que usa el motor (recorriendo el código y una partida) y avisa cuáles quedaron sin escribir. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { explainKey } from '../../src/content/explain';
import { MOMENTS } from '../../src/content/documentary';
import { player } from '../../src/core/mgmt/common';
import type { GameState } from '../../src/core/types/game';
import { answerAll, game, play } from '../mgmt/world-fixture';

const files = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.ts$/.test(f) ? [p] : []; });
const SRC = files('src/core').map(p => ({ p, t: readFileSync(p, 'utf8') }));
/** familias que se leen con explain.ts */
const FAM = 'res|mor|board|spo|dev|led|fac|warn|concept|upd|hz|doc|dec|com|commit|neg|mkt|src|rum|sco|people|pen|cap|sale|job|goal|fan|tech';
const claves = (fam: string): Map<string, string> => { const out = new Map<string, string>(), re = new RegExp(`['"\`]((?:${fam})\\.[A-Za-z0-9_.+]*[A-Za-z0-9])['"\`]`, 'g'); for (const { p, t } of SRC) for (const m of t.matchAll(re)) out.set(m[1]!, p); return out; };
/** no son claves completas o no se leen acá: prefijos que llevan .good/.bad, ids de propuestas, sucesos de reloj y noticias (`tech.*`, ver press.test.ts) */
const NO = /^(dec\.(outcome|gone)$|cap\.(up|down)$|tech\.(?!partGain|launchS)|res\.(pace|quali|start|pit|strategy|sc|tyres|setup|rain|power|driver)$|mkt\.(winning|money|project|loyalty)$)/;
const muerta = (k: string, v = {}): boolean => { const r = explainKey(k, v); return r === k || /[{}]|undefined|NaN/.test(r); };

describe('claves del motor', () => {
  it('cada clave escrita en src/core tiene su frase', () => {
    const mal = [...claves(FAM)].filter(([k]) => !NO.test(k) && muerta(k)).map(([k, p]) => `${k} (${p.replace('src/core/', '')})`); expect(mal).toEqual([]);
  });
  it('una partida larga no muestra ninguna clave pelada', () => {
    const s = game(17, 'haas'), vistas = new Map<string, Record<string, string | number>>(), V = (k: unknown, v?: unknown): void => { if (typeof k === 'string' && /^[a-z]+(\.[\w+]+)+$/i.test(k)) vistas.set(k, (v ?? {}) as Record<string, string | number>); };
    const ver = (g: GameState): void => {
      const t = player(g); for (const d of Object.values(g.drivers)) for (const m of d.moraleLog ?? []) V(m.reasonKey, m.vars); for (const h of t.board.history) V(h.reasonKey); for (const l of t.finance.ledger) V(l.noteKey, l.vars);
      for (const d of g.decisions) { V(d.summaryKey, d.vars); V(d.causeKey, d.vars); } for (const c of g.commitments) V(c.textKey, c.vars); for (const n of g.market.negotiations) for (const x of n.log) V(x.textKey, x.vars); for (const h of g.horizon ?? []) V(h.textKey, h.vars);
      for (const r of Object.values(g.market.reports ?? {})) for (const k of r.notesKeys ?? []) V(k); for (const l of Object.values(g.debriefs)) for (const e of l) V(e.key, e.vars);
    };
    play(s, 230, d => { answerAll(d); ver(d); }); const mal = [...vistas].filter(([k, v]) => muerta(k, v) || /—/.test(explainKey(k, v))).map(([k, v]) => `${k} ${JSON.stringify(v)} → ${explainKey(k, v)}`);
    expect(vistas.size).toBeGreaterThan(60); expect(mal).toEqual([]);
  }, 180_000);
  it('las escenas del documental no quedan con llaves', () => { for (const [k, l] of Object.entries(MOMENTS)) for (const t of l) expect(t.length, k).toBeGreaterThan(30); });
});
