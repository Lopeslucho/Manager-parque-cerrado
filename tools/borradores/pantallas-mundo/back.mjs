// calibración de outlook: corta temporadas archivadas en la fecha k y compara lo dicho con el final
import { readFileSync } from 'node:fs'; import { open, ready, DIR } from './lib.mjs';
const { b, p } = await open(); await ready(p); const seasons = [];
for (const f of ['merc-28', 'alpine-despido']) { const s = JSON.parse(readFileSync(`${DIR}/fx/${f}.json`)); for (const a of s.archive) for (const kind of ['teams']) seasons.push({ rows: a[kind].map((r) => ({ id: r.id, perRound: r.perRound, pos: r.pos })), n: a.rounds.length }); }
console.log(await p.evaluate(async (seasons) => {
  const { outlook } = await import('/src/ui/screens/clasificacion/comun.ts'), out = [];
  for (const [d, l] of [[0, 0], [0.3, 0.16], [0.55, 0.16], [0.8, 0.16], [0.55, 0.4], [0.8, 0.4], [1.1, 0.4]]) { let ll = 0, m = 0; const B = {};
    for (const [q, S] of seasons.entries()) for (const k of [3, 6, 10, 14, 18]) { const rounds = Array.from({ length: S.n }, (_, i) => ({ status: i < k ? 'done' : 'future', results: i < k ? { RACE: {} } : {} })), rows = S.rows.map((r) => ({ id: r.id, wins: 0, perRound: r.perRound, points: r.perRound.slice(0, k).reduce((a, x) => a + (x ?? 0), 0) })), o = outlook({ id: 'x' + q, season: { rounds, teams: rows } }, 'teams', 600, d, l);
      for (const r of S.rows) { const v = o.p[r.id]; ll -= Math.log(Math.max(0.002, v[r.pos - 1])); m++; const top = Math.max(...v), z = Math.min(9, Math.floor(top * 10)); (B[z] ??= [0, 0, 0]); B[z][0]++; B[z][1] += top; if (v.indexOf(top) === r.pos - 1) B[z][2]++; } }
    out.push(`drift ${d} lift ${l}: error ${(ll / m).toFixed(3)} | ` + Object.entries(B).map(([z, [n, t, h]]) => `${(t / n * 100).toFixed(0)}%→${(h / n * 100).toFixed(0)}% (${n})`).join('  ')); }
  return out.join('\n');
}, seasons)); await b.close();
