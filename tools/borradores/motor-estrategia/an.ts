import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session';
import { defaultModules } from '/home/user/manager-parque-cerrado/src/core/engine/modules';
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { readFileSync } from 'node:fs';
const real = JSON.parse(readFileSync('/home/user/manager-parque-cerrado/src/core/data/json/strategyStats.json','utf8')).circuits;
const n=Number(process.argv[2]??2), ids=(process.argv[3]??'monza,spa,barcelona,jeddah,miami,singapore,hungaroring,mexico').split(',');
const T={plan:0,act:0,real:0,k:0,cl:0,nc:0}; const sc:number[]=[], ages:number[]=[], left:number[]=[]; let scn=0; const why=new Map<string,number>();
for(const id of ids){ let ps=0,as=0,c0=0,clean=0,cleanN=0; for(let s=0;s<n;s++){ const cfg=raceConfig(id,{seed:s+1,dry:true}); const ses=new Session(cfg,defaultModules); const sim=(ses as any).sim??ses; const cars=(sim as any).cars; const p0=cars.map((c:any)=>c.plan?c.plan.stints.length-1:0);
 ses.runToEnd(); const r=ses.result(); const N=r.laps??cfg.circuit.laps; const flags=r.events.filter((e:any)=>e.type==='scStart'||e.type==='vscStart'); if(process.argv[4]) console.log(id,s+1,flags.map((e:any)=>`${e.type}@${e.lap}`).join(' '));
 for(const e of flags){ const box=r.events.filter((x:any)=>x.type==='message'&&x.data?.textKey==='radio.box'&&x.data.why===(e.type==='scStart'?'sc':'vsc')&&x.t>=e.t&&x.t<e.t+240).length; if(process.argv[4])console.log('   entran',box); if(e.type==='scStart'){scn++;sc.push(box);} }
 for(const e of r.events) if(e.type==='message'&&e.data?.textKey==='radio.box'){const k=String(e.data.why);why.set(k,(why.get(k)??0)+1);}
 for(const c of r.classification){ if(c.status==='dnf')continue; const i=cfg.entries.findIndex((e:any)=>e.driverId===c.driverId); ps+=p0[i];as+=c.stops;c0++; if(!flags.length){clean+=c.stops;cleanN++;} } }
 console.log(id.padEnd(13),'plan',(ps/c0).toFixed(2),'hechas',(as/c0).toFixed(2),'real',real[id]?.stops?.avg, 'sin neutral.',cleanN?(clean/cleanN).toFixed(2):'—'); T.plan+=ps/c0;T.act+=as/c0;T.real+=real[id]?.stops?.avg??0;T.k++; }
console.log('TOTAL plan',(T.plan/T.k).toFixed(2),'hechas',(T.act/T.k).toFixed(2),'real',(T.real/T.k).toFixed(2),'entradas por SC',(sc.reduce((a,b)=>a+b,0)/Math.max(1,scn)).toFixed(1),[...why].map(([k,v])=>`${k} ${(v/T.k/n).toFixed(1)}`).join(' '));
