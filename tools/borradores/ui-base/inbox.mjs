import { abrir } from './lib.mjs';
const { p, ir, fin } = await abrir('pc'); await ir('?muestra=alpine#escritorio');
console.log(await p.evaluate(() => { const g = window.pc.useApp.getState().game; return JSON.stringify({ d: g.date, n: g.inbox.length, settings: g.settings, mail: g.inbox.slice(0, 26).map((i) => [i.id, i.date, i.kind, i.from, i.fromRole, i.subject, i.body.length, i.read, i.urgent, i.choices?.length, i.chosen, i.expires, i.defaultChoice, i.link, i.vars]) }, null, 0); }));
console.log(await p.evaluate(() => { const g = window.pc.useApp.getState().game; return JSON.stringify(g.inbox.filter((i) => i.choices?.length).slice(0, 3), null, 1); }));
await fin();
