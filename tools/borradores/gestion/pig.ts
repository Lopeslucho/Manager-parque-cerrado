import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { options, play } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
let n=0,win=0,l1=0,wl=0,pf=0; const why:any={}; const fits:number[]=[];
for(let k=11;k<=18;k++){ const s=newGame(options(k,'haas')); play(s,2027,(g,i)=>{ const r=g.season.rounds[i]!.results.RACE!; if(r.weatherSummary.rainShare) return; const w=r.classification[0]!, p=r.classification.find(c=>c.gridPos===1)!; if(!p) return; const q=g.season.rounds[i]!.results.Q!.classification[0]!; if(q.driverId!==p.driverId) pf++; n++; const lead=p.positions[0]===1; if(lead)l1++; if(w===p){win++; if(lead)wl++;} else { const y=p.status==='dnf'?'abandono':p.pos+' '+(p.teamId===w.teamId?'compañero':'rival')+(p.stops!==w.stops?' otra estrategia':''); why[y]=(why[y]??0)+1; } }); }
console.log(n,'gana pole',win/n,'lidera v1',l1/n,'gana si lidera',wl/l1,'poles penalizados',pf,why);
