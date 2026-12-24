import { lineWater, Weather, projectLine, evaporation } from '/home/user/manager-parque-cerrado/src/core/engine/weather';
import { circuit, geom } from '/home/user/manager-parque-cerrado/tests/engine/strat-fixtures';
for (const [nm, rp, extra] of [['spa', .45, {}], ['bahrain', .05, {lat:26,lon:50.5,tz:'Asia/Bahrain'}], ['media', .28, {}], ['singapur', .55, {lat:1.3,lon:103.8,tz:'Asia/Singapore'}]] as const) {
  const hot = nm==='singapur'; const c = circuit({ ...extra, climate: [{ month: 7, airMin: hot?26:13, airMax: hot?32:24, trackMax: hot?48:42, rainProb: rp, humidity: hot?80:62, wind: 12 }] });
  const g = geom(c); let any=0, inter=0, wet=0, n=1500, start=0; const reg: Record<string, number>={}; const t0=performance.now();
  // confiabilidad del radar
  const bins: Record<string,[number,number][]> = {10:[],30:[],60:[]}; for (const k in bins) for(let i=0;i<10;i++) bins[k].push([0,0]);
  for (let i=0;i<n;i++) { const w = new Weather({circuit:c,geom:g,year:2026,month:7,startLocalMin:hot?1200:900,seed:i*7+1,rubber:.5}); reg[w.regime]=(reg[w.regime]??0)+1;
    if (w.wetness>.15) start++; let r=0,mx=0,mw=0; const hist:number[]=[];
    for (let t=0;t<6000;t+=10){ w.step(t,10,20); hist.push(w.now.rain); if(w.now.rain>.1)r=1; mx=Math.max(mx,lineWater(w));
      if(t%600===0&&t>0&&i<800) for(const k in bins){ const q=t+Number(k)*60; if(q<6000){ const p=w.forecast(t).points.find(x=>x.t===Math.round(q/300)*300); if(p){ const tr=(w.rainAt(0,p.t)+w.rainAt(1,p.t)+w.rainAt(2,p.t))/3>.08?1:0; const b=Math.min(9,Math.floor(p.rainProb*10)); bins[k][b][0]++; bins[k][b][1]+=tr; } } } }
    any+=r; if(mx>.22)inter++; if(mx>.6)wet++; }
  console.log(nm, rp, 'lluvia%', (any/n*100).toFixed(1), 'inter%', (inter/n*100).toFixed(1), 'wet%', (wet/n*100).toFixed(1),'mojada al largar',(start/n*100).toFixed(1), reg, ((performance.now()-t0)/n).toFixed(2)+'ms');
  for (const k in bins) console.log('  radar',k,'min:', bins[k].map(([a,b],i)=>`${i*10}%→${a>15?(b/a*100).toFixed(0):'-'}(${a})`).join(' '));
}
// secado y mojado
import { filmStep } from '/home/user/manager-parque-cerrado/src/core/engine/weather';
for (const R of [.3,1,2.5,5,12,30]) { let w=0,l=0,t=0; let t22=0,t6=0; const ev=evaporation(24,12,75); while(t<3600){ [w,l]=filmStep(w,l,R,ev,13,5); t+=5; if(l>.22&&!t22)t22=t; if(l>.62&&!t6)t6=t; } console.log('lluvia',R,'línea>0.22 a los',(t22/60).toFixed(1),'min; >0.62',(t6/60).toFixed(1),'equilibrio',w.toFixed(2),l.toFixed(2)); }
for (const [tr,cars] of [[24,13],[24,0],[38,13],[17,13]]) { let w=.6,l=.55,t=0,a=0,b=0; const ev=evaporation(tr,12,70); while(t<7200){ [w,l]=filmStep(w,l,0,ev,cars,5); t+=5; if(l<.2&&!a)a=t; if(l<.03&&!b)b=t; } console.log('secado pista',tr,'autos/min',cars,'<0.2:',(a/60).toFixed(0),'min  <0.03:',(b/60).toFixed(0)); }
// temperaturas a lo largo del día
for (const [n,c,m,st] of [['spa',circuit(),7,900],['bahrain noche',circuit({lat:26,lon:50.5,tz:'Asia/Bahrain',climate:[{month:4,airMin:19,airMax:28,trackMax:44,rainProb:.03,humidity:50,wind:15}]}),4,1080],['vegas',circuit({lat:36,lon:-115.2,tz:'America/Los_Angeles',climate:[{month:11,airMin:6,airMax:18,trackMax:28,rainProb:.07,humidity:30,wind:10}]}),11,1200],['melb',circuit({lat:-37.8,lon:145,tz:'Australia/Melbourne',climate:[{month:3,airMin:14,airMax:24,trackMax:42,rainProb:.25,humidity:60,wind:15}]}),3,900]] as const) { const o:string[]=[]; for(const seed of [3,4]){ const w=new Weather({circuit:c as any,year:2026,month:m,startLocalMin:st,seed,rubber:.4}); o.push(w.regime); for(let t=0;t<=7200;t+=60){ w.step(t,60,20); if(t%1800===0)o.push(`${w.now.air.toFixed(0)}/${w.now.track.toFixed(0)} L${w.daylight.toFixed(2)} n${w.now.cloud.toFixed(1)}`); } o.push('goma',w.rubber.toFixed(2)); } console.log(n,o.join(' | ')); }
