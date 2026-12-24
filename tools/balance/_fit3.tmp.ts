import { raceConfig, rounds } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { StratModel, optimise, preTraffic, optionValue, stopRiskOf, TableCache, TRUE_BELIEF } from '/home/user/manager-parque-cerrado/src/core/engine/stratmodel';
import { COMPOUNDS } from '/home/user/manager-parque-cerrado/src/core/engine/tyres';
import { geom } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { Rng } from '/home/user/manager-parque-cerrado/src/core/util/rng';
// reparto real 2026 de vueltas S/M/H y paradas (carreras secas)
const T: Record<string,[number,number,number,number]>={'yas-marina':[62,36,2,1.79],'albert-park':[13,28,59,1.5],'red-bull-ring':[11,43,46,2.17],baku:[52,48,0,1.2],barcelona:[12,25,63,2.5],spa:[10,26,64,1.4],silverstone:[10,50,41,2.0],shanghai:[2,19,79,1.3],zandvoort:[33,19,49,2.1],hungaroring:[24,27,47,2.1],monza:[10,40,51,1.2],suzuka:[0,44,55,1.15],'las-vegas':[53,47,0,1.2],mexico:[60,36,4,1.65],miami:[6,49,45,1.11],lusail:[0,37,63,1.9],singapore:[56,44,0,1.22],madring:[8,16,76,1.22],cota:[39,17,43,1.47]};
const cs=rounds.filter(r=>T[r.circuit]&&geom(r.circuit)).map(r=>{const cfg=raceConfig(r.circuit,{dry:true});const cl=cfg.circuit.climate.find(c=>c.month===cfg.month)!;return{id:r.circuit,cfg,m:new StratModel(cfg),cond:{track:Math.min(cl.trackMax,50)-3,air:cl.airMax-1,water:0}}});
const base=structuredClone(COMPOUNDS);
export function evalP(show=false){let err=0;for(const c of cs){const e=c.cfg.entries[6]!;const all=optimise(c.m,{entry:e,belief:TRUE_BELIEF,cond:c.cond,lap:1,sets:e.tyreSets,usedCompounds:new Set(),rainUsed:false,stopsDone:0,maxStops:3,traffic:preTraffic(c.m),option:optionValue(c.m),stopRisk:stopRiskOf(e)},new TableCache(c.m,e));
 const w={S:0,M:0,H:0} as Record<string,number>;let st=0,sum=0;for(const p of all.slice(0,14)){const k=Math.exp(-p.margin/3);sum+=k;st+=k*p.stops;let f=0;p.kinds.forEach((x,j)=>{w[x]!+=k*(p.ends[j]!-f);f=p.ends[j]!;});}
 const t=T[c.id]!,s=[w.S,w.M,w.H].map(x=>x!/sum/c.m.N*100);st/=sum;const er=(Math.abs(s[0]!-t[0])+Math.abs(s[1]!-t[1])+Math.abs(s[2]!-t[2]))/200+Math.abs(st-t[3])*0.6;err+=er;
 if(show)console.log(c.id.padEnd(14),c.cfg.compounds.join(''),'modelo S/M/H',s.map(x=>x!.toFixed(0)).join('/'),'par',st.toFixed(2),'| real',t.slice(0,3).join('/'),t[3],'|',all[0]!.kinds.map((k,j)=>k+all[0]!.ends[j]).join('-'),'e',er.toFixed(2));}return err/cs.length;}

const K=['C1','C2','C3','C4','C5'] as const; let dW=0, slope=1;
for(const c of cs){const o=c.m.pace.bind(c.m),w=c.m.wear.bind(c.m);const cw0=0.42+1.16*c.cfg.circuit.tyreWear/100;(c.m as any).pace=(e:any,t:any,k:any)=>o(e,t,k)+c.cfg.circuit.refPole*dW*(0.86*t.wear+0.077*Math.min(1,8*t.wear));(c.m as any).wear=(...a:any[])=>(w as any)(...a)*(1+slope*(cw0-1))/cw0;}
const st=JSON.parse((await import('node:fs')).readFileSync('/home/user/manager-parque-cerrado/src/core/data/json/strategyStats.json','utf8')).circuits;
for(const c of cs){const r=st[c.id];if(r?.stops)T[c.id]![3]=(T[c.id]![3]+r.stops.avg)/2;}
function apply(x:number[]){K.forEach((k,i)=>{const d=i-2;COMPOUNDS[k].pace=-x[0]!*d*(1+x[5]!*d);COMPOUNDS[k].wear=x[1]!*Math.pow(x[2]!,d);});dW=0.0255*(x[3]!-1);slope=x[4]!;}
import { lapsToCliff, compoundOf } from '/home/user/manager-parque-cerrado/src/core/engine/stratmodel';
function lives(){const o:Record<string,number[]>={S:[],M:[],H:[]};for(const c of cs)for(const k of ['S','M','H'] as const)o[k]!.push(lapsToCliff(c.m,c.cfg.entries[6]!,{kind:k,compound:compoundOf(c.cfg,k)!,wear:0,age:0},c.cond,8));return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.sort((a,b)=>a-b)[v.length>>1]!])) as Record<string,number>;}
function L(x:number[]){apply(x);const l=lives();return evalP()+0.012*(Math.abs(l.S!-28)+Math.abs(l.M!-33)+Math.abs(l.H!-39))/1;}
const lo=[0.0015,0.010,1.08,1,0.5,-0.1],hi=[0.0055,0.026,1.4,2.6,1.4,0.25];const r=new Rng(5);let best=[0.003,0.017,1.2,1.5,1,0],be=L(best);console.log('ini',be);
for(let i=0;i<Number(process.argv[2]??300);i++){const g=i<90;const x=best.map((b,j)=>Math.min(hi[j]!,Math.max(lo[j]!,g?r.range(lo[j]!,hi[j]!):b+r.normal(0,(hi[j]!-lo[j]!)*(i<220?0.12:0.05)))));const e=L(x);if(e<be){be=e;best=x;}}
console.log('mejor',be,'paso',best[0]!.toFixed(5),'desgC3',best[1]!.toFixed(4),'razon',best[2]!.toFixed(3),'WEARLOSS x',best[3]!.toFixed(2),'pend circuito',best[4]!.toFixed(2),'curv',best[5]!.toFixed(3));L(best);console.log(lives());evalP(true);console.log(K.map(k=>`${k} ${COMPOUNDS[k].pace.toFixed(4)} ${COMPOUNDS[k].wear.toFixed(4)}`).join(' | '));
if(process.argv[3]){const f=process.argv[3].split(',').map(Number);console.log('fijo',L(f),lives());evalP(true);}
