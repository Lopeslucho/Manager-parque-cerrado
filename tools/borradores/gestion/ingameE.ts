import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { options } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
import { advance } from '/home/user/manager-parque-cerrado/src/core/mgmt/advance'; import { simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/weekend'; import { quickSession } from '/home/user/manager-parque-cerrado/src/core/mgmt/quickResult'; import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session'; import { geom } from '/home/user/manager-parque-cerrado/tools/balance/common';
const runner=(cfg:any)=>{ const g=cfg.kind==='Q'||cfg.kind==='RACE'?geom(cfg.circuit.id):null; if(!g) return quickSession(cfg); const x=new Session({...cfg,geom:g}); x.runToEnd(); return x.result(); };
const play=(s:any,until:number,cb:any)=>{ let seen=0; while(s.year<until){ const x=advance(s,7); if(x.reason==='weekend') simulateWeekend(s,runner); while(s.year<until&&seen<s.season.current){cb(s,seen);seen++;} } };
import { readFileSync } from 'node:fs';
const cal=JSON.parse(readFileSync('/home/user/manager-parque-cerrado/src/core/data/json/calib2026.json','utf8'));
const B=[[1,6],[7,12],[13,18],[19,23]]; const G:any={},P:any={}; const pts:any={}, champ:string[]=[]; let pole=0,nr=0;
const [a,b]=[+process.argv[2]!,+process.argv[3]!];
for(let k=a;k<=b;k++){ const s=newGame(options(k,process.argv[4]??'haas')); play(s,2027,(g,i)=>{ const r=g.season.rounds[i]!,q=r.results.Q!; if(r.results.RACE!.classification[0]!.gridPos===1)pole++; nr++; if(q.weatherSummary.rainShare) return; const ti=B.findIndex(x=>i+1>=x[0]!&&i+1<=x[1]!); if(ti<0) return;
  const c=q.classification,p=c[0]!.segmentTimes!.at(-1)!,seg=[0,1,2].map(j=>Math.min(...c.map(x=>x.segmentTimes?.[j]??0).filter(x=>x>0))); const seen=new Set();
  c.forEach((x,n)=>{ const t=x.segmentTimes!.at(-1)!; ((P[n+1]??=[[],[],[],[]])[ti]).push((t/p-1)*100); if(!seen.has(x.teamId)){seen.add(x.teamId); const j=x.segmentTimes!.length-1; ((G[x.teamId]??=[[],[],[],[]])[ti]).push((t/seg[j]!-1)*100);} }); });
 const z=s.archive.find(z=>z.year===2026)!; champ.push(z.teams[0]!.id); z.teams.forEach((t:any,i:number)=>{ (pts[t.id]??=[]).push(t.points??0); }); }
const m=(x:number[])=>x.length?x.reduce((p,q)=>p+q,0)/x.length:NaN; const R=cal.races.filter((r:any)=>r.quali==='dry');
console.log('equipo       tramo: juego/real (déficit con el mejor de su tanda)            puntos juego/real'); const rp=Object.fromEntries(cal.standings.constructors.map((x:any)=>[x[0],x[1]]));
for(const t of Object.keys(G).sort((x,y)=>m(G[x].flat())-m(G[y].flat()))) console.log(t.padEnd(12),B.map((q,i)=>m(G[t][i]).toFixed(2)+'/'+m(R.filter((r:any)=>r.round>=q[0]!&&r.round<=q[1]!&&r.teamGap[t]).map((r:any)=>r.teamGap[t][1])).toFixed(2)).join('  '),'   ',m(pts[t]).toFixed(0)+'/'+(rp[t]??'?'));
console.log([2,3,5,10,15,20].map(n=>'P'+n+' '+m(P[n].flat()).toFixed(2)+'/'+m(R.map((r:any)=>r.pGap[n-1]).filter((x:any)=>x!=null)).toFixed(2)).join('  '),' gana la pole',(100*pole/nr).toFixed(0)+'%','campeones',champ.join(' '));
