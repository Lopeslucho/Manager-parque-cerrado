import { newGame } from '/home/user/manager-parque-cerrado/src/core/mgmt/newgame';
import { options, play } from '/home/user/manager-parque-cerrado/tools/balance/season-report';
import { readFileSync } from 'node:fs';
const cal=JSON.parse(readFileSync('/home/user/manager-parque-cerrado/src/core/data/json/calib2026.json','utf8')); const M:any={},C:any={},R:any={}; const N=6; let wmax:number[]=[];
for(let k=11;k<11+N;k++){ const s=newGame(options(k,'haas')); play(s,2027,(g,i)=>{ const r=g.season.rounds[i]!.results.RACE!; for(const c of r.classification){ if(c.status==='dnf'){ if(c.dnfKind==='mechanical')M[c.teamId]=(M[c.teamId]??0)+1; else C[c.teamId]=(C[c.teamId]??0)+1; } } if(i===4||i===12||i===20) for(const t of g.teamOrder){ const e=(g.teams[t]!.pu as any); (R[t]??=[]).push(Math.round((globalThis as any).x??0)); } }); }
const rd:any={}; for(const r of cal.races) for(const d of r.dnf){ if(d.type!=='mech') rd[d.team??d.constructor]=(rd[d.team??d.constructor]??0)+1; }
console.log(JSON.stringify(cal.races[0].dnf).slice(0,300)); console.log(rd);
for(const t of Object.keys(cal.summary.mechByTeam)) console.log(t.padEnd(12),'mecánicos/año juego',((M[t]??0)/N).toFixed(1),'real',cal.summary.mechByTeam[t],' accidentes',((C[t]??0)/N).toFixed(1));
