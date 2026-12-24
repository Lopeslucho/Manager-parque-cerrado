import '@fontsource-variable/archivo/wdth.css';
import { renderCarPreview, type PreviewArea } from '../../src/render/cars/preview';
import teams from '../../src/core/data/json/teams.json';
const q = new URLSearchParams(location.search); const id = q.get('team') ?? 'alpine'; const t = (teams as any[]).find((x) => x.id === id) ?? (teams as any[])[0];
const p = await renderCarPreview(document.getElementById('c') as HTMLCanvasElement, { colors: t.colors, livery: q.get('livery') ?? 'flecha', finish: (q.get('finish') as any) ?? 'gloss', number: +(q.get('n') ?? 43), code: q.get('code') ?? 'COL', teamName: t.name, helmet: ['#74ACDF', '#FFFFFF', '#F6B40E'], sponsors: ['Quorvane', 'Halcyra', 'Nórtika', 'Vexal', 'Lumbre'], compound: (q.get('tyre') as any) ?? 'S', quality: 'high' });
if (q.get('focus')) p.focus(q.get('focus') as PreviewArea);
if (q.get('az')) p.orbit(+q.get('az')!, +(q.get('el') ?? 0.2), +(q.get('d') ?? 7.6));
p.render(); (window as any).preview = p; (window as any).listo = true;
