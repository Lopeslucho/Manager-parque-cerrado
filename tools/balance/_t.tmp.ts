import { Session } from '../../src/core/engine/session';
import { stubModules } from '../../src/core/engine/stubs';
import { createPlanner } from '../../src/core/engine/planner';
import { createRaceControl } from '../../src/core/engine/racecontrol';
import { createSetupModel } from '../../src/core/engine/setup';
import { createWeather } from '../../src/core/engine/weather';
import { raceConfig } from './strat-common';
const mods = { ...stubModules, weather: createWeather, control: createRaceControl, setup: createSetupModel, planner: createPlanner };
const cfg = raceConfig('monza', { kind: 'Q', seed: 1, dry: true }); const s = new Session(cfg, mods); const code=process.argv[2]!.split(','); const last:Record<string,string>={}; let nl:Record<string,number>={};
while(!s.finished){ s.step(1); for(const c of s.sim.cars){ if(!code.includes(c.entry.code))continue; const st=c.status+' '+c.lapType; if(st!==last[c.entry.code]){last[c.entry.code]=st;console.log(c.entry.code,'seg',s.sim.segment,'t',Math.round(s.sim.t),'left',Math.round(s.sim.timeLeft),st,c.tyre.set,'w',c.tyre.wear.toFixed(2),'next',Math.round((s.sim.planner as any).st.cars[c.idx].next));} if((nl[c.entry.code]??0)!==c.lapTimes.length){nl[c.entry.code]=c.lapTimes.length;console.log('   vuelta',c.lapTimes.at(-1)!.toFixed(2),'valid best',c.segBest.map(x=>x.toFixed(2)).join('/'));} } }
