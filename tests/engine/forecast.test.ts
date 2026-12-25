import { expect, it, vi } from 'vitest';
import { measure } from '../../tools/balance/engine-forecast';

vi.setConfig({ testTimeout: 300_000 });
// muestra corta de tools/balance/engine-forecast.ts (la medición de verdad son 20+ carreras; ver docs/progreso/motor.md)
it('el pronóstico de llegada le gana a «nadie se mueve» y su rango cumple lo que promete', () => {
  const r = measure([['bahrain', 41], ['monaco', 41], ['monza', 41], ['barcelona', 41], ['suzuka', 41], ['las-vegas', 41], ['hungaroring', 41], ['cota', 41]], 12);
  expect(r.all.n).toBeGreaterThan(250); expect(r.all.expected).toBeLessThan(r.all.same * 0.92); expect(r.all.inside).toBeGreaterThan(0.72); expect(r.all.inside).toBeLessThan(0.95); expect(r.all.width).toBeLessThan(5);
});
