import { STORYLINES } from '/home/user/manager-parque-cerrado/src/content/storylines';
import * as hooks from '/home/user/manager-parque-cerrado/src/core/mgmt/world/hooks';
const h=(hooks as any); const acts=new Map<string,string[]>();
for(const s of STORYLINES){ const st:any=(s as any).stages; for(const [k,v] of Object.entries<any>(st)){ for(const a of [v.action,...(v.choices??[]).map((c:any)=>c.action)]) if(a) for(const x of String(a).split(',')) acts.set(x.trim(),[...(acts.get(x.trim())??[]),s.id+'/'+k]); } }
console.log(STORYLINES.length); for(const [a,w] of acts) console.log((h.knownAction?.(a)?'  ok ':'  NO ')+a+'  '+w.length+' '+w[0]);
console.log('triggers', STORYLINES.map((s:any)=>s.id+':'+(s.weight??'')).join(' '));
