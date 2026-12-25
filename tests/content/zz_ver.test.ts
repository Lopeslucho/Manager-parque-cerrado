import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { correr } from '/home/user/manager-parque-cerrado/tests/content/_carrera';
it('ver', async () => {
  const [id, seed, kind] = (process.env.CASO ?? 'silverstone,1,RACE').split(','); const t0 = Date.now();
  const { lineas, v } = await correr(id!, { seed: Number(seed), weatherSeed: Number(seed) * 7, kind: kind as never, player: process.env.EQ ?? 'williams' });
  writeFileSync(process.env.SAL!, lineas.map((l) => `V${l.lap} ${l.voz.slice(0, 3)} ${l.car === undefined ? '-' : v.entries[l.car]!.code} [${l.k ?? ''}] ${l.texto}`).join('\n') + `\n${Date.now() - t0} ms`);
}, 100000);
