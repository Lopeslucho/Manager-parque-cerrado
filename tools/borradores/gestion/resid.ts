import { writeFileSync, readFileSync } from 'node:fs';
const R='/home/user/manager-parque-cerrado/';
import { circuitIds, circuit, geom, RULES26 } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session';
import { quickSession } from '/home/user/manager-parque-cerrado/src/core/mgmt/quickResult';
import { buildTrack } from '/home/user/manager-parque-cerrado/src/core/engine/track';
import { calibrate, quickLap } from '/home/user/manager-parque-cerrado/src/core/engine/laptime';
const [from,to,out]=[+process.argv[2]!,+process.argv[3]!,process.argv[4]!]; const rows:any[]=[];
for(const id of circuitIds()){ const c=circuit(id), t=buildTrack(geom(id)!), cal=calibrate(t,c,RULES26);
 for(let k=from;k<=to;k++){ const cfg=raceConfig(id,{kind:'Q',seed:k,weatherSeed:k,dry:true} as any); const pure=cfg.entries.map(e=>quickLap(t,cal,e.car,e.pu as any,c,RULES26).time), m=Math.min(...pure);
  const s=new Session(cfg); s.runToEnd(); const r=s.result(), q=quickSession(cfg);
  for(const [w,x] of [['e',r],['q',q]] as any){ for(const y of x.classification){ rows.push([id,k,w,y.driverId,y.teamId,+((pure[y.idx]!/m-1)*100).toFixed(3),(y.segmentTimes??[]).map((z:number)=>+z.toFixed(3)),+(m).toFixed(3)]); } } } }
writeFileSync(out,JSON.stringify(rows));
