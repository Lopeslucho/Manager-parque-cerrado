import { expect, it, vi } from 'vitest';
import { circuitIds } from '../../tools/balance/common';
import { measure, type Forecast } from '../../tools/balance/engine-forecast';
import { starts } from '../../tools/balance/engine-start';

vi.setConfig({ testTimeout: 300_000 });
let r: Forecast;
// muestra corta de tools/balance/engine-forecast.ts (la medición de verdad son 20+ carreras; ver docs/progreso/motor.md)
it('el pronóstico de llegada le gana a «nadie se mueve» y su rango cumple lo que promete', () => {
  r = measure([['bahrain', 41], ['monaco', 41], ['monza', 41], ['barcelona', 41], ['suzuka', 41], ['las-vegas', 41], ['hungaroring', 41], ['cota', 41]], 12);
  expect(r.all.n).toBeGreaterThan(250); expect(r.all.expected).toBeLessThan(r.all.same * 0.92); expect(r.all.inside).toBeGreaterThan(0.72); expect(r.all.inside).toBeLessThan(0.95); expect(r.all.width).toBeLessThan(5);
});
// calibrado con 625 intentos (ver Wall.undercut): acá entran unos 25, por eso el margen es ancho
it('la chance de undercut que anuncia el muro es la que sale', () => {
  const n = r.undercut.reduce((a, b) => a + b.n, 0), said = r.undercut.reduce((a, b) => a + b.said * b.n, 0) / n, won = r.undercut.reduce((a, b) => a + b.won * b.n, 0) / n;
  expect(n).toBeGreaterThan(12); expect(Math.abs(said - won)).toBeLessThan(0.25);
});
it('la vuelta 1 mueve la grilla como en la realidad: 1,6 puestos por auto y la pole casi siempre aguanta', () => {
  const s = starts(circuitIds().map((id) => [id, 21])); expect(s.move).toBeGreaterThan(1.2); expect(s.move).toBeLessThan(2); expect(s.rows[0]!.keep).toBeGreaterThan(0.4); expect(s.rows[0]!.net).toBeLessThan(1.8);
});
