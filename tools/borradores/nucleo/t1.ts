import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { options, findNaN } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
import { passDay, advance } from '/home/user/manager-parque-cerrado/src/core/mgmt/advance';
import { simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/weekend';
import { performance as p } from 'node:perf_hooks';
let t=p.now(); const s=newGame(options(1,'williams')); console.log('newgame',(p.now()-t).toFixed(0),'ms',findNaN(s));
t=p.now(); let d=0, wk=0, last=''; try { while(s.year<2027){const a=p.now(); const x=advance(s,1); const dt=p.now()-a; if(dt>800)console.log(s.date,dt.toFixed(0)); if(x.reason==='weekend'){const b=p.now();simulateWeekend(s);wk+=p.now()-b;} else d++; last=x.reason; if(p.now()-t>90000){console.log('corte en',s.date);break;}} } catch(e){console.log(s.date,(e as Error).stack?.split('\n').slice(0,6).join('\n'))}
console.log('días',d,'total',(p.now()-t).toFixed(0),'ms; fines de semana',wk.toFixed(0), findNaN(s));
