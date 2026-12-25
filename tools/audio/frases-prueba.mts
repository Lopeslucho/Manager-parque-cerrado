/** Recorre todos los textos que arma la radio de la carrera (src/ui/screens/carrera/{relato,textos}.ts), con datos inventados, y avisa cuál queda sin voz o apunta a una frase que no está en el guion.
    Uso: npx tsx tools/audio/frases-prueba.mts [-v] */
import { readFileSync } from 'node:fs';
import { dicho } from '../../src/audio/frases';
const G = JSON.parse(readFileSync(new URL('./guion.json', import.meta.url), 'utf8')) as Record<string, Record<string, string[]>>, ver = process.argv.includes('-v');
const src = (f: string): string => readFileSync(new URL(`../../src/ui/screens/carrera/${f}`, import.meta.url), 'utf8');
type V = Parameters<typeof dicho>[0]; const casos: [V, string][] = [];
// relato: cada plantilla de texto, con sus ${} reemplazados
const llena = (t: string): string => t.replace(/\$\{viejo > 5 \? ` y su goma[^`]*`[^}]*\}[^}]*\}/, ' y su goma tiene 8 vueltas más').replace(/\$\{viejo > 5 \?.*$/, ' Su goma tiene 8 vueltas más.').replace(/\$\{n\}/g, 'Quedan tres').replace(/\$\{(na|nd|q|o)\}/g, 'Norris').replace(/\$\{(gA|gD)\}/g, '0,8').replace(/\$\{A && propio[^}]*\}/, '0,8').replace(/\$\{n1\([^}]*\}/g, '0,15').replace(/\$\{vueltas\([^}]*\}/g, '4 vueltas').replace(/\$\{c\.pos\}/g, '9');
for (const m of src('relato.ts').matchAll(/`((?:[^`\\]|\$\{[^}]*\})*)`/g)) { const t = llena(m[1]!); if (/^(q\$|\$\{base|\$\{c\.pos\}\.º\.\$)/.test(m[1]!) || t.length < 12 || /^ /.test(t) || /^\d\.º\./.test(t)) continue; const pil = /calientan|aire de|por dónde/.test(t); casos.push([pil ? 'piloto' : 'ingeniero', t]); }
for (const t of ['Las gomas están al límite. Así no puedo seguir mucho más.', 'No me queda goma. Paremos ya.', 'Se me empiezan a ir las de atrás.', 'La delantera izquierda ya no responde igual.', 'Soy más rápido, pero no tengo por dónde pasar.']) casos.push(['piloto', t]);
for (const t of ['9.º. Norris a 2,4, Sainz a 1,1 atrás. Seguimos con el plan.', '1.º. Adelante no hay nadie, Sainz a 6,3 atrás. Pensamos parar en 4 vueltas, por duros.', '14.º. Estás solo. Con esta goma, hasta el final.', '3.º. Norris a 0,9. Pensamos parar en 1 vuelta, por medios.']) casos.push(['ingeniero', t]);
// sucesos: lo que sale de L('voz', `texto`)
for (const m of src('textos.ts').matchAll(/L\((?:mio \? '(\w+)' : )?'(\w+)', (?:mio \? '[^']*' : |num\([^?]*\? |a\.\w+ \? |a\.kind === 'fine' \? )?[`']([^`']{4,})[`']/g)) casos.push([(m[1] ?? m[2]) as V, m[3]!.replace(/\$\{num\(a\.sector[^}]*\}/g, '2').replace(/\$\{num\(a\.pos\)\}/g, '7').replace(/\$\{n1\(num\(a\.time\), 2\)\}/, '2,41').replace(/\$\{a\.double[^}]*\}/, 'Doble amarilla').replace(/\$\{gomas\([^}]*\}/g, 'duros').replace(/\$\{PORQUE_BOX.*$/, ', por la lluvia.').replace(/\$\{e\.type[^}]*\}/, 'Vuelta rápida').replace(/\$\{String\(a\.seg\)\}/, 'Q2').replace(/\$\{[^}]*\}/g, 'Norris')]);
for (const t of ['5 segundos de sanción para Norris por provocar un choque.', '10 segundos de sanción para Norris por x.', 'Paso por boxes para Norris por x.', 'Multa de 5000 € para el equipo de Norris por x.', 'Investigan a Norris y Sainz por x. Resuelven después de la carrera.']) casos.push(['direccion', t]);
let mudos = 0, rotos = 0; const usadas = new Set<string>();
for (const [v, t] of casos) {
  const d = dicho(v, t); if (!d) { mudos++; console.log('SIN VOZ', v, '·', t); continue; }
  const oral = d.claves.map((k) => { const [b, n] = k.split('#'), y = G[d.papel]![b!], x = y && n ? (y[+n - 1] ? [y[+n - 1]!] : undefined) : y; usadas.add(`${d.papel}.${k}`); if (!x) { rotos++; console.log('NO ESTÁ EN EL GUION', d.papel, k, '·', t); return '¿?'; } return x[0]!.split('|')[0]!; }).join(' ');
  if (ver) console.log(`${v.slice(0, 3)} «${t}»\n    → ${oral}`);
}
console.log(`${casos.length} textos, ${mudos} sin voz, ${rotos} rotos, ${usadas.size} frases del guion usadas`); process.exit(rotos ? 1 : 0);
