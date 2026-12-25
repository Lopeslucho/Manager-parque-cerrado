// guarda con el núcleo viejo: partida en junio + carrera a mitad (argv 2: salida)
import '/tmp/claude-0/s/446207330628/scratchpad/nucleo/viejo/core/mgmt/subsystems';
import { writeFileSync } from 'node:fs';
import { newGame } from '/tmp/claude-0/s/446207330628/scratchpad/nucleo/viejo/core/mgmt/newgame';
import { advance } from '/tmp/claude-0/s/446207330628/scratchpad/nucleo/viejo/core/mgmt/advance';
import { simulateWeekend } from '/tmp/claude-0/s/446207330628/scratchpad/nucleo/viejo/core/mgmt/weekend';
import { serialize } from '/tmp/claude-0/s/446207330628/scratchpad/nucleo/viejo/core/mgmt/save';
import { defaultSettings } from '/tmp/claude-0/s/446207330628/scratchpad/nucleo/viejo/core/mgmt/defaults';
import { Session } from '/tmp/claude-0/s/446207330628/scratchpad/nucleo/viejo/core/engine/session';
import { raceConfig } from '/home/user/manager-parque-cerrado/tools/balance/strat-common';
const S = '/tmp/claude-0/s/446207330628/scratchpad/nucleo/';
const s: any = newGame({ mode: 'career', seed: 9, saveName: 'p', createdOn: '2026-01-01', manager: { name: 'Prueba', nat: 'AR', avatar: 'a', background: 'engineer' }, team: 'alpine', settings: defaultSettings() } as any);
while (s.date < '2026-11-01') { const x = advance(s, 7); if (x.reason === 'weekend') simulateWeekend(s); }
const cfg = JSON.parse(JSON.stringify(raceConfig('monza', { seed: 5, weatherSeed: 5, dry: true, player: 'alpine' }))); const x: any = new Session(cfg); for (const c of x.sim.cars) c.auto = true; x.sim.skipPre(); while (x.sim.lap < 25) x.sim.step();
writeFileSync(S + 'vieja.json', JSON.stringify({ game: serialize(s), cfg, st: x.save(), lap: x.sim.lap })); console.log('guardado', s.date, 'vuelta', x.sim.lap);
