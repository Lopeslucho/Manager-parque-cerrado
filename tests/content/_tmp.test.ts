import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { pickPress, pressArticle, pressHeadline } from '../../src/content/press';
import { actorVars } from '../../src/content/vars';
import { setContent } from '../../src/core/mgmt/world/content';
import { answerAll, game, play, testContent } from '../mgmt/world-fixture';
it('explora', () => {
  const out: string[] = []; testContent(); setContent({ pressHeadline, pressArticle, actorVars, pickPress: (s, c, n, r, a) => { const l = pickPress(s, c, n, r, a); for (const q of l) out.push(`${s.date} ${s.playerTeam} ${c} [${q.def.id}] ${q.outlet}: ${q.text}`); if (!l.length) out.push(`${s.date} ${c} VACIA`); return l; } });
  for (const [seed, team] of [[101, 'mercedes'], [102, 'mclaren'], [103, 'mercedes'], [104, 'red-bull'], [105, 'ferrari'], [106, 'mercedes']] as const) { let s; try { s = game(seed, team); } catch { out.push(`sin ${team}`); continue; } play(s, 300, g => answerAll(g, (n, i) => (i * 7 + seed) % n)); out.push(...s.news.filter(n => !/^[a-z]+\.[a-z]/.test(n.headline)).slice(-12).map(n => `   NOTA ${n.outlet}: ${n.headline} — ${n.body}`)); }
  writeFileSync('/tmp/claude-0/s/446207330628/scratchpad/guion/explora.txt', out.join('\n'));
}, 170_000);
