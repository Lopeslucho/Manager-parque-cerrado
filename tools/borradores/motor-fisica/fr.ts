import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common.ts';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session.ts';
const s = new Session({ ...raceConfig('spa', { seed: 2, weatherSeed: 2, player: 'ferrari' } as any), startWetness: 0.5 }); s.step(700); const f = s.frame(); console.log('sectorWet', f.sectorWet, 'wetness', f.wetness.toFixed(2)); console.log('con plan', f.cars.filter(c => c.plan).length, JSON.stringify(f.cars[0]!.plan)?.slice(0, 180));
