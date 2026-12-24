import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session.ts';
const g: number[][] = [[], [], [], [], [], []]; const la: number[][] = g.map(() => []), re: number[][] = g.map(() => []);
for (let k = 1; k <= 12; k++) { const s = new Session(raceConfig('monza', { seed: k, weatherSeed: k, dry: true, laps: 3 } as any)); const S = s.sim; while (S.phase !== 'running') S.step(); const c = S.order.slice(0, 6).map(i => S.cars[i]!); const d0 = c.map(x => x.dist);
  const show = k === 1; for (const t of [1, 2, 3, 4, 6]) { while (S.t < S.raceStart + t) S.step(); if (show) console.log('t', t, c.map(x => `${(x.dist - d0[c.indexOf(x)]!).toFixed(1)}m v${x.v.toFixed(1)} d${x.d.toFixed(1)}`).join(' | ')); } c.forEach((x, i) => { g[i]!.push(x.dist - d0[i]!); la[i]!.push(x.launch); re[i]!.push(x.react); }); }
const avg = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length; const sd = (x: number[]) => Math.sqrt(avg(x.map(v => (v - avg(x)) ** 2)));
console.log('avance a 6 s por puesto de grilla', g.map(x => avg(x).toFixed(1) + '±' + sd(x).toFixed(1)).join(' ')); console.log('launch', la.map(x => avg(x).toFixed(3) + '±' + sd(x).toFixed(3)).join(' '), 'react', re.map(x => avg(x).toFixed(3)).join(' '));
