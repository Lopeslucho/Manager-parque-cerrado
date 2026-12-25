import { circuitIds, circuit, geom, RULES26 } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { teams, pus } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { buildTrack } from '/home/user/manager-parque-cerrado/src/core/engine/track';
import { calibrate, quickLap } from '/home/user/manager-parque-cerrado/src/core/engine/laptime';
import { carScore, PCT_PER_POINT } from '/home/user/manager-parque-cerrado/src/core/mgmt/quickResult';
import { lapValue, puLapValue } from '/home/user/manager-parque-cerrado/src/core/mgmt/tech/lapgain';
const A:any={}; let e1=0,e2=0,n=0;
for(const id of circuitIds()){ const c=circuit(id),t=buildTrack(geom(id)!),cal=calibrate(t,c,RULES26);
 const P=teams.map(x=>quickLap(t,cal,x.car,pus.find(p=>p.id===x.pu)!.ratings,c,RULES26).time), Q=teams.map(x=>-carScore(x.car,pus.find(p=>p.id===x.pu)!.ratings,c)*PCT_PER_POINT), L=teams.map(x=>-(lapValue(x.car,{circuit:id})+puLapValue(pus.find(p=>p.id===x.pu)!.ratings,id))/85*100);
 const mp=P.reduce((a,b)=>a+b)/11; const p=P.map(x=>(x/mp-1)*100), nz=(v:number[])=>{const m=v.reduce((a,b)=>a+b)/11;return v.map(x=>x-m);}; const q=nz(Q),l=nz(L);
 teams.forEach((x,i)=>{ (A[x.id]??=[[],[],[]]); A[x.id][0].push(p[i]);A[x.id][1].push(q[i]);A[x.id][2].push(l[i]); e1+=(q[i]!-p[i]!)**2;e2+=(l[i]!-p[i]!)**2;n++; }); }
const m=(a:number[])=>a.reduce((x,y)=>x+y,0)/a.length;
for(const k in A) console.log(k.padEnd(12),'vuelta pura',m(A[k][0]).toFixed(2),'quick',m(A[k][1]).toFixed(2),'fabrica',m(A[k][2]).toFixed(2)); console.log('rms por pista: quick',Math.sqrt(e1/n).toFixed(3),'fabrica',Math.sqrt(e2/n).toFixed(3));
