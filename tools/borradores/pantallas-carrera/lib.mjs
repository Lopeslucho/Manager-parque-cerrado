// ayudas para jugar con clics
export const hasta = (p, o) => p.evaluate(async (o) => {
  const A = await import('/src/app/api.ts'); await A.loadApi(); const api = A.api, g = pc.useApp.getState().game, { quickSession } = await import('/src/core/mgmt/api.ts');
  const q = () => api.applySession(g, quickSession(api.buildSession(g, g.weekend.nextSession, null)));
  for (let i = 0; i < 400; i++) { if (!g.weekend && !api.startWeekend(g).ok) { api.advanceDay(g); continue; } const r = g.season.rounds.find((x) => x.round === g.weekend.round); if ((o.sprint === undefined || !!r.sprint === o.sprint) && (!o.pista || r.circuit === o.pista)) break; while (g.weekend.stage !== 'debrief') q(); api.finishWeekend(g); }
  while (g.weekend.nextSession !== o.ses && g.weekend.stage !== 'debrief') q();
  const r = g.season.rounds.find((x) => x.round === g.weekend.round); if (o.clima) r.weatherSeed = o.clima;
  return [g.date, r.circuit, g.weekend.nextSession, g.weekend.sessions.join()].join(' ');
}, o);
export const alFinde = async (p, sub = '') => { await p.evaluate(() => { location.hash = '#correo'; }); await p.waitForTimeout(300); await p.evaluate((s) => { location.hash = '#finde' + s; }, sub); await p.waitForSelector('.fin-reco', { timeout: 20000 }); await p.waitForTimeout(700); };
/** juega con clics hasta el final: velocidad a mano 32x, contesta lo que pregunten */
export const jugar = async ({ p, shot, log, est }, n, { vel = 5, tope = 420, cada = 40, alLap } = {}) => {
  if (await p.getAttribute('.car-dir', 'aria-checked') === 'true') await p.click('.car-dir'); await p.click(`.car-vel button >> nth=${vel}`);
  const vio = {}; let u = 0, dn = 0; const t0 = Date.now();
  while ((Date.now() - t0) / 1000 < tope) {
    const e = await est(); if (!e) break; if (Date.now() - u > cada * 1000) { u = Date.now(); log(JSON.stringify(e)); }
    if (e.fin) break; if (alLap) await alLap(e);
    if (e.dec) { if (!vio[e.dec]) { vio[e.dec] = 1; await shot(`${n}-dec${dn++}`); log('PREGUNTA', (await p.innerText('.car-dec').catch(() => '')).replace(/\n+/g, ' / ')); } else vio[e.dec]++; await p.click('.car-dec .es-rec, .car-dec li button', { timeout: 3000 }).catch((x) => log('no pude contestar', String(x).slice(0, 100))); }
    else if (!e.juega && e.fase !== 'finished') { log('parado por', e.por, 'v', e.lap); await p.click('.car-play', { timeout: 3000 }).catch(() => {}); }
    await p.waitForTimeout(500);
  }
  log('preguntas', JSON.stringify(vio), 'tardó', ((Date.now() - t0) / 1000).toFixed(0));
};
/** textos rotos en pantalla */
export const roto = (p) => p.evaluate(() => { const t = document.body.innerText, m = t.match(/.{0,30}(undefined|NaN|null|\[object|Infinity|[a-z]+\.[a-z]+[A-Z]\w+).{0,30}/g); return m ? 'ROTO ' + m.slice(0, 5).join(' | ') : 'textos bien'; });
export const radio = (p) => p.evaluate(() => vivo.lineas.map((l) => `V${l.lap} ${l.voz[0]}: ${l.texto}`).join('\n'));
export const fps = (p, ms = 4000) => p.evaluate((ms) => new Promise((r) => { let n = 0, t0 = performance.now(), l = t0, d = []; const f = (t) => { n++; d.push(t - l); l = t; if (t - t0 < ms) requestAnimationFrame(f); else { d.sort((a, b) => a - b); r({ fps: +(n / ((t - t0) / 1000)).toFixed(1), p95: +d[Math.floor(d.length * .95)].toFixed(0), peor: +d[d.length - 1].toFixed(0) }); } }; requestAnimationFrame(f); }), ms);
