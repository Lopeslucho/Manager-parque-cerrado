import { circuitIds } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { quickSession } from '/home/user/manager-parque-cerrado/src/core/mgmt/quickResult';
let n=0,win=0,l1=0,wl=0,wn=0,g=0,lc=0,dn=0;
for(const id of circuitIds()) for(let k=1;k<=20;k++){ const q=quickSession(raceConfig(id,{kind:'Q',seed:k,weatherSeed:k,dry:true} as any)); const cfg=raceConfig(id,{seed:k,weatherSeed:k,dry:true}); const pos=new Map(q.classification.map(c=>[c.driverId,c.pos])); for(const e of cfg.entries) e.gridPos=pos.get(e.driverId)!; const r=quickSession(cfg); n++; const w=r.classification[0]!, p=r.classification.find(c=>c.gridPos===1)!; const lead=p.positions[0]===1; if(p.status==='dnf')dn++; if(w===p)win++; if(lead){l1++; if(w===p)wl++;} else if(w===p)wn++; g+=w.gridPos; lc+=Math.max(0,r.leaders.length-1); }
console.log(n,'gana pole',(win/n*100).toFixed(0),'lidera v1',(l1/n*100).toFixed(0),'gana si lidera',(wl/l1*100).toFixed(0),'si no',(wn/(n-l1)*100).toFixed(0),'grilla',(g/n).toFixed(2),'cambios',(lc/n).toFixed(1),'pole abandona',(dn/n*100).toFixed(0));
