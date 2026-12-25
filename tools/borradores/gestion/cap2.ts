import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { options } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
import { advance } from '/home/user/manager-parque-cerrado/src/core/mgmt/advance'; import { simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/weekend'; import { quickSession } from '/home/user/manager-parque-cerrado/src/core/mgmt/quickResult';
import { committedCapM } from '/home/user/manager-parque-cerrado/src/core/mgmt/business/flows';
import { techBudget } from '/home/user/manager-parque-cerrado/src/core/mgmt/business/plan';
const [k,id,y]=[+process.argv[2]!,process.argv[3]!,+process.argv[4]!]; const s=newGame(options(k,'haas')); let last='';
let prev:any={};
while(s.year<=y){ const x=advance(s,1); if(x.reason==='weekend') simulateWeekend(s,quickSession); if(s.year===y&&s.date.slice(0,7)!==last&&+s.date.slice(5,7)>=7){ last=s.date.slice(0,7); const f=s.teams[id]!.finance, c=committedCapM(s,id); const by:any={}; for(const l of f.ledger) if(l.inCap&&l.date.startsWith(String(y))) by[l.cat]=(by[l.cat]??0)-l.amountM; const d=Object.fromEntries(Object.entries(by).map(([q,v]:any)=>[q,+(v-(prev[q]??0)).toFixed(1)]).filter(q=>q[1])); prev=by; console.log(s.date,'gastado',f.capSpentM.toFixed(1),'comprometido',c.toFixed(1),'suma',(f.capSpentM+c).toFixed(1),'límite',f.capLimitM.toFixed(1),'lugar',techBudget(s,id).capRoomM,JSON.stringify(d)); } }
