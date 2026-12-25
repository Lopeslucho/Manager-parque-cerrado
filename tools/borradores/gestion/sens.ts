import { writeFileSync } from 'node:fs';
import { circuitIds } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session';
const part=+process.argv[2]!, out=process.argv[3]!; const V:[string,string,number][]=[['base','',0],['car','aeroLow',10],['car','aeroMid',10],['car','aeroHigh',10],['car','dragEff',10],['car','mech',10],['car','brakes',10],['car','tyreWarm',10],['car','weightOver',10],['pu','icePower',10],['pu','ersDeploy',10],['pu','ersHarvest',10],['attrs','pace',-10]];
const res:any={}; const ids=circuitIds().filter((_,i)=>i%2===part);
const run=(id:string,v:[string,string,number])=>{ const cfg=raceConfig(id,{kind:'Q',seed:7,weatherSeed:7,dry:true} as any); for(const e of cfg.entries as any[]){ if(v[1]) { e[v[0]]={...e[v[0]],[v[1]]:e[v[0]][v[1]]+v[2]}; } } const s=new Session(cfg); s.runToEnd(); const m:Record<string,number>={}; for(const c of s.result().classification){ const t=(c.segmentTimes??[])[0]; if(t&&t>0) m[c.driverId]=t; } return m; };
for(const id of ids){ const b=run(id,V[0]!); for(const v of V.slice(1)){ const x=run(id,v); const d=Object.keys(b).filter(k=>x[k]).map(k=>(x[k]!/b[k]!-1)*85/10*Math.sign(v[2])).sort((p,q)=>p-q); const c=d.slice(3,-3); (res[v[1]]??={})[id]=c.reduce((p,q)=>p+q,0)/c.length; } }
writeFileSync(out,JSON.stringify(res));
