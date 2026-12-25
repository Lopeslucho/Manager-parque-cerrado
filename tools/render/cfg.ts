/** Escribe la configuración de una carrera real del motor para race.html?motor=1. Uso: npx tsx tools/render/cfg.ts <circuito> <salida.json> */
import { writeFileSync } from 'node:fs';
import { raceConfig } from '../balance/strat-common';
const cfg = raceConfig(process.argv[2] ?? 'monza', { seed: 3, player: 'alpine' }) as unknown as Record<string, unknown>; delete cfg.geom; writeFileSync(process.argv[3]!, JSON.stringify(cfg)); console.log('ok', Object.keys(cfg).join());
