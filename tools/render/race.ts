/** Carrera completa con cuadros falsos. ?id=monza&q=media&cam=tv&auto=0&t=8&escena=race|grid|pits|battle|crash|sc|garage&desde=1200&hora=15&mes=9&lluvia=0&mojado=0&nube=.3 · &vivo=1 la deja correr */
import '@fontsource-variable/archivo/wdth.css';
import { RaceView, type CarVisual } from '../../src/render';
import { localToUtc } from '../../src/render/core/sun';
import circuits from '../../src/core/data/json/circuits.json';
import teams from '../../src/core/data/json/teams.json';
import { copyFrame } from '../../src/render/cars/history';
import { FakeSession } from './fakeSession';
const q = new URLSearchParams(location.search), n = (k: string, d: number): number => (q.get(k) !== null ? +q.get(k)! : d), id = q.get('id') ?? 'monza'; const geom = await (await fetch(`/tracks/${id}/track.json`)).json(), rc = (circuits as any[]).find((x) => x.id === id);
const TT = teams as any[]; const LV = ['flecha', 'ola', 'corte', 'bandas', 'degradado', 'punta', 'real']; const cars: CarVisual[] = Array.from({ length: 22 }, (_, i) => { const t = TT[i >> 1 % TT.length]; return { idx: i, teamId: t.id, teamName: t.name, colors: t.colors, livery: t.livery ?? LV[(i >> 1) % LV.length], number: [4, 81, 12, 63, 1, 6, 16, 44, 23, 55, 30, 41, 14, 18, 31, 87, 27, 5, 10, 43, 11, 77][i]!, code: 'AAA', helmet: [['#f2c40f', '#1c5bb8', '#e8432e'], ['#e94e1b', '#101318', '#f4f4f2']][i % 2] as any, second: i % 2 === 1 }; });
const c = document.getElementById('c') as HTMLCanvasElement; const t0 = performance.now(); const daylight = n('luz', 1);
const view = await RaceView.create(c, { geom, cars, utc: localToUtc(2026, n('mes', rc.month ?? 9), 6, n('hora', 15) * 60, rc.tz), lat: rc.lat, lon: rc.lon, seed: 11, event: `Gran Premio ${rc.shortName}`, quality: (q.get('q') as any) ?? 'media', player: [0, 1], keepBuffer: true, dynamic: false, ratio: 1 }); const carga = Math.round(performance.now() - t0);
let S: FakeSession, a: any, b: any; const nueva = (): void => { S = new FakeSession(geom, { cars: 22, scene: (q.get('escena') as any) ?? 'race', startS: n('desde', 1200), rain: n('lluvia', 0), wetness: n('mojado', 0), daylight, cloud: n('nube', 0.3) }); S.boxD = view.api.pitLane.stop; const f = S.frame(); f.dryLine = n('seca', 0); a = copyFrame(f); b = copyFrame(f); };
const paso = (dt: number, sub: number): void => { copyFrame(b, a); S.step(0.1); copyFrame(S.frame(), b); view.events(S.drainEvents()); for (let i = 1; i <= sub; i++) view.setFrame(a, b, i / sub, dt / sub, 1); };
const e = view.engine as any; const cam = (): void => view.setCamera((q.get('cam') as any) ?? 'tv', q.get('auto') !== null || q.get('cam') !== 'tv' ? n('auto', 0) : undefined);
/** adelanta sin dibujar y dibuja sólo los últimos cuadros */
const correr = (T: number): void => { nueva(); cam(); const real = e.render.bind(e); e.render = () => undefined; const N = Math.round(T * 10); for (let i = 0; i < N; i++) paso(0.1, 2); e.render = real; paso(0.1, 1); };
correr(n('t', 8)); (window as any).ir = (u: string): void => { new URLSearchParams(u).forEach((v, k) => q.set(k, v)); correr(n('t', 8)); }; (window as any).view = view; (window as any).stats = () => ({ ...view.stats, carga, toma: view.rig.label, modo: view.rig.mode, exp: +view.world.exposure.toFixed(3) }); (window as any).listo = true;
if (q.get('vivo')) { let l = performance.now(), acc = 0; const f = (): void => { const h = performance.now(), dt = Math.min(0.1, (h - l) / 1000); l = h; acc += dt; while (acc >= 0.1) { acc -= 0.1; copyFrame(b, a); S.step(0.1); copyFrame(S.frame(), b); view.events(S.drainEvents()); } view.setFrame(a, b, acc / 0.1, dt, 1); requestAnimationFrame(f); }; f(); }
