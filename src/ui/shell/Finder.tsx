/** Buscador rápido (Ctrl/⌘ + K o /): pantallas, pilotos, equipos, plantel, circuitos y acciones. */
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { create } from 'zustand';
import type { GameState } from '@core/types';
import { CIRCUITS } from '@core/data';
import { advance } from '@app/advance';
import { sfx } from '@app/audio';
import { navigate } from '@app/router';
import { saveNow, useApp } from '@app/store';
import { SCREENS } from '@ui/screens/registry';
import { GLOSSARY } from '../../content/help';
import { openManual } from './Manual';
import { cx, driverName, HelmetAvatar, Icono, KeyHint, label, Modal, openEntity, PersonAvatar, TeamMark, toast, TrackOutline } from '@ui/kit';

export const useFinder = create<{ open: boolean }>()(() => ({ open: false }));
export const openFinder = (): void => { sfx('tap'); useFinder.setState({ open: true }); };
interface Hit { key: string; group: string; text: string; sub?: string; find: string; art: ReactNode; run: () => void; weight: number }
const plain = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const build = (s: GameState): Hit[] => {
  const out: Hit[] = [], add = (h: Omit<Hit, 'find'> & { find?: string }): void => { out.push({ ...h, find: plain(`${h.text} ${h.find ?? ''} ${h.sub ?? ''}`) }); };
  for (const x of SCREENS) if (!['titulo', 'nueva', 'desafios', 'creditos', 'carrera'].includes(x.id)) add({ key: `p${x.id}`, group: 'Pantallas', text: x.title, find: x.find, art: <Icono n={x.icon} />, run: () => navigate(x.id), weight: 3 });
  add({ key: 'a1', group: 'Acciones', text: 'Avanzar un día', find: 'calendario tiempo', art: <Icono n="avanzar" />, run: () => void advance('day'), weight: 2 });
  add({ key: 'a2', group: 'Acciones', text: 'Guardar ahora', find: 'partida', art: <Icono n="guardar" />, run: () => void saveNow().then(() => toast('Partida guardada', { tone: 'ok' })), weight: 2 });
  for (const t of Object.values(s.teams)) add({ key: `t${t.id}`, group: 'Equipos', text: t.name, sub: t.isPlayer ? 'tu equipo' : t.base.city, find: `${t.fullName} ${t.shortCode}`, art: <TeamMark team={t} size={24} />, run: () => openEntity('team', t.id), weight: 2.5 });
  for (const d of Object.values(s.drivers)) if (d.series !== 'RETIRED') add({ key: `d${d.id}`, group: 'Pilotos', text: driverName(d), sub: d.contract ? s.teams[d.contract.team]?.name : (d.seriesTeam ? `${d.series}, ${d.seriesTeam}` : 'sin equipo'), find: d.code, art: <HelmetAvatar colors={d.helmet} seed={d.id} size={24} />, run: () => openEntity('driver', d.id), weight: d.series === 'F1' ? 2.4 : 1 });
  for (const p of Object.values(s.staff)) add({ key: `s${p.id}`, group: 'Plantel', text: p.name, sub: `${label('staffRole', p.role)}${p.team ? `, ${s.teams[p.team]?.name}` : ', libre'}`, art: <PersonAvatar name={p.name} colors={p.team ? s.teams[p.team]?.colors : undefined} size={24} />, run: () => openEntity('staff', p.id), weight: p.team === s.playerTeam ? 2 : 0.8 });
  for (const c of CIRCUITS) add({ key: `c${c.id}`, group: 'Circuitos', text: c.name, sub: c.country, find: `${c.city} ${c.shortName}`, art: <TrackOutline id={c.id} size={24} stroke={7} />, run: () => openEntity('circuit', c.id), weight: s.season.rounds.some((r) => r.circuit === c.id) ? 1.6 : 0.6 });
  for (const t of GLOSSARY) add({ key: `g${t.id}`, group: 'Glosario', text: t.title, sub: t.short.length > 60 ? undefined : t.short, art: <Icono n="ayuda" />, run: () => openManual(t.id), weight: 0.4 });
  return out;
};
export function Finder() {
  const open = useFinder((s) => s.open), game = useApp((s) => s.game), [q, setQ] = useState(''), [at, setAt] = useState(0), list = useRef<HTMLDivElement>(null), dq = useDeferredValue(q);
  const all = useMemo(() => (open && game ? build(game) : []), [open, game]);
  const hits = useMemo(() => {
    const w = plain(dq).split(/\s+/).filter(Boolean);
    if (!w.length) return all.filter((h) => h.group === 'Pantallas' || h.group === 'Acciones').slice(0, 9);
    return all.flatMap((h) => { let n = h.weight; const name = plain(h.text); for (const x of w) { const i = h.find.indexOf(x); if (i < 0) return []; n += name.startsWith(x) ? 6 : name.split(' ').some((y) => y.startsWith(x)) ? 4 : h.find.includes(` ${x}`) ? 2 : 0.5; } return [{ h, n }]; }).sort((a, b) => b.n - a.n).slice(0, 9).map((x) => x.h);
  }, [all, dq]);
  useEffect(() => { if (open) { setQ(''); setAt(0); } }, [open]);
  useEffect(() => setAt(0), [dq]);
  const close = (): void => useFinder.setState({ open: false }), go = (h?: Hit): void => { if (!h) return; close(); sfx('tab'); h.run(); };
  return (
    <Modal open={open} onClose={close} locked label="Buscar" className="buscador">
      <div className="buscador-caja" onKeyDown={(e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % Math.max(1, hits.length); setAt(n); list.current?.children[n]?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); go(hits[at]); } else if (e.key === 'Escape') { e.preventDefault(); close(); }
      }}>
        <label className="buscador-campo"><Icono n="buscar" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Piloto, equipo, pantalla, circuito o término" aria-label="Buscar" role="combobox" aria-expanded aria-controls="buscador-lista" autoComplete="off" spellCheck={false} /><button type="button" className="enlace" onClick={close}>Cerrar</button></label>
        <div ref={list} id="buscador-lista" role="listbox" aria-label="Resultados">
          {hits.map((h, i) => <button key={h.key} type="button" role="option" aria-selected={i === at} className={cx(i === at && 'es-actual')} onPointerMove={() => setAt(i)} onClick={() => go(h)}><span className="buscador-ic">{h.art}</span><span className="u-crece u-corta">{h.text}{h.sub && <small> {h.sub}</small>}</span><small>{h.group}</small></button>)}
          {!hits.length && <p className="lista-nada">No hay nada con «{q}». Probá con el apellido o parte del nombre.</p>}
        </div>
        <footer><span><KeyHint k="↑+↓" /> moverse</span><span><KeyHint k="Enter" /> abrir</span><span><KeyHint k="Esc" /> cerrar</span></footer>
      </div>
    </Modal>
  );
}
