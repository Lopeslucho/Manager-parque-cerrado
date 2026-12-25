import { abrir } from '/home/user/manager-parque-cerrado/tools/borradores/ui-base/lib.mjs';
const a = await abrir('pc'), S = '/tmp/claude-0/s/446207330628/scratchpad/guion';
await a.ir('?muestra=alpine#escritorio', 2500);
const r = await a.p.evaluate(async () => {
  const A = await import('/src/app/api.ts'); await A.loadApi(); const api = A.api, g = pc.useApp.getState().game, H = await import('/src/core/mgmt/world/agenda.ts'); const q = await import('/src/core/mgmt/api.ts');
  const vistos = {}; let k = 0; H.planAgenda(g, 'factoryWalk'); H.planAgenda(g, 'techMeeting');
  for (let i = 0; i < 45; i++) {
    for (const m of g.inbox) { const id = String(m.vars?._src ?? ''); if (id.startsWith('ev:') && !vistos[id]) vistos[id] = { id: m.id, s: m.subject }; }
    if (i < 40) for (const m of [...g.inbox]) if (m.choices?.length && !m.chosen) q.chooseInbox?.(g, m.id, m.choices[k++ % m.choices.length].id);
    if (g.weekend) { const w = g.weekend; for (const x of [...w.sessions]) if (!w.done.includes(x)) api.applySession(g, q.quickSession(api.buildSession(g, x, null))); api.finishWeekend?.(g); if (g.weekend) break; continue; }
    if (api.startWeekend(g).ok) continue; api.advanceDay(g);
  }
  pc.useApp.setState((s) => ({ rev: s.rev + 1 })); return { fecha: g.date, vistos, ag: g.agenda.log.slice(0, 3).map((x) => x.vars?.text), pend: g.inbox.filter((m) => m.choices?.length && !m.chosen && String(m.vars?._src).startsWith('ev:')).map((m) => [m.id, m.subject]) };
});
console.log(JSON.stringify(r, null, 1).slice(0, 3500));
const m = r.pend[0]?.[0] ?? Object.values(r.vistos).at(-1)?.id; await a.p.evaluate((id) => pc.navigate(`correo/${id}`), m); await a.p.waitForTimeout(1200); await a.p.screenshot({ path: `${S}/suc1.png` });
await a.p.evaluate(() => pc.navigate('agenda')); await a.p.waitForTimeout(1200); await a.p.screenshot({ path: `${S}/suc2.png` });
await a.p.evaluate(() => pc.navigate('logros')); await a.p.waitForTimeout(1200); await a.p.screenshot({ path: `${S}/suc3.png` });
await a.fin();
