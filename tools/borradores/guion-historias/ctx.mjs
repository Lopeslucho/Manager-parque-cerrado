import {readFileSync,readdirSync,statSync} from 'fs';import {join} from 'path';
const pre=process.argv[2].split(','), after=+(process.argv[3]||170), before=+(process.argv[4]||0);
const out={};
const walk=d=>{for(const f of readdirSync(d)){const p=join(d,f);if(statSync(p).isDirectory())walk(p);else if(/\.tsx?$/.test(f)&&!p.includes('src/content')&&!p.includes('src/ui'))scan(p)}};
const scan=p=>{const t=readFileSync(p,'utf8');const re=new RegExp("['`\"]("+pre.map(x=>x.replace('.','\\.')).join('|')+")\\.[A-Za-z0-9_.${}\\[\\]?: ()'!]*?['`\"]",'g');let m;while((m=re.exec(t))){const k=m[0].slice(1,-1);(out[k]??=[]).push(p.replace('src/core/','')+': '+t.slice(Math.max(0,m.index-before),m.index+m[0].length+after).replace(/\s+/g,' '))}};
walk('src/core');
for(const k of Object.keys(out).sort()){console.log('## '+k);for(const l of [...new Set(out[k])].slice(0,2))console.log('   '+l)}
