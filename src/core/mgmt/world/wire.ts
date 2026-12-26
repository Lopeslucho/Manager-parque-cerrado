/**
 * Conecta los bancos de src/content con el motor del mundo. Es el único archivo de world/ que importa textos concretos.
 * Lo ya entregado entra con import normal. Lo que falta SE ACTIVA SOLO: apenas exista el archivo con ese nombre exportado, Vite lo encuentra
 * (ver LATER) y no hay que tocar nada. Con tsx (tools/) no hay `import.meta.glob` y quedan los textos de repuesto del motor.
 */
import { EVENTS } from '../../../content/events';
import { NEGOCIO } from '../../../content/inbox/negocio';
import { STORYLINES } from '../../../content/storylines';
import { actorVars } from '../../../content/vars';
import { voiceLine } from '../../../content/voices';
import { setContent, type ContentBank } from './content';

setContent({ events: EVENTS, storylines: STORYLINES, mails: NEGOCIO, actorVars, voiceLine: (role, trigger, vars, rnd, mem) => voiceLine(role, trigger as Parameters<typeof voiceLine>[1], vars, rnd, mem) });

/** nombre exportado → casillero del banco. Archivos: content/{press,news}/index.ts y content/{agenda,achievements,documentary}.ts */
const LATER: Record<string, keyof ContentBank> = {
  pickPress: 'pickPress', pressHeadline: 'pressHeadline', pressArticle: 'pressArticle', writeNews: 'writeNews', AGENDA: 'agenda', ACHIEVEMENTS: 'achievements', MOMENTS: 'moments',
};
let found: Record<string, Record<string, unknown>> = {};
try {
  found = import.meta.glob<Record<string, unknown>>(['../../../content/press/index.ts', '../../../content/news/index.ts', '../../../content/agenda.ts', '../../../content/achievements.ts', '../../../content/documentary.ts'], { eager: true });
} catch { /* fuera de Vite */ }
for (const m of Object.values(found)) for (const [name, slot] of Object.entries(LATER)) if (m[name] !== undefined) setContent({ [slot]: m[name] } as Partial<ContentBank>);
