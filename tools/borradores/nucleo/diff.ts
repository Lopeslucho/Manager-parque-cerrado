import { api, simulateWeekend } from '/home/user/manager-parque-cerrado/src/core/mgmt/api';
import { options } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
import { advance } from '/home/user/manager-parque-cerrado/src/core/mgmt/advance';
const diff=(a:any,b:any,p='s',o:string[]=[])=>{ if(o.length>12||a===b)return o; if(typeof a!=='object'||typeof b!=='object'||!a||!b){o.push(`${p}: ${JSON.stringify(a)?.slice(0,80)} → ${JSON.stringify(b)?.slice(0,80)}`);return o;} for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],p+'.'+k,o); return o;};
const s=api.newGame(options(7,'williams')); for(let i=0;i<400&&advance(s,60).reason!=='weekend';i++); simulateWeekend(s);
let c=structuredClone(s); api.buildDrill(s,null as never); console.log('drill',diff(c,s)); c=structuredClone(s); api.autopsy(s,1,0,{pitLap:22,set:'H1'},null as never); console.log('aut',diff(c,s));
