/** Sólo desarrollo: juega y guarda partidas de muestra para que ?muestra abra al instante. Uso: npx tsx --tsconfig tsconfig.json src/app/muestra.mts alpine ferrari */
import { mkdirSync, writeFileSync } from 'node:fs';
import { sampleGame } from './devState';

const dir = 'node_modules/.cache/parque';
mkdirSync(dir, { recursive: true });
for (const t of process.argv.slice(2).length ? process.argv.slice(2) : ['alpine']) { const s = await sampleGame(t); writeFileSync(`${dir}/muestra-${t}.json`, JSON.stringify(s)); console.log(t, s.date, s.season.current, 'fechas,', s.inbox.length, 'correos'); }
