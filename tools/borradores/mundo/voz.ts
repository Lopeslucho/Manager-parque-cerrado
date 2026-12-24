import '/home/user/manager-parque-cerrado/src/core/mgmt/world';
import { answerAll, game, play } from '/home/user/manager-parque-cerrado/tests/mgmt/world-fixture';
const s=game(5,'alpine'); const seen=new Set<string>(); play(s,300,x=>{for(const m of x.inbox)if(!seen.has(m.id)){seen.add(m.id);if(m.vars?.voice)console.log(m.date,m.from,'|',m.subject,'|',m.body.replace(/\n/g,' ').slice(0,230));}answerAll(x);});
console.log(s.voices.map(v=>v.role+' '+Math.round(v.bond)+(v.gone?' ido':'')).join(', '));
