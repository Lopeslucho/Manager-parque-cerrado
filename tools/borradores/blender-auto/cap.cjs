// node cap.cjs salida.png "query" [w h]
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const R='/home/user/manager-parque-cerrado',S=__dirname;const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.png':'image/png'};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);let f=u.startsWith('/s/')?path.join(S,u.slice(3)):path.join(R,u);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end();}else{r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b);}})}).listen(0);
const port=srv.address().port;const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const a=process.argv.slice(2);const pg=await b.newPage({viewport:{width:+(a[2]||1400),height:+(a[3]||800)}});pg.on('console',m=>console.log('[c]',m.text()));pg.on('pageerror',e=>console.log('[err]',e.message));
await pg.goto(`http://localhost:${port}/s/three.html?${a[1]||''}`);await pg.waitForFunction('window.ready===true',null,{timeout:120000});console.log(JSON.stringify(await pg.evaluate('window.info')));await pg.screenshot({path:a[0]});await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1)});
