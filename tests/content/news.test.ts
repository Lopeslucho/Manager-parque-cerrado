/** Noticias: que todas las claves que emite el motor tengan texto, que alcance la variedad y que salgan bien en partidas de verdad. */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OUTLETS } from '../../src/content/outlets';
import { fanReactions, NEWS, newsOf, pide, publicables, redactar, writeNews } from '../../src/content/news';
import { REACCIONES, USUARIOS } from '../../src/content/news/reacciones';
import { pickPress, pressArticle, pressHeadline } from '../../src/content/press';
import { actorVars } from '../../src/content/vars';
import { setContent } from '../../src/core/mgmt/world/content';
import { answerAll, game, play, testContent } from '../mgmt/world-fixture';

const MAL = /[{}]|undefined|NaN|—|(^|\s)(de|a) el\s| {2}|\.\.(?!\.)|\bun 1\b|\b1 (puntos|carreras|puestos|fechas|victorias)\b|\[object/;

const azar = (n: number) => (): number => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Todo lo que puede llegar, con la forma que tiene en el motor. */
export const MUESTRA = {
  gp: 'Gran Premio de Bélgica', lugar: 'Spa', piloto: 'Franco Colapinto', pilotoApellido: 'Colapinto', piloto_g: 'm', companero: 'Gasly', rivalPiloto: 'Albon', segundo: 'Norris', tercero: 'Leclerc', equipo: 'Alpine', rival: 'Williams', jefe: 'Greta Funes',
  pos: 7, parrilla: 14, antes: 9, margen: '3,4 s', tiempo: '1:44.321', n: 6, puntos: 12, anio: 2026, monto: 'US$ 12 M', socio: 'Meridian Partners', parte: 24, dueno: 'Grupo Renault', causa: 'gearbox', reemplazo: 'Paul Aron', chasis: 'A526', pieza: 'el piso', instalacion: 'el túnel de viento', motorista: 'Mercedes', escuderia: 'MP Motorsport',
  serie: 'F2', saliente: 'Doohan', staff: 'Elsa Brandt', rol: 'jefe de aerodinámica', propuesta: 'más fines de semana sprint', patrocinador: 'Nórdica', frase: 'Vamos a terminar en los puntos', logro: 'ganar una carrera', tema: '3 victorias en 9 fechas', premio: 'Debutante del año',
};
const src = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? src(p) : p.endsWith('.ts') ? [p] : []; });
const FAMILIA = /'((?:race|crash|injury|quali|sprint|practice|testing|title|standings|season|tech|market|rumor|rum|staff|boss|f2|f3|junior|pol|fin|rec|circ|fans|press)\.[a-zA-Z.]+)'/g;

