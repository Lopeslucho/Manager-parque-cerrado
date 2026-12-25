import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { dicho } from '../../src/audio/frases';
import { BANCOS } from '../../src/content/race';
import { fill, varsIn } from '../../src/content/text';
import { TODO } from './race.test';
const NOM = new Set(['q', 'o', 'ad', 'at', 'el', 'comp', 'caido', 'campRival', 'eq', 'eqRival', 'curva', 'lugar', 'lider', 'segundo', 'gp', 'gpEn', 'ant', 'pole', 'mia', 'mia2', 'causa']);
it('lista', () => {
  const eq: string[] = [], gra: string[] = [], dato: Record<string, number> = {}; let ya = 0;
  for (const [b, G] of Object.entries(BANCOS)) for (const [k, g] of Object.entries(G)) {
    if (/^(plan|planPara|planFin|info)$/.test(k)) continue; const mudas = g.frases.filter((f) => { const d = dicho(g.voz, fill(f.t, TODO)); if (d) ya++; return !d; }); if (!mudas.length) continue;
    const papel = { pista: 'rel', ingeniero: 'ing', piloto: 'pil', direccion: 'dir', muro: 'muro' }[g.voz];
    if (g.dice.length === 1) { eq.push(`${papel}.${g.dice[0]} (${mudas.length})`); continue; }
    const van = mudas.filter((f) => { const x = varsIn(f.t); return x.every((y) => NOM.has(y)); }); const fuera = mudas.length - van.length; if (fuera) dato[`${papel}.${k}`] = fuera;
    if (van.length) gra.push(`\n**${papel}.${k.replace(/^(q|radio|fin)\./, '$1_')}**\n` + van.map((f) => `- ${fill(f.t, { ...TODO, ad: 'el de adelante', at: 'el de atrás', comp: 'tu compañero', caido: 'el de adelante', campRival: 'tu rival', eq: 'el equipo', eqRival: 'el rival', el: 'el de al lado', q: 'QQ', o: 'OO', curva: 'la curva' })}`).join('\n'));
  }
  writeFileSync(process.env.SAL!, JSON.stringify({ ya, eq, gra, dato }, null, 1));
});
