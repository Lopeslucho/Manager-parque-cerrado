import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { options, play } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
for(let k=+process.argv[2]!;k<=+process.argv[3]!;k++){ const s=newGame(options(k,'haas')); play(s,2029,()=>{}); const o:string[]=[]; for(const t of s.teamOrder){ for(const b of s.biz!.books[t]!) if(b.capM>b.limitM*0.997) o.push(`${t} ${b.year} ${(100*b.capM/b.limitM).toFixed(1)}%`); } console.log(k,o.join(' · ')); }
