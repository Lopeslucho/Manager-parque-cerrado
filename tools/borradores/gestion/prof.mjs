import {readFileSync,readdirSync,statSync} from 'node:fs';
const d=process.argv[2];const f=readdirSync(d).map(x=>d+'/'+x).sort((a,b)=>statSync(b).size-statSync(a).size)[0];
const p=JSON.parse(readFileSync(f));const m=new Map(p.nodes.map(n=>[n.id,n]));const self=new Map();
p.samples.forEach((id,i)=>self.set(id,(self.get(id)??0)+p.timeDeltas[i]));
const par=new Map();for(const n of p.nodes)for(const c of n.children??[])par.set(c,n.id);
const key=n=>n.callFrame.functionName+' '+n.callFrame.url.split('/').slice(-2).join('/')+':'+n.callFrame.lineNumber;
const S={},T={};let tot=0;for(const [id,t] of self){tot+=t;const k=key(m.get(id));S[k]=(S[k]??0)+t;const seen=new Set();for(let x=id;x;x=par.get(x)){const q=key(m.get(x));if(!seen.has(q)){seen.add(q);T[q]=(T[q]??0)+t}}}
const show=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).forEach(([k,v])=>console.log((100*v/tot).toFixed(1).padStart(5)+' %',k));
console.log('PROPIO');show(S,22);console.log('TOTAL');show(T,45);
