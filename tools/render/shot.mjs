// node shot.mjs salida.png "ruta?query" [w] [h]  — pares separados por argumentos: out url out url...
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const W=+(process.env.W||1600),H=+(process.env.H||900);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-vsync','--disable-frame-rate-limit']});
const p=await b.newPage({viewport:{width:W,height:H}});
p.on('console',m=>{const t=m.text(); if(m.type()==='error'||m.type()==='warning'||process.env.V) console.log('['+m.type()+']',t.slice(0,1800));});
p.on('pageerror',e=>console.log('PAGEERROR',e.message.slice(0,1500), (e.stack||'').slice(0,600)));
const a=process.argv.slice(2);
try{ for(let i=0;i<a.length;i+=2){ const t=Date.now(); await p.goto((process.env.URL_BASE||'http://localhost:5317/')+a[i+1],{waitUntil:'load'}); await p.waitForFunction('window.listo===true',null,{timeout:+(process.env.T||240000)});
 if(process.env.WAIT) await p.waitForTimeout(+process.env.WAIT); await p.screenshot({path:a[i],timeout:120000}); const st=await p.evaluate('window.stats?JSON.stringify(window.stats()):""'); console.log(a[i],((Date.now()-t)/1000).toFixed(1)+'s',st);} }catch(e){console.log('FALLO',e.message.slice(0,500));} await b.close();
