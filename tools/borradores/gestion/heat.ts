import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { options, play } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
import * as sp from '/home/user/manager-parque-cerrado/src/core/mgmt/business/sponsors';
const s=newGame(options(1,'williams')); const show=(l:string)=>{ console.log(l); for(const t of s.teamOrder){ const f=s.teams[t]!.finance; const act=f.deals.filter(d=>d.from<=s.year&&d.until>=s.year); console.log('  ',t.padEnd(12),'potencial',sp.marketPotentialM(s,t).toFixed(0),'firmado',act.reduce((a,d)=>a+d.annualM,0).toFixed(0),'n',act.length,'libres',[...Array(sp.SLOTS?.length??7).keys()].filter(i=>(sp as any).slotFree?.(s.teams[t]!,i,s.year,s.year)).length,'vencen26',act.filter(d=>d.until===s.year).reduce((a,d)=>a+d.annualM,0).toFixed(0)); } };
show('2026-01'); play(s,2028,()=>{}); show('2028-01');
