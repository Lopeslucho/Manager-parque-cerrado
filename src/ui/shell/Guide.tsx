/** La jefa de gabinete: aparece a los 40 segundos sin que pase nada útil o al segundo intento fallido, dice una frase y se va. */
import { useEffect, useRef, useState } from 'react';
import { useAdvance } from '@app/advance';
import { usePrefs } from '@app/prefs';
import { navigate, useRouter } from '@app/router';
import { run, useApp, useSel } from '@app/store';
import { Button, Icono, PersonAvatar, toast } from '@ui/kit';
import { typing } from '@ui/kit/cx';
import { VOICE_NAMES } from '../../content/cast';
import { idle, stuck, type Advice } from './consejos';

const IDLE = 40_000, REST = 180_000, TICK = 2_000;
const never = -1e9;

export function Guide() {
  const on = useSel((s) => s.settings.rookieHelp), who = useSel((s) => s.voices?.find((v) => v.role === 'cabinet')?.name ?? VOICE_NAMES.cabinet[0]!), rev = useApp((s) => s.rev), fail = useApp((s) => s.fail), screen = useRouter((r) => r.screen), param = useRouter((r) => r.param), running = useAdvance((x) => x.running);
  const [tip, setTip] = useState<Advice | null>(null), since = useRef(performance.now()), last = useRef(never);
  const say = (a: Advice): void => { last.current = performance.now(); setTip(a); const { seenTips, set } = usePrefs.getState(); if (!seenTips.includes(a.key)) set({ seenTips: [...seenTips, a.key].slice(-300) }); };
  // cambiar de pantalla o decidir algo cuenta como avanzar: el consejo ya no hace falta
  useEffect(() => { since.current = performance.now(); setTip(null); }, [screen, param, rev, running]);
  useEffect(() => { if (on && fail && fail.n === 2) say(stuck(fail.reason, screen)); }, [fail]);
  useEffect(() => {
    if (!on) return;
    const busy = (e: Event): void => { if ((e.target as Element).closest?.('button, a, input, select, summary, [role=button]')) since.current = performance.now(); };
    const t = setInterval(() => {
      const now = performance.now(), g = useApp.getState().game;
      if (!g || document.hidden || now - since.current < IDLE || now - last.current < REST || useAdvance.getState().running || document.querySelector('dialog[open]') || typing(document.activeElement)) return;
      const r = useRouter.getState(), a = idle(g, r.screen, r.param, usePrefs.getState().seenTips);
      if (a) say(a); else since.current = now;
    }, TICK);
    document.addEventListener('click', busy, true); document.addEventListener('input', busy, true);
    return () => { clearInterval(t); document.removeEventListener('click', busy, true); document.removeEventListener('input', busy, true); };
  }, [on]);
  if (!on || !tip) return <div role="status" className="u-oculto" />;
  const off = (): void => { setTip(null); run((_, s) => { s.settings.rookieHelp = false; }); toast(`${who.split(' ')[0]} no te interrumpe más. Se vuelve a prender en Opciones.`); };
  return (
    <aside className="guia" role="status" aria-label={`${who}, jefa de gabinete`}>
      <PersonAvatar name={who} size={40} headset={false} />
      <div><p><b>{who}</b> {tip.text}</p>
        <div className="guia-pie">{tip.go && <Button size="s" kind="primary" onClick={() => { const g = tip.go!; setTip(null); navigate(g.screen, g.id); }}>{tip.go.label}</Button>}<button type="button" onClick={off}>No me ayudes más</button></div>
      </div>
      <button type="button" className="guia-x" aria-label="Cerrar" onClick={() => setTip(null)}><Icono n="cerrar" size={18} /></button>
    </aside>
  );
}
