/** Ayuda (tecla H): consejos de la pantalla donde estás, el glosario completo con buscador y cómo retomar la guía. */
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { usePrefs } from '@app/prefs';
import { useRouter } from '@app/router';
import { screenDef } from '@ui/screens/registry';
import { Button, cx, Icono, Modal, sfx } from '@ui/kit';
import { GLOSSARY, GRUPOS, ONBOARDING, SCREEN_TIPS, type GrupoTermino, type Termino } from '../../content/help';

const useManual = create<{ open: boolean; term?: string }>()(() => ({ open: false }));
export const openManual = (term?: string): void => { sfx('paper'); useManual.setState({ open: true, term }); };
const plain = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const INDEX = GLOSSARY.map((t) => ({ t, name: plain(t.title), all: plain(`${t.title} ${t.id} ${t.short} ${t.long}`) }));
export function Manual() {
  const { open, term } = useManual(), screen = useRouter((r) => r.screen), [q, setQ] = useState(''), [g, setG] = useState<GrupoTermino | 'aca'>('aca'), dq = plain(useDeferredValue(q).trim()), tips = SCREEN_TIPS[screen] ?? [], { guia, set } = usePrefs();
  useEffect(() => { if (!open) return; const t = term ? GLOSSARY.find((x) => x.id === term || x.key === term) : undefined; setQ(t ? t.title : ''); setG('aca'); }, [open, term]);
  const hits = useMemo(() => (dq ? INDEX.filter((x) => dq.split(/\s+/).every((w) => x.all.includes(w))).sort((a, b) => Number(b.name.startsWith(dq)) - Number(a.name.startsWith(dq)) || Number(b.name.includes(dq)) - Number(a.name.includes(dq))).map((x) => x.t) : g === 'aca' ? [] : GLOSSARY.filter((t) => t.grupo === g)), [dq, g]);
  const row = (t: Termino) => <div key={t.id}><dt>{t.title}</dt><dd>{t.long || t.short}{dq && <small>{GRUPOS[t.grupo]}</small>}</dd></div>, left = ONBOARDING.length - guia.done.length;
  return (
    <Modal open={open} onClose={() => useManual.setState({ open: false })} title="Ayuda" size="l" className="manual">
      <label className="manual-busca"><Icono n="buscar" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Un término: undercut, tope, clipping…" aria-label="Buscar en el glosario" autoComplete="off" spellCheck={false} /></label>
      <div className="manual-dos">
        <nav aria-label="Temas"><button type="button" aria-current={!dq && g === 'aca'} onClick={() => { setQ(''); setG('aca'); }}>{screenDef(screen)?.title ?? 'Esta pantalla'}</button>{(Object.keys(GRUPOS) as GrupoTermino[]).map((k) => <button key={k} type="button" aria-current={!dq && g === k} onClick={() => { setQ(''); setG(k); }}>{GRUPOS[k]}</button>)}</nav>
        <div className="manual-hoja" key={dq ? 'q' : g}>
          {!dq && g === 'aca' ? <>
            <ul className="manual-tips">{tips.map((t) => <li key={t}>{t}</li>)}</ul>
            <section><h3>Los doce primeros pasos</h3><ol>{ONBOARDING.map((p) => <li key={p.id} className={cx(guia.done.includes(p.id) && 'es-ya')}><b>{p.title}</b> {p.text}</li>)}</ol>
              {(guia.off || left === 0) && <Button size="s" onClick={() => { set({ guia: { done: left === 0 ? [] : guia.done, off: false } }); useManual.setState({ open: false }); }}>{left === 0 ? 'Hacer la guía otra vez' : 'Retomar la guía'}</Button>}</section>
          </> : hits.length ? <dl>{hits.map(row)}</dl> : <p className="u-2">No hay nada con «{q}». Probá con la palabra que se escucha en la transmisión.</p>}
        </div>
      </div>
    </Modal>
  );
}
