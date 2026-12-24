/**
 * Informe de ritmo del módulo mundo: cuántos correos y decisiones llegan, qué se repite, cuánto se aprueba en la Comisión y si alguna actividad de
 * agenda es siempre la mejor. Uso: npx tsx tools/balance/world-report.ts [temporadas=2] [equipos=alpine,mclaren,cadillac] [semilla=11]
 * Usa los textos reales si wire.ts está activo; si no, el banco de prueba.
 */
import { answerAll, game, play, testContent } from '../../tests/mgmt/world-fixture';
import type { AgendaActivity, GameState } from '../../src/core/types';
import { mondayOf, weekday } from '../../src/core/util/dates';
import { agendaOptions, planAgenda, quality, tierOf, weekSlots } from '../../src/core/mgmt/world/agenda';
import { content } from '../../src/core/mgmt/world/content';
import { weekKind } from '../../src/core/mgmt/world/ctx';

const [seasons = '2', teams = 'alpine,mclaren,cadillac', seed = '11'] = process.argv.slice(2), REAL = content().events.length > 0; if (!REAL) testContent();
const f = (v: number, d = 1): string => v.toFixed(d).replace('.', ','), avg = (l: number[]): number => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
console.log(`Textos: ${REAL ? `reales (${content().events.length} sucesos, ${content().storylines.length} historias)` : 'banco de prueba'}\n`);
for (const team of teams.split(',')) {
  const s = game(Number(seed), team), seen = new Set(s.inbox.map(m => m.id)), weeks = new Map<string, { kind: string; dec: number; world: number; info: number }>(), src = new Map<string, number>(), top = new Map<string, number>(), tiers = { bad: 0, ok: 0, good: 0, great: 0 }, energy: number[] = [], press: string[] = [], qs: string[] = [];
  const from = new Map<string, number>(); let lastPress = '', news = 0; const nseen = new Set(s.news.map(x => x.id)), heads = new Map<string, number>(), t0 = Date.now(); let empty = 0, weeksN = 0;
  const each = (x: GameState): void => {
    const w = mondayOf(x.date), k = weeks.get(w) ?? { kind: weekKind(x), dec: 0, world: 0, info: 0 }; weeks.set(w, k);
    for (const m of x.inbox) { if (seen.has(m.id)) continue; seen.add(m.id); const mine = !!m.vars?._src || !!m.choices?.some(c => c.action?.startsWith('w:')); if (m.choices?.length) { k.dec++; if (mine) k.world++; } else k.info++; if (m.vars?._src) { const id = String(m.vars._src), key = id.startsWith('ev:') ? `${x.year} ${id}` : id; src.set(key, (src.get(key) ?? 0) + 1); } if (!m.vars?._src) { const g = m.fromRole || m.from; from.set(g, (from.get(g) ?? 0) + 1); } }
    for (const n of x.news) if (!nseen.has(n.id)) { nseen.add(n.id); news++; heads.set(n.headline, (heads.get(n.headline) ?? 0) + 1); }
    if (x.press && x.press.id !== lastPress) { lastPress = x.press.id; press.push(x.press.context); qs.push(...x.press.questions.map(q => `${x.year}${q.text}`)); }
    answerAll(x);
    if (weekday(x.date) === 1 && x.agenda.week === x.date && !x.agenda.planned.length) {
      weeksN++; energy.push(x.agenda.energy); const rank = agendaOptions(x).filter(o => o.available).map(o => { const tg = o.targets?.length ? o.targets.map(t => t.id).sort((a, b) => quality(x, o.activity, b).need - quality(x, o.activity, a).need)[0] : undefined, q = quality(x, o.activity, tg); return { a: o.activity, tg, v: q.need * q.fresh * (o.cost === 2 ? 0.8 : 1), q: q.q }; }).sort((a, b) => b.v - a.v);
      if (rank[0]) top.set(rank[0].a, (top.get(rank[0].a) ?? 0) + 1); let room = weekSlots(x); for (const r of rank) { if (room <= 1) break; if (planAgenda(x, r.a as AgendaActivity, r.tg).ok) { room--; tiers[tierOf(r.q)]++; } } if (!rank.length) empty++;
    }
  };
  const y0 = s.year, end = `${y0 + Number(seasons) - 1}-12-30`; while (s.date < end && !s.manager.unemployed) play(s, 1, each);
  const W = [...weeks.values()], by = (k: string): number[] => W.filter(w => w.kind === k).map(w => w.dec), props = s.politics.proposals.filter(p => p.status !== 'open'), yrs = s.year - y0 + 1;
  console.log(`== ${team} · ${yrs} temporada(s)${s.manager.unemployed ? ` · despedido el ${s.date}` : ''} · ${f((Date.now() - t0) / 1000)} s`);
  console.log(`  decisiones por semana: ${f(avg(W.map(w => w.dec)))} (máx. ${Math.max(...W.map(w => w.dec))}); del mundo ${f(avg(W.map(w => w.world)))}; semanas con más de 5: ${W.filter(w => w.dec > 5).length} de ${W.length}; sin ninguna: ${W.filter(w => !w.dec).length}`);
  console.log(`  por tipo de semana: ${['race', 'tour', 'normal', 'quiet', 'shutdown'].map(k => `${k} ${f(avg(by(k)))}`).join(' · ')}; informativos por semana: ${f(avg(W.map(w => w.info)))}`);
  console.log(`  sucesos por temporada: ${f([...src.entries()].filter(([k]) => k.includes('ev:')).reduce((a, [, n]) => a + n, 0) / yrs)}; repetidos en el año: ${[...src.entries()].filter(([k, n]) => k.includes('ev:') && n > 1).length}; historias: ${s.storylines.length} (${s.storylines.filter(x => x.done).length} cerradas)`);
  console.log(`  prensa: ${press.length} ruedas (${f(press.length / yrs)} por año), ${[...new Set(press)].map(p => `${p} ${press.filter(x => x === p).length}`).join(', ')}; preguntas repetidas en el año: ${qs.length - new Set(qs).size}`);
  console.log(`  noticias por semana: ${f(news / W.length)}; titulares iguales: ${[...heads.values()].filter(n => n > 1).length} de ${heads.size}`);
  console.log(`  Comisión: ${props.filter(p => p.status === 'passed').length} aprobadas de ${props.length} · ${props.filter(p => p.status === 'passed').map(p => p.key).join(', ')}`);
  console.log(`  investigaciones ${s.politics.investigations.length}, directivas ${s.politics.directives.length}, inteligencia ${s.politics.intel.length}; compromisos: ${['kept', 'broken', 'open', 'renegotiated', 'void'].map(k => `${k} ${s.commitments.filter(c => c.status === k).length}`).join(', ')}`);
  console.log(`  agenda, la que más falta hacía: ${[...top.entries()].sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${Math.round((n / weeksN) * 100)}%`).join(', ')}; energía media ${f(avg(energy), 0)} (mín. ${f(Math.min(...energy), 0)}); calidad: ${JSON.stringify(tiers)}`);
  console.log(`  voces que se fueron: ${s.voices.filter(v => v.gone).length}, vínculo medio ${f(avg(s.voices.filter(v => !v.gone).map(v => v.bond)), 0)}; logros ${s.achievements.length}; oficio ${JSON.stringify(Object.fromEntries(Object.entries(s.manager.skills).map(([k, v]) => [k, Math.round(v)])))}; clima ${JSON.stringify(Object.fromEntries(Object.entries(s.climate).map(([k, v]) => [k, Math.round(v)])))}`);
  console.log(`  otros correos: ${[...from.entries()].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  console.log(`  avisos del registro: ${[...new Set(((s as unknown as { log?: { msg?: string }[] }).log ?? []).map(l => l.msg ?? ''))].filter(l => /incompleto|Error/.test(l)).slice(0, 5).join(' | ') || 'ninguno'}\n`);
}
