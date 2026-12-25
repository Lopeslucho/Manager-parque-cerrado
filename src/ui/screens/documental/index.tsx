/** Documental: ¿cómo fue tu año? La función a pantalla completa y, antes, el afiche con las escenas elegidas. */
import { useMemo, useState, type CSSProperties } from 'react';
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { fechaCorta } from '@core/util/dates';
import { Button, cx, EmptyState, onColor, Screen, useTracks } from '@ui/kit';
import './documental.css';
import { plural, teamColor } from '../clasificacion/comun';
import { Cine, dura, montaje } from './Cine';
import { film, years, type Plano } from './planos';
import { Aerea } from './Visual';

const min = (s: number): string => (s < 75 ? `${Math.round(s / 5) * 5} segundos` : `${Math.round(s / 60)} ${Math.round(s / 60) === 1 ? 'minuto' : 'minutos'}`);
export default function Documental({ param = '' }: { param?: string }) {
  const s = useGame(), Y = years(s), [py, pr] = param.split(':'), year = Y.includes(Number(py)) ? Number(py) : Y[0], fired = pr === 'fired' || (year === s.year && !!s.manager.unemployed && s.manager.career.at(-1)?.reason === 'fired'), [play, setPlay] = useState<number | null>(null), tracks = useTracks();
  const f = useMemo(() => (year ? film(s, year, fired ? 'fired' : 'season') : null), [s, year, fired]);
  if (!f || !f.planos.length) return <Screen title="Documental"><EmptyState icon="estrella" title="Todavía no pasó nada que filmar" action={<Button kind="primary" onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>La cámara ya está en la fábrica. La primera victoria, un despido, una promesa rota: cuando pase algo que valga la pena contar, la escena aparece acá.</EmptyState></Screen>;
  const t = s.teams[f.team]!, T = montaje(f), main = [...f.planos].sort((a, b) => b.weight - a.weight), circ = main.map((p) => (p.v.k === 'pista' ? p.v.circuit : '')).find((c) => tracks.has(c)) ?? f.home, col = teamColor(t);
  const older = Y[Y.indexOf(year!) + 1], open = (y: number): void => navigate('documental', y === s.year ? undefined : `${y}:season`);
  const at = (p: Plano): number => T.findIndex((x) => x.k === 'plano' && x.p === p);
  return (
    <Screen className="doc" flush>
      <section className="doc-afiche" style={{ '--tc': col, '--tp': t.colors.primary, '--to': onColor(t.colors.primary) } as CSSProperties}>
        <Aerea id={circ} color={col} still />
        <div className="doc-titulo">
          <p>{f.trailer ? 'Avance: lo que va del año' : f.reason === 'fired' ? 'Hasta la puerta' : 'El documental del año'}</p>
          <h1><span>{t.name}</span><b>{f.year}</b></h1>
          <p className="doc-sinopsis">{f.planos.length === 1 ? `Una escena: «${f.planos[0]!.title}».` : `${plural(f.planos.length, 'escena', 'escenas')}, de «${f.planos[0]!.title}» a «${f.planos.at(-1)!.title}».`} {f.closing.split('\n')[0]}</p>
          <div className="doc-acc"><Button kind="primary" icon="play" onClick={() => setPlay(0)}>{f.trailer ? 'Ver el avance' : 'Ver el documental'}</Button><span>Dura {min(dura(f))}</span></div>
        </div>
      </section>
      <div className="doc-abajo">
        <section><h2>Las escenas</h2>
          <ol className="doc-escenas">{f.planos.map((p) => <li key={p.id} className={cx(p.bad && 'es-malo', p === main[0] && 'es-clave')}><button type="button" onClick={() => setPlay(at(p))}><time dateTime={p.date}>{fechaCorta(p.date)}</time><b>{p.title}</b><span>{p.text}</span></button></li>)}</ol>
        </section>
        {Y.length > 1 && <section><h2>Otros años</h2><ul className="doc-anios">{Y.filter((y) => y !== year).map((y) => { const g = s.manager.career.find((c) => c.year === y), k = s.teams[g?.team ?? s.playerTeam]!; return <li key={y}><button type="button" style={{ background: k.colors.primary, color: onColor(k.colors.primary) }} onClick={() => open(y)}><b>{y}</b><span>{k.name}{g ? `, ${g.pos}.º` : ''}</span></button></li>; })}</ul></section>}
      </div>
      {play !== null && <Cine key={f.year} s={s} f={f} from={play} onClose={() => setPlay(null)} {...(older ? { next: { label: `Ver ${older}`, run: () => { open(older); setPlay(0); } } } : {})} />}
    </Screen>
  );
}
