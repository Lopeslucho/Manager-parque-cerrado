/** Correo: quién espera una respuesta tuya, hasta cuándo, y qué pasa si no la das. */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameState, InboxItem } from '@core/types';

import { useHotkeys } from '@app/hotkeys';
import { cuando, hace } from '@app/milestones';
import { goBack, navigate } from '@app/router';
import { run, useGame } from '@app/store';
import { Button, cx, EmptyState, Icono, Screen, Segmented, Select, useMobile } from '@ui/kit';
import { groups, icon, left, minor, ORIGIN, waiting, type Box } from './bandeja';
import { Lectura } from './Lectura';
import './correo.css';

const list = (n: number, one: string, many: string): string => (n === 1 ? one : `${n} ${many}`);
/** La jefa de gabinete ya filtró la bandeja: dice en una frase qué es para hoy. */
function brief(s: GameState): string {
  const p = s.inbox.filter(waiting), now = p.filter((i) => i.urgent || left(s, i) <= 0).length, soon = p.filter((i) => !i.urgent && left(s, i) > 0 && left(s, i) <= 3).length, un = s.inbox.filter((i) => !i.read && !waiting(i) && !minor(i)).length;
  if (now) return `${list(now, 'Una respuesta es para hoy', 'respuestas son para hoy')}.${p.length > now ? ` ${list(p.length - now, 'Otra puede esperar', 'más pueden esperar')}.` : ''}`;
  if (soon) return `${list(soon, 'Una respuesta vence', 'respuestas vencen')} en los próximos tres días.`;
  if (p.length) return `${list(p.length, 'Una respuesta pendiente', 'respuestas pendientes')}, sin apuro.`;
  return un ? `Nadie espera tu respuesta. ${list(un, 'Un mensaje para leer', 'mensajes para leer')} cuando puedas.` : 'Todo contestado y todo leído.';
}
function Row({ s, i, on }: { s: GameState; i: InboxItem; on: boolean }) {
  const w = waiting(i), n = left(s, i);
  return (
    <li><button type="button" id={`cor-${i.id}`} aria-current={on ? 'true' : undefined} className={cx('cor-fila', !i.read && 'es-nuevo', w && 'es-pend', minor(i) && 'es-menor')} onClick={() => navigate('correo', i.id)}>
      <Icono n={icon(i)} size={19} />
      <span className="u-crece"><b>{i.subject}</b><small>{i.from}{!w && i.chosen ? (i.vars?._auto ? ', venció sin respuesta' : ', contestado') : ''}</small></span>
      <span className={cx('cor-cuando', w && (i.urgent || n <= 1) && 'es-ya')}>{w ? (i.urgent || n <= 0 ? 'hoy' : `vence ${cuando(s.date, i.expires!)}`) : hace(s.date, i.date)}</span>
      {!i.read && <span className="u-oculto">sin leer</span>}
    </button></li>
  );
}

