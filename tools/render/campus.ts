/** Sede del equipo. PAGE=tools/render/campus.html node tools/render/world.mjs <carpeta> "q=media" a "n=5&az=.5&el=.5&d=330" b "n=10&obra=cfd&sel=hq&hora=21&foco=hq" */
import '@fontsource-variable/archivo/wdth.css';
import { CAMPUS, CampusView, type CampusState } from '../../src/render/campus';
import teams from '../../src/core/data/json/teams.json';
const q = new URLSearchParams(location.search), c = document.getElementById('c') as HTMLCanvasElement;
const mira = (): CampusState => { const t = (teams as any[]).find((x) => x.id === (q.get('team') ?? 'alpine')) ?? (teams as any[])[0], n = q.get('n'); return { levels: Object.fromEntries(CAMPUS.map((k) => [k, n ? +n : t.facilities[k]])) as CampusState['levels'], works: Object.fromEntries((q.get('obra') ?? '').split(',').filter(Boolean).map((k) => [k, true])), colors: t.colors, selected: (q.get('sel') as any) || null }; };
const v = await CampusView.create(c, mira(), { quality: (q.get('q') as any) ?? 'media', hour: +(q.get('hora') ?? 16.8), keepBuffer: true });
const poner = (): void => { v.set(mira()); v.setHour(+(q.get('hora') ?? 16.8)); v.focus((q.get('foco') as any) || null); v.orbit(+(q.get('az') ?? 0.5), +(q.get('el') ?? 0.52), +(q.get('d') ?? (q.get('foco') ? 150 : 330))); };
poner(); const orig = c.toDataURL.bind(c); c.toDataURL = ((...a: [string?, number?]) => { v.render(0); return orig(...a); }) as never;
(window as any).ir = async (u: string): Promise<void> => { for (const k of ['n', 'az', 'el', 'd', 'hora', 'obra', 'sel', 'foco', 'team']) q.delete(k); new URLSearchParams(u).forEach((x, k) => q.set(k, x)); poner(); v.render(0); };
(window as any).campus = v; (window as any).stats = () => v.engine.stats; (window as any).listo = true;
