import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { EVENTS } from '../../src/content/events';
import { STORYLINES } from '../../src/content/storylines';
import { actorVars as rich } from '../../src/content/vars';
import { player } from '../../src/core/mgmt/common';
import { setContent } from '../../src/core/mgmt/world/content';
import { answerAll, game, play, testContent } from '../mgmt/world-fixture';
it('partidas', () => {
  const out: string[] = [], n: Record<string, number> = {};
  testContent(); setContent({ events: EVENTS, storylines: STORYLINES, actorVars: rich });
  for (const [seed, eq] of [[5, 'alpine'], [8, 'haas'], [13, 'mclaren'], [21, 'audi']] as const) {
    const s = game(seed, eq), ids = new Set<string>(); let i = seed; out.push(`\n######## ${eq}`);
    play(s, 730, (d) => { for (const m of d.inbox) { const src = String(m.vars?._src ?? ''); if (!src.startsWith('ev:') || ids.has(m.id)) continue; ids.add(m.id); n[src.slice(3)] = (n[src.slice(3)] ?? 0) + 1; out.push(`\n[${d.date}] ${src} · ${m.from} (${m.fromRole}) · ${m.subject}\n${m.body}${(m.choices ?? []).map((c) => `\n   - ${c.label} // ${c.hint}`).join('')}`);} answerAll(d, (k) => i++ % k); });
    out.push(`caja ${player(s).finance.cashM.toFixed(1)} directorio ${player(s).board.confidence}`, [...ids].length + ' sucesos');
  }
  writeFileSync(process.env.SAL!, out.join('\n') + '\n' + JSON.stringify(n)); writeFileSync(process.env.SAL! + '.json', JSON.stringify({ n, faltan: EVENTS.map((e) => e.id).filter((x) => !n[x]) }));
}, 170000);
