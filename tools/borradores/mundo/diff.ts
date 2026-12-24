import { game, play, testContent, answerAll } from '/home/user/manager-parque-cerrado/tests/mgmt/world-fixture';
testContent(); const s=game(21,'haas'); play(s,200,x=>answerAll(x));
const seen=new Map<string,number>(); const walk=(x:any,p:string):void=>{ if(x===undefined||Object.is(x,-0)||(typeof x==='number'&&!Number.isFinite(x))||typeof x==='function'){const k=p.replace(/\d+/g,'#');if(!seen.has(k))console.log(p,x);seen.set(k,1);return;} if(x&&typeof x==='object')for(const k of Object.keys(x))walk(x[k],p+'.'+k); }; walk(s,'s');
console.log('listo',seen.size);
