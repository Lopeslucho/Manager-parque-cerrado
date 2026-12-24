import { game, play, testContent, answerAll } from '/home/user/manager-parque-cerrado/tests/mgmt/world-fixture';
import { fittedDesigns } from '/home/user/manager-parque-cerrado/src/core/mgmt/world/effects';
testContent(); const s=game(5,'williams');
for (let k=0;k<4;k++){ play(s,75,x=>answerAll(x)); const l=Object.values(s.teams).flatMap(t=>fittedDesigns(t).map(d=>Math.round(d.legality))).sort((a,b)=>a-b); console.log(s.date,'n',l.length,'min',l.slice(0,12).join(' '),'med',l[l.length>>1],'all designs min',Object.values(s.teams).flatMap(t=>t.designs.map(d=>Math.round(d.legality))).sort((a,b)=>a-b).slice(0,8).join(' ')); }
