import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
import { Session } from '/home/user/manager-parque-cerrado/src/core/engine/session';
const n: Record<string, number> = {}, ej: Record<string, Set<string>> = {}, cau: Record<string, Set<string>> = {};
for (const [id, kind, seed] of [['silverstone','RACE',1],['spa','RACE',2],['monaco','RACE',3],['interlagos','RACE',4],['baku','RACE',5],['silverstone','Q',1],['interlagos','Q',2]] as const) {
  const cfg = raceConfig(id, { seed, weatherSeed: seed*7, kind, player: 'mclaren' } as any); const S = new Session(cfg); S.runToEnd();
  for (const e of S.result().events) { const k = e.type + (e.data?.textKey ? ':' + String(e.data.textKey).replace(/^dec\..*/, 'dec') : ''); n[k] = (n[k] ?? 0) + 1; (ej[k] ??= new Set()); if (ej[k]!.size < 2) ej[k]!.add(JSON.stringify(e.data ?? {}).slice(0, 200)); for (const f of ['cause','offence','why','kind']) if (typeof e.data?.[f] === 'string') (cau[k + '.' + f] ??= new Set()).add(String(e.data[f])); }
}
for (const k of Object.keys(n).sort()) console.log(k, n[k], [...ej[k]!].join(' || '));
for (const k in cau) console.log(k, [...cau[k]!].join(' '));