describe('noticias', () => {
  it('todas las claves del motor tienen texto', () => {
    const falta = new Set<string>();
    for (const f of [...src('src/core/mgmt/world'), ...src('src/core/mgmt/business'), ...src('src/core/mgmt/people'), ...src('src/core/mgmt/tech')]) {
      for (const line of readFileSync(f, 'utf8').split('\n')) if (/emitNews|addRumor|news\(s|key: '|LOG_KEY|winKey|rumors\.unshift|k: '/.test(line) && !/addMoment\(s, [^)]*\)$/.test(line)) for (const m of line.matchAll(FAMILIA)) {
        const k = m[1]!.replace(/^rum\./, 'rumor.'); if (!newsOf(k) && !/^(press|fin|boss)\.[a-zA-Z]+$/.test(k)) falta.add(`${k} (${f.split('/').pop()})`);
      }
    }
    expect([...falta]).toEqual([]);
  });
  it('hay al menos cinco variantes por clave, de medios que existen, cortas y sin repetir', () => {
    const vistos = new Map<string, string>(), mal: string[] = [];
    for (const [k, N] of Object.entries(NEWS)) {
      if (N.variantes.length < 5) mal.push(`${k}: ${N.variantes.length} variantes`);
      if (!REACCIONES[N.animo]) mal.push(`${k}: ánimo ${N.animo}`);
      if (publicables(k, MUESTRA).length < 5) mal.push(`${k}: sólo ${publicables(k, MUESTRA).length} se pueden publicar; pide ${[...new Set(N.variantes.flatMap(v => [...pide(v.titulo), ...pide(v.cuerpo)]))].filter(x => !(x in MUESTRA)).join(' ')}`);
      for (const v of N.variantes) {
        if (!OUTLETS[v.medio]) mal.push(`${k}: medio ${v.medio}`);
        const r = redactar(v, MUESTRA), todo = `${r.headline} ${r.body}`, frases = r.body.split(/[.!?…»](?:\s|$)/).filter(x => x.trim()).length;
        if (MAL.test(todo) || / [,.;:]/.test(todo)) mal.push(`${k}: ${todo}`);
        if (r.headline.length > 115) mal.push(`${k}: título largo ${r.headline}`);
        if (!v.cuerpo || frases > 5) mal.push(`${k}: cuerpo ${frases} · ${r.body}`);
        for (const t of [v.titulo, v.cuerpo]) { if (vistos.has(t)) mal.push(`${k}: repetido con ${vistos.get(t)}: ${t}`); vistos.set(t, k); }
      }
    }
    expect(mal).toEqual([]);
  });
  it('los comentarios son muchos, distintos y sin huecos', () => {
    const l = Object.values(REACCIONES).flat(); expect(l.length).toBeGreaterThanOrEqual(200); expect(new Set(l).size).toBe(l.length); expect(new Set(USUARIOS).size).toBe(USUARIOS.length);
    const r = fanReactions('gana', {}, azar(3), 4); expect(r).toHaveLength(4); expect(r.every(x => !/[{}—]/.test(x.text))).toBe(true); expect(new Set(r.map(x => x.user)).size).toBe(4);
  });
  it('sin un dato no publica esa variante, y no repite la anterior', () => {
    expect(writeNews('no.existe', MUESTRA, azar(1))).toBeNull(); expect(writeNews('race.win', {}, azar(1))).toBeNull();
    const rnd = azar(9); let last: number | undefined; for (let i = 0; i < 40; i++) { const n = writeNews('race.win', MUESTRA, rnd, last)!; expect(n.variant).not.toBe(last); last = n.variant; }
    expect(publicables('pol.cap.minor', { equipo: 'Alpine' }).length).toBeGreaterThanOrEqual(5);
  });
  it('en partidas de verdad salen notas variadas y sin llaves', () => {
    const dump: string[] = [], claves = new Set<string>(), mal: string[] = [];
    for (const [seed, team, dias] of [[11, 'alpine', 330], [22, 'williams', 150]] as const) {
      testContent(); setContent({ writeNews, pickPress, pressHeadline, pressArticle, actorVars }); const s = game(seed, team), vistas = new Set<string>();
      play(s, dias, g => {
        for (const n of g.news) {
          if (vistas.has(n.id)) break; vistas.add(n.id); const t = `${n.headline} ${n.body} ${(n.reactions ?? []).map(x => x.text).join(' ')}`; if (MAL.test(t)) mal.push(t);
          dump.push(`${n.date} [${n.outlet}] ${n.headline}\n    ${n.body}${(n.reactions ?? []).map(x => `\n      @${x.user}: ${x.text} (${x.likes})`).join('')}`);
        }
        answerAll(g);
      });
      for (const k of Object.keys(s.flags)) if (k.startsWith('nv.')) claves.add(k.slice(3));
      expect(vistas.size).toBeGreaterThan(60);
    }
    testContent(); setContent({ actorVars: null });
    if (process.env.VER) writeFileSync(process.env.VER, `${dump.join('\n')}\n\nCLAVES ${claves.size}: ${[...claves].sort().join(' ')}`);
    expect([...new Set(mal)].slice(0, 30)).toEqual([]); expect(claves.size).toBeGreaterThan(35);
  }, 180_000);
});
