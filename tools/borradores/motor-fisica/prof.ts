import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session.ts';
const cfg = raceConfig('monza', { seed: 1, dry: true, weatherSeed: 1 } as any);
for (let k = 0; k < 3; k++) { const t0 = performance.now(); const s = new Session(cfg); const t1 = performance.now(); s.runToEnd(); console.log((t1 - t0).toFixed(0), (performance.now() - t1).toFixed(0)); }
