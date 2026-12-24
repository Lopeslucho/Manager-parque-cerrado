import { abrir } from './lib.mjs';
import { rmSync } from 'node:fs';
const team = process.argv[2] ?? 'williams'; rmSync(`/tmp/claude-0/s/446207330628/scratchpad/interfaz/perfil-${team}`, { recursive: true, force: true });
const { p, ir, foto, fin } = await abrir('pc', { perfil: team }); await ir('#titulo');
await p.click('.tit-menu >> text=Nueva partida'); await p.waitForSelector('.nue-parrilla'); await p.click(`[data-id=${team}]`); await p.click('.nue-pie .btn'); await p.fill('.nue-form input', 'Alex Moreno'); await p.click('.nue-origen button:nth-child(4)'); await p.click('.nue-pie .btn'); await p.waitForTimeout(300); await p.click('.nue-pie .btn'); await p.waitForSelector('.hoja', { timeout: 60000 }); await p.waitForTimeout(500);
const box = await p.locator('.hoja-pie button, .hoja-pie [role=button], .hoja-pie [tabindex]').first().boundingBox(); await p.mouse.move(box.x + box.width * .3, box.y + box.height / 2); await p.mouse.down(); await p.waitForTimeout(2300); await p.mouse.up(); await p.waitForTimeout(1600);
await p.locator('dialog[open] button', { hasText: 'Ir a la fábrica' }).click(); await p.waitForTimeout(3500);
console.log(await p.evaluate(() => { const g = window.pc.useApp.getState(); return JSON.stringify([g.game?.date, g.game?.playerTeam, g.lastSaved?.savedAt, g.saveError, g.game?.inbox.map((i) => [i.kind, i.subject, i.choices?.length])]); }));
await fin();