export default function Correo({ param }: { param?: string }) {
  const s = useGame(), mobile = useMobile(), [box, setBox] = useState<Box>('todo'), [origin, setOrigin] = useState('*'), [q, setQ] = useState(''), scroll = useRef<HTMLDivElement>(null);
  const gs = groups(s, box, origin, q), flat = gs.flatMap((g) => g.items), pend = useMemo(() => s.inbox.filter(waiting).sort((a, b) => Number(b.urgent ?? 0) - Number(a.urgent ?? 0) || left(s, a) - left(s, b)), [s.inbox.length, s.date, s.inbox.filter(waiting).length]);
  const asked = param ? s.inbox.find((i) => i.id === param) : undefined, cur = asked ?? (mobile ? undefined : flat[0]), next = pend.find((i) => i.id !== cur?.id && waiting(i));
  const un = s.inbox.filter((i) => !i.read && !waiting(i)).length;
  // Se da por leído cuando lo tenés a la vista, no por pasar por la lista
  useEffect(() => { if (!cur || cur.read) return; const id = setTimeout(() => run((a, g) => a.markRead(g, cur.id)), 500); return () => clearTimeout(id); }, [cur?.id, cur?.read]);
  useEffect(() => { scrollTo(0, 0); if (cur) document.getElementById(`cor-${cur.id}`)?.scrollIntoView({ block: 'nearest' }); }, [cur?.id]);
  const step = (d: number): void => { const k = flat.findIndex((i) => i.id === cur?.id), to = flat[Math.min(flat.length - 1, Math.max(0, k + d))]; if (to) navigate('correo', to.id, { replace: true }); };
  useHotkeys([{ k: 'arrowdown', label: 'Correo siguiente', group: 'Pantalla', run: () => step(1) }, { k: 'arrowup', label: 'Correo anterior', group: 'Pantalla', run: () => step(-1) }, { k: 'n', label: 'Lo próximo por contestar', group: 'Pantalla', run: () => { const x = pend.find((i) => i.id !== cur?.id) ?? pend[0]; if (x) navigate('correo', x.id); } }]);
  const readAll = (): void => { run((a, g) => { for (const i of g.inbox) if (!i.read && !waiting(i)) a.markRead(g, i.id); }, { ok: 'Todo marcado como leído' }); };
  if (mobile && cur) return <Screen className="cor-uno"><button type="button" className="cor-volver" onClick={() => goBack('correo')}><Icono n="atras" size={18} />Volver</button><Lectura s={s} i={cur} next={next} /></Screen>;
  const boss = s.voices.find((v) => v.role === 'cabinet' && !v.gone);
  return (
    <Screen flush className="cor">
      <div className="cor-lista">
        <header>
          <h1>Correo</h1>
          <p className="cor-jefa">{brief(s)}{boss && <span>{boss.name}, jefa de gabinete</span>}</p>
          <div className="cor-filtros">
            <Segmented size="s" label="Qué correos ver" value={box} onChange={setBox} options={[{ value: 'todo', label: 'Todo' }, { value: 'nuevo', label: un ? `Sin leer ${un}` : 'Sin leer' }, { value: 'decidido', label: 'Contestados' }]} />
            <Select label="De quién" value={origin} onChange={setOrigin} options={[{ value: '*', label: 'De todos' }, ...ORIGIN.filter((o) => s.inbox.some((i) => o.kinds.includes(i.kind))).map((o) => ({ value: o.id, label: o.label }))]} />
            <input className="entrada" type="search" placeholder="Buscar" aria-label="Buscar en el correo" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </header>
        <div ref={scroll} className="cor-grupos u-scroll">
          {gs.map((g) => <section key={g.key} className={cx(g.key === 'pend' && 'es-pend')}><h2>{g.title}{g.key === 'pend' && <span className="globo">{g.items.length}</span>}</h2><ul>{g.items.map((i) => <Row key={i.id} s={s} i={i} on={i.id === cur?.id} />)}</ul></section>)}
          {!flat.length && <EmptyState title={q || origin !== '*' ? 'Nada coincide' : box === 'nuevo' ? 'Está todo leído' : box === 'decidido' ? 'Todavía no contestaste nada' : 'La bandeja está vacía'} action={q || origin !== '*' || box !== 'todo' ? <Button size="s" onClick={() => { setQ(''); setOrigin('*'); setBox('todo'); }}>Ver todo el correo</Button> : undefined}>{q || origin !== '*' || box !== 'todo' ? undefined : 'Cuando avance el calendario va a empezar a llegar gente a tu puerta.'}</EmptyState>}
        </div>
        <footer><button type="button" className="enlace" onClick={() => navigate('opciones', 'delegar')}>Elegir qué resuelve tu gente</button>{un > 0 && <button type="button" className="enlace" onClick={readAll}>Marcar todo leído</button>}</footer>
      </div>
      <div className="cor-panel">{cur ? <Lectura key={cur.id} s={s} i={cur} next={next} /> : <EmptyState icon="correoAbierto" title="Nada para leer">Elegí un correo de la lista.</EmptyState>}</div>
    </Screen>
  );
}
