import { game, play, testContent, answerAll } from '/home/user/manager-parque-cerrado/tests/mgmt/world-fixture';
import { stancesFor } from '/home/user/manager-parque-cerrado/src/core/mgmt/world/politics';
import { PROPOSALS } from '/home/user/manager-parque-cerrado/src/core/mgmt/world/proposals';
import { normal } from '/home/user/manager-parque-cerrado/src/core/util/rng';
testContent(); const s=game(5,'williams'); play(s,120,x=>answerAll(x));
const rate=(d:any,pv:number)=>{let ok=0;for(let i=0;i<400;i++){const st=stancesFor(s,d);let y=0;for(const t of Object.values(s.teams)){const v=t.isPlayer?pv*50:(st[t.id]??0)+normal(s,0,11);if(v>6)y++;}if((st.fia??0)+normal(s,0,8)>0&&(st.fom??0)+normal(s,0,8)>0&&y>=((d as any).threshold??4))ok++;}return Math.round(ok/4);};
console.log(PROPOSALS.map(d=>`${d.key} thr${(d as any).threshold??4} no:${rate(d,-1)}% si:${rate(d,1)}% w${d.weight(s).toFixed(1)}`).join('\n'));
