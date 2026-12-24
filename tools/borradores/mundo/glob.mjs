import { createServer } from '/home/user/manager-parque-cerrado/node_modules/vite/dist/node/index.js';
const s = await createServer({ root: '/home/user/manager-parque-cerrado', configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false }, optimizeDeps: { noDiscovery: true }, cacheDir: '/tmp/claude-0/s/446207330628/scratchpad/mundo/vite' });
const r = await s.transformRequest('/src/core/mgmt/world/wire.ts', { ssr: true }); console.log(r.code.slice(r.code.indexOf('let found'), r.code.indexOf('let found') + 260));
const m = await s.ssrLoadModule('/src/core/mgmt/world/wire.ts'); const c = await s.ssrLoadModule('/src/core/mgmt/world/content.ts'); const b = c.content(); console.log(b.events.length, b.storylines.length, typeof b.voiceLine, typeof b.pickPress, Object.keys(b.agenda).length);
await s.close();
