import { raceConfig, rounds } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { StratModel, racePlans, lapsToCliff, compoundOf } from '/home/user/manager-parque-cerrado/src/core/engine/stratmodel';
import { geom } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { readFileSync } from 'node:fs';
const st=JSON.parse(readFileSync('/home/user/manager-parque-cerrado/src/core/data/json/strategyStats.json','utf8')).circuits;
for (const r of rounds) { if(!geom(r.circuit)){console.log('sin',r.circuit);continue;} const cfg=raceConfig(r.circuit,{dry:true}); const m=new StratModel(cfg); const cl=cfg.circuit.climate.find(c=>c.month===cfg.month)!; const cond={track:Math.min(cl.trackMax,52)-2,air:cl.airMax-1,water:0};
 const e=cfg.entries[6]!; const t0=performance.now(); const ps=racePlans(cfg,e,undefined,cond,m); const ms=performance.now()-t0; const s=st[r.circuit];
 console.log(r.circuit.padEnd(15),r.compounds.join(''),'N',m.N,'loss',m.loss.green,'pista',cond.track,'vida S/M/H',(['S','M','H'] as const).map(k=>lapsToCliff(m,e,{kind:k,compound:compoundOf(cfg,k)!,wear:0,age:0},cond,1)).join('/'),'real paradas',s?.stops?.avg,'1ª',s?.firstStop?.frac,'|',ps.map(p=>p.stints.map(x=>x.kind+x.endLap).join('-')+' +'+(p.expectedTime!-ps[0]!.expectedTime!).toFixed(1)+' r'+p.risk!.toFixed(2)).join('  '),ms.toFixed(1)+'ms'); }
