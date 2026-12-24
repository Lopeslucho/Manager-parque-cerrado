#!/bin/bash
# uso: prof.sh <args de strat-run>  → tiempo propio por función, sólo módulos de estrategia
cd /home/user/manager-parque-cerrado; S=/tmp/claude-0/s/446207330628/scratchpad/motor-estrategia; mkdir -p $S/prof; rm -f $S/prof/*
node --cpu-prof --cpu-prof-dir=$S/prof --import tsx tools/balance/strat-run.ts "$@" | tail -2
node -e "
const fs=require('fs');const d='$S/prof/';const p=JSON.parse(fs.readFileSync(d+fs.readdirSync(d)[0]));const self={},lines={};const dt=p.timeDeltas;const m=new Map(p.nodes.map(n=>[n.id,n]));let tot=0;p.samples.forEach((s,i)=>{const n=m.get(s);const f=n.callFrame.url.split('/').pop();const k=n.callFrame.functionName+' '+f+':'+n.callFrame.columnNumber;self[k]=(self[k]||0)+dt[i];tot+=dt[i]});console.log('total',(tot/1000).toFixed(0));console.log(Object.entries(self).filter(([k])=>/strat|wall|weather|lapsim|decis|insight|racecontrol|tyres|garbage|pace.ts/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>(v/1000).toFixed(0)+' ms '+k).join('\n'))"
