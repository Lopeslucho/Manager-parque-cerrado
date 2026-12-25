import { hasta, alFinde } from './lib.mjs';
export default async (x) => {
  const { p, log, shot, abrir } = x; await abrir(); log(await hasta(p, { sprint: false, ses: 'nada' })); await alFinde(p, '/informe'); await p.waitForTimeout(500);
  log(await p.evaluate(() => { const l = []; for (const e of document.querySelectorAll('main *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > innerWidth + 2) l.push((e.className?.toString?.() || e.tagName) + ' ' + r.right.toFixed(0)); } return document.documentElement.scrollWidth + ' ' + l.slice(0, 14).join(' | '); })); await p.screenshot({ path: 'cap/mi.png', fullPage: true });
};
