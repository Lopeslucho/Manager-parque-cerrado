import * as S from '/home/user/manager-parque-cerrado/src/core/engine/setup';
import { circuit } from '/home/user/manager-parque-cerrado/tests/engine/strat-fixtures';
import { Rng } from '/home/user/manager-parque-cerrado/src/core/util/rng';
const car={aeroLow:60,aeroMid:60,aeroHigh:60,dragEff:60,mech:60,brakes:60,tyreDeg:60,tyreWarm:60,cooling:62,following:60,reliability:60,weightOver:4};
const A={base:[] as number[],prep:[] as number[],fin:[] as number[],cont:0,n:0,know:[] as number[]};const q=(a:number[],p:number)=>[...a].sort((x,y)=>x-y)[Math.floor(p*(a.length-1))].toFixed(3);
for (let i=0;i<400;i++){ const c=circuit({id:'c'+i%20,downforce:20+(i*37)%75,powerSens:20+(i*53)%75,street:i%5===0,refPole:75+(i%30)}); const e={driverId:'d'+i%22,teamId:'t'+i%11,car,traits:i%6?[]:['lateBraker'],aggression:(i*31)%100};
 const cond={airTemp:23,trackTemp:38,wetness:0}, o=S.setupOptimum(c,2026,e,cond), el=S.roughElasticity(c);
 A.base.push(S.setupEffect(c,o,S.BASE_SETUP,el).lapDelta); const kn=S.initialKnowledge(c,2026,e,.6,i); A.prep.push(S.setupEffect(c,o,S.suggestSetup(kn),el).lapDelta);
 const r=new Rng(i); for(const [p,n] of [['setup',14],['longRun',14],['aeroTest',6],['setup',12],['qualiSim',4],['longRun',16],['qualiSim',6]] as const) for(let j=0;j<n;j++) S.learnLap(kn,o,p,75,70,new Set(),r,1,S.weekendBias(i,e.driverId,75,70));
 A.fin.push(S.setupEffect(c,o,S.suggestSetup(kn),el).lapDelta); A.know.push(S.knowledgeLevel(kn)); for(const k of S.SETUP_KEYS){A.n++; if(o[k]>=kn[k].lo-.5&&o[k]<=kn[k].hi+.5)A.cont++;} }
for (const k of ['base','prep','fin','know'] as const) console.log(k,'p10',q(A[k],.1),'med',q(A[k],.5),'p90',q(A[k],.9)); console.log('contiene óptimo',(A.cont/A.n).toFixed(2));
const c=circuit(),e={driverId:'d',teamId:'t',car,traits:[],aggression:50},o=S.setupOptimum(c,2026,e,{airTemp:23,trackTemp:38,wetness:0}),el=S.roughElasticity(c); console.log(el);
for (const k of S.SETUP_KEYS) for (const d of [-30,-10,10,30]) { const x=S.setupEffect(c,o,{...o,[k]:o[k]+d},el); console.log(k,d,Object.entries(x).filter(([k])=>k!=='dev').map(([k,v])=>k+' '+(v as number).toFixed(3)).join(' ')); }
const bad={...o,frontWing:o.frontWing-20,rideHeight:o.rideHeight-18}; const r=new Rng(5); console.log(S.driverFeedback(S.setupEffect(c,o,bad,el),85,r));
