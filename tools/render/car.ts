/** Auto en estudio. Varias vistas con una carga: PAGE=tools/render/car.html node tools/render/world.mjs <carpeta> "x=1" a "team=ferrari&az=1.0&el=.15&d=7" b "team=audi&focus=sidepod" */
import '@fontsource-variable/archivo/wdth.css';
import { renderCarPreview, type PreviewArea } from '../../src/render/cars/preview';
import teams from '../../src/core/data/json/teams.json';
const q = new URLSearchParams(location.search), c = document.getElementById('c') as HTMLCanvasElement;
const mira = () => { const t = (teams as any[]).find((x) => x.id === (q.get('team') ?? 'alpine')) ?? (teams as any[])[0]; return { colors: t.colors, livery: q.get('livery') ?? 'real', finish: (q.get('finish') as any) ?? undefined, number: +(q.get('n') ?? 43), code: q.get('code') ?? 'COL', teamName: t.name, helmet: ['#74ACDF', '#FFFFFF', '#F6B40E'] as [string, string, string], sponsors: ['Quorvane', 'Halcyra', 'Nórtika', 'Vexal'], compound: (q.get('tyre') as any) ?? 'S' }; };
const p = await renderCarPreview(c, { ...mira(), quality: (q.get('q') as any) ?? 'high' });
const camara = (): void => { p.focus((q.get('focus') as PreviewArea) ?? 'car'); if (q.get('az')) p.orbit(+q.get('az')!, +(q.get('el') ?? 0.2), +(q.get('d') ?? 7.6)); };
camara(); const orig = c.toDataURL.bind(c); c.toDataURL = ((...a: [string?, number?]) => { p.render(); return orig(...a); }) as never;
(window as any).ir = async (u: string): Promise<void> => { for (const k of ['focus', 'az', 'el', 'd', 'livery']) q.delete(k); new URLSearchParams(u).forEach((v, k) => q.set(k, v)); p.update(mira()); camara(); await new Promise((r) => setTimeout(r, 1500)); };
(window as any).preview = p; (window as any).stats = () => ({}); (window as any).listo = true;
