import { api } from '/home/user/manager-parque-cerrado/src/core/mgmt/api';
import { readFileSync } from 'node:fs';
const t=readFileSync('/home/user/manager-parque-cerrado/src/core/types/api.ts','utf8'); const names=[...t.slice(t.indexOf('interface CoreApi')).matchAll(/^\s+(?:\/\*\*[^\n]*?\*\/\s*)?(\w+)\(s?o?\b/gm)].map(m=>m[1]!);
console.log(names.length,'faltan:',names.filter(n=>typeof (api as any)[n]!=='function'),'extra:',Object.keys(api).filter(k=>!names.includes(k)));
