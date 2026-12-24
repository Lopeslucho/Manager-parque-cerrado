import { readFileSync } from 'node:fs';
import { circuit, circuitIds, geom, RULES26, calib } from '/home/user/manager-parque-cerrado/tools/balance/common';
import { buildTrack } from '/home/user/manager-parque-cerrado/src/core/engine/track';
import { calibrate, quickLap } from '/home/user/manager-parque-cerrado/src/core/engine/laptime';
import { REF_CAR, REF_PU, MAP } from '/home/user/manager-parque-cerrado/src/core/engine/physics';
const D='/home/user/manager-parque-cerrado/src/core/data/json/';
const teams = JSON.parse(readFileSync(D+'teams.json','utf8')); const pus = JSON.parse(readFileSync(D+'pu.json','utf8'));
const ck = ['aeroLow','aeroMid','aeroHigh','dragEff','mech','brakes'] as const; const pk = ['icePower','ersDeploy','ersHarvest','driveability','weight'] as const;
const target: any = { aeroLow: .02, aeroMid: .026, aeroHigh: .022, dragEff: .02, mech: .018, brakes: .006, icePower: .02, ersDeploy: .014, ersHarvest: .01, driveability: .004, weight: .003 };
const ids = circuitIds().filter((c) => !['lusail'].includes(c)); const S: any = {}; const all: any = {};
for (const id of ids) { const c = circuit(id); const t = buildTrack(geom(id)!); const cal = calibrate(t, c, RULES26); const L = (car: any, pu: any) => quickLap(t, cal, car, pu, c, RULES26).time; const b = L(REF_CAR, REF_PU); const row: any = {};
  for (const k of ck) row[k] = (L({ ...REF_CAR, [k]: REF_CAR[k] - 10 }, REF_PU) - b) / 10 * 85 / b; for (const k of pk) row[k] = (L(REF_CAR, { ...REF_PU, [k]: REF_PU[k] - 10 }) - b) / 10 * 85 / b; row.kg = (L({ ...REF_CAR, weightOver: 12 }, REF_PU) - b) / 10 * 85 / b;
  all[id] = row; for (const k in row) S[k] = (S[k] ?? 0) + row[k] / ids.length;
  const gaps = teams.map((x: any) => [x.id.slice(0, 5), L(x.car, pus.find((p: any) => p.id === x.pu).ratings)]); const m = Math.min(...gaps.map((g: any) => g[1])); row.gaps = gaps.sort((a: any, b: any) => a[1] - b[1]).map((g: any) => g[0] + ' ' + ((g[1] / m - 1) * 100).toFixed(2)).join('  ');
}
console.log('media s/punto (vuelta de 85 s)', Object.fromEntries(Object.entries(S).map(([k, v]: any) => [k, v.toFixed(4) + '/' + (target[k] ?? '')])));
for (const id of ['monza', 'monaco', 'silverstone', 'hungaroring', 'spa']) { console.log(id, Object.entries(all[id]).filter(([k]) => k !== 'gaps').map(([k, v]: any) => k + ' ' + v.toFixed(3)).join(' ')); }
for (const id of ids) console.log(id.padEnd(13), all[id].gaps);
