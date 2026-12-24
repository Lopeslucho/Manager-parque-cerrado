import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session.ts';
import { defaultModules } from '/home/user/manager-parque-cerrado/src/core/engine/modules.ts';
const s = new Session(raceConfig('monza', { seed: 1, player: 'alpine' } as any), defaultModules as any);
s.step(200); let t = performance.now(); for (let i = 0; i < 20000; i++) s.frame(); console.log('frame us', (performance.now() - t) / 20); t = performance.now(); s.step(1000); console.log('1000 s in ms', performance.now() - t);
const f = s.frame(); console.log(f.phase, f.lap, f.order.slice(0,5), f.cars[0]!.dist, f.cars[0]!.lap, f.cars[0]!.s);
