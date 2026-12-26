/** Variantes de los correos de negocios: mismas claves y mismos datos que el original, y nunca dos veces seguidas la misma. */
import { describe, expect, it } from 'vitest';
import { NEGOCIO } from '../../src/content/inbox/negocio';
import { mail, mailKeys, mailText } from '../../src/core/mgmt/business/texts';
import '../../src/core/mgmt/world/wire';
import { game } from '../mgmt/world-fixture';

const vars = (t: string): string[] => [...new Set([...t.matchAll(/\{([^}]+)\}/g)].map(m => m[1]!.replace(/^[\^?]/, '').replace(/^[ng]:/, '').split(/[|#]/)[0]!))].sort();
/** valores de prueba: el nombre del dato entre corchetes y números donde el texto cuenta cosas */
const NUM = new Set(['n', 'dias', 'eventos', 'carreras', 'pos', 'puesto', 'fin', 'malos', 'confianza', 'antes', 'anio']);
const datos = (l: string[]): Record<string, string | number> => Object.fromEntries(l.map(k => [k, NUM.has(k) ? 3 : `[${k}]`]));

describe('correos de negocios', () => {
  it('cada clave del motor tiene variantes y no sobra ninguna', () => { expect(Object.keys(NEGOCIO).sort()).toEqual(mailKeys().sort()); });
  it('asunto y texto van de a pares, con todos los datos del original', () => {
    const mal: string[] = [];
    for (const [k, v] of Object.entries(NEGOCIO)) {
      const o = mailText(k, {}, 0, new Set()); void o; expect(v.subject.length, k).toBe(v.body.length); expect(v.body.length, k).toBeGreaterThanOrEqual(3);
      const todas = v.body.map((b, i) => vars(`${v.subject[i]} ${b}`)), base = new Set(todas.flat());
      todas.forEach((l, i) => { const falta = new Set<string>(), t = mailText(k, datos([...base]), i + 1, falta); if (falta.size || /[{}]|undefined|NaN/.test(t.subject + t.body)) mal.push(`${k} ${i}: ${[...falta]} ${t.subject}`); void l; });
    }
    expect(mal).toEqual([]);
  });
  it('ninguna variante repite un texto entero', () => { const l = Object.values(NEGOCIO).flatMap(v => v.body); expect(new Set(l).size).toBe(l.length); });
  it('no manda dos veces seguidas el mismo texto', () => {
    const s = game(5, 'haas'), l: string[] = []; for (let i = 0; i < 12; i++) { const m = mail(s, 'demandKept', { tema: 'la butaca' }, { kind: 'board' })!; l.push(m.body); s.date = `2026-0${1 + (i % 9)}-1${i % 10}`; }
    for (let i = 1; i < l.length; i++) expect(l[i]).not.toBe(l[i - 1]); expect(new Set(l).size).toBeGreaterThanOrEqual(3);
  });
});
