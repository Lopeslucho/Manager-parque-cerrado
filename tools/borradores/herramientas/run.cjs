// uso: node run.cjs url [captura.png] [ancho alto] [esperaMs]
const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const [,,url,shot,w=1280,h=720,ms=120000]=process.argv;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
try{const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('console',m=>{const t=m.text();if(m.type()==='error'||m.type()==='warning'||t.startsWith('@'))console.log('['+m.type()+']',t.slice(0,600))});p.on('pageerror',e=>console.log('PAGEERROR',String(e).slice(0,800)));
await p.goto(url);await p.waitForFunction(()=>window.res!==undefined,null,{timeout:+ms});if(shot){const d=await p.evaluate(()=>window.shot||null);if(d)require('fs').writeFileSync(shot,Buffer.from(d.split(',')[1],'base64'));else await p.screenshot({path:shot,timeout:120000});}console.log(JSON.stringify(await p.evaluate(()=>window.res)))}catch(e){console.log('FALLA',String(e).slice(0,300))}finally{await b.close()}})()
