import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { options, play } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
const s=newGame(options(1,'williams')); play(s,2027);
for(const id of ['williams','mclaren']){const m:Record<string,number>={}; for(const l of s.teams[id]!.finance.ledger) m[l.cat]=(m[l.cat]??0)+l.amountM; console.log(id,Object.fromEntries(Object.entries(m).map(([k,v])=>[k,+v.toFixed(2)])), s.teams[id]!.finance.ledger.slice(-3));}
console.log(s.inbox.slice(0,14).map(m=>m.date+' '+m.from+': '+m.subject)); console.log(s.news.slice(0,8).map(n=>n.date+' '+n.headline));
