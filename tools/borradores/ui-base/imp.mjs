import { abrir } from './lib.mjs';
const { p, ir, fin } = await abrir('pc', { perfil: 'williams' });
const est = () => p.evaluate(() => window.pc.useApp.getState().game?.date), copias = async () => { await p.evaluate(() => { location.hash = '#cargar'; }); await p.waitForSelector('.crg-carrera'); await p.waitForTimeout(900); return (await p.locator('.crg-carrera').allInnerTexts()).map((t) => t.replace(/\n+/g, ' | ').slice(0, 330)); };
await ir('#cargar', 1200); await p.click('.crg-carrera button:has-text("Abrir") >> nth=0'); await p.waitForSelector('.avz-btn'); console.log('auto', await est()); await copias();
await p.locator('.crg-copia', { hasText: 'Copia automática' }).locator('button:has-text("Abrir")').click(); await p.waitForTimeout(1800); console.log('abierta la copia', await est()); await p.waitForTimeout(1200); console.log(await copias());
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.crg-cab [aria-label="Exportar a un archivo"]')]); const f = '/tmp/claude-0/s/446207330628/scratchpad/interfaz/imp.parquecerrado'; await dl.saveAs(f);
await p.setInputFiles('input[type=file]', f); await p.waitForSelector('dialog[open]'); await p.click('dialog[open] button.btn-primary'); await p.waitForTimeout(2500); console.log('importada', await est()); console.log(await copias());
await fin();
