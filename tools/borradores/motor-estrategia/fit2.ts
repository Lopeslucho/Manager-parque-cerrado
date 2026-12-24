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
const K=['C1','C2','C3','C4','C5'] as const;
function apply(x:number[]){ // x: pasoPace, curv, wearC3, razón, curvW
  K.forEach((k,i)=>{const d=i-2;COMPOUNDS[k].pace=-x[0]!*d*(1-x[1]!*d);COMPOUNDS[k].wear=x[2]!*Math.pow(x[3]!,d+x[4]!*d*d);});}
const Q=(x:number[])=>{apply(x);return evalP();};for(const st of [0.0025,0.003,0.0035,0.004]){let b:any=[9];for(const cu of [-0.06,0,0.06,0.12])for(const w of [0.018,0.021,0.024,0.027])for(const q of [1.15,1.22,1.3,1.4,1.5]){const e=Q([st,cu,w,q,0]);if(e<b[0])b=[e,cu,w,q];}console.log('paso',st,b);} apply([0.003,0.0,0.024,1.25,0]);console.log(evalP(true));process.exit(0);
const r=new Rng(3);let best=[0.0052,0.03,0.0275,1.24,0],be=1e9;const lo=[0.002,-0.1,0.015,1.1,-0.06],hi=[0.0075,0.15,0.032,1.55,0.06];
for(let i=0;i<Number(process.argv[2]??200);i++){const s=i<60?1:0.25;const x=best.map((b,j)=>Math.min(hi[j]!,Math.max(lo[j]!,i<60?r.range(lo[j]!,hi[j]!):b+r.normal(0,(hi[j]!-lo[j]!)*0.12*s*2))));apply(x);const e=evalP();if(e<be){be=e;best=x;}}
apply(best);console.log('mejor',be,best.map(v=>v.toFixed(5)));evalP(true);console.log(K.map(k=>`${k} pace ${COMPOUNDS[k].pace.toFixed(4)} wear ${COMPOUNDS[k].wear.toFixed(4)}`).join(' | '));
