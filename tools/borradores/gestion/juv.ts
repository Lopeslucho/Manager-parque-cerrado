import '/home/user/manager-parque-cerrado/src/core/mgmt/subsystems';
import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame'; import { options } from '/home/user/manager-parque-cerrado/tools/balance/season-report'; import { ageOf, overall } from '/home/user/manager-parque-cerrado/src/core/mgmt/people/model'; import { createDriver } from '/home/user/manager-parque-cerrado/src/core/mgmt/people/gen';
const s=newGame(options(1,'williams')); const m=(v:number[])=>(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1), q=(v:number[],p:number)=>[...v].sort((a,b)=>a-b)[Math.floor(p*(v.length-1))]!.toFixed(0);
const show=(n:string,l:any[])=>{const o=l.map(overall),p=l.map(d=>d.potential),a=l.map(d=>ageOf(s,d)); console.log(n,l.length,'nivel',m(o),q(o,.1),q(o,.9),'pot',m(p),q(p,.1),q(p,.5),q(p,.9),q(p,1),'edad',m(a),'growth',m(l.map(d=>d.growthRate)));};
for(const k of ['f2','f3'] as const) show(k,s.juniors[k].teams.flatMap(t=>t.drivers).map(i=>s.drivers[i]!));
show('otros',Object.values(s.drivers).filter(d=>d.series==='OTHER')); show('camada',Array.from({length:400},()=>createDriver(s,{series:'F3'})));
