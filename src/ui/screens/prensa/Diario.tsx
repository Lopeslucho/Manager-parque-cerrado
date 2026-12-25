/** La tapa: la noticia principal de cada edición, impresa como la imprimiría ese medio. */
import type { GameState, NewsItem } from '@core/types';
import { navigate } from '@app/router';
import { fechaCorta, fechaLarga } from '@core/util/dates';
import { CarImage, cx, EntityLink, IconButton } from '@ui/kit';
import type { Edicion } from './dicho';

/** Cada medio tiene su cabezal: ancho, peso y caja propios. */
const CAB: Record<string, string> = { 'El Vespertino': 'clasico', 'Chicana': 'grito', 'Cuaderno de Carga': 'tecnico', 'Radio Horquilla': 'redondo', 'Vuelta Previa': 'agencia', 'Tercera Cuerda': 'tecnico', 'Balance de Pista': 'negocio', 'Paddock Económico': 'negocio', 'El Escalón': 'redondo', 'Goma Vieja': 'grito', 'Il Cordolo': 'rosa', 'Kurvenblatt': 'aleman', 'Paddock Row': 'clasico', 'À la Corde': 'rosa' };
const foto = (s: GameState, n: NewsItem): string | null => { for (const id of n.about) { if (s.teams[id]) return id; const t = s.drivers[id]?.contract?.team; if (t && s.teams[t]) return t; } return null; };
const quien = (s: GameState, n: NewsItem) => n.about.slice(0, 3).map((id) => (s.drivers[id] ? <EntityLink key={id} kind="driver" id={id} /> : s.teams[id] ? <EntityLink key={id} kind="team" id={id} /> : null)).filter(Boolean);
export function Diario({ s, eds, k, open, go }: { s: GameState; eds: Edicion[]; k: number; open?: string; go: (k: number) => void }) {
  const e = eds[k]!, lead = e.news.find((n) => n.id === open) ?? e.news[0]!, rest = e.news.filter((n) => n !== lead), side = rest.slice(0, 3), low = rest.slice(3, 9), brief = rest.slice(9, 24), pic = foto(s, lead), t = pic ? s.teams[pic]! : null, who = quien(s, lead);
  const Nota = ({ n, big }: { n: NewsItem; big?: boolean }) => <li><button type="button" className={cx('pre-nota', big && 'es-media')} onClick={() => navigate('prensa', n.id, { replace: true })}><small>{n.outlet}, {fechaCorta(n.date)}</small><b>{n.headline}</b>{big && <p>{n.body}</p>}</button></li>;
  return (
    <section className="pre-kiosco">
      <nav aria-label="Ediciones"><IconButton icon="chevIzq" label="Edición anterior" disabled={k >= eds.length - 1} onClick={() => go(k + 1)} /><h2>{/^\d+$/.test(e.key) ? `Semana de ${e.title}` : e.title}</h2><IconButton icon="chevDer" label="Edición siguiente" disabled={k <= 0} onClick={() => go(k - 1)} /><span>{e.news.length === 1 ? 'Una noticia' : `${e.news.length} noticias`}</span></nav>
      <article className={cx('pre-tapa', `es-${CAB[lead.outlet] ?? 'agencia'}`)} data-papel="">
        <header><strong>{lead.outlet}</strong><span>{fechaLarga(lead.date)}</span></header>
        <div className={cx('pre-cuerpo', !side.length && 'es-solo')}>
          <div className="pre-principal"><h3>{lead.headline}</h3>{t && <figure><CarImage team={t} livery={t.livery} custom={t.custom} alt="" /></figure>}<p>{lead.body}</p>{who.length > 0 && <p className="pre-quien">Más sobre {who.map((x, i) => <span key={i}>{i > 0 && ', '}{x}</span>)}</p>}
            {(lead.reactions?.length ?? 0) > 0 && <ul className="pre-reac">{lead.reactions!.slice(0, 3).map((r, i) => <li key={i}><b>{r.user}</b> {r.text}</li>)}</ul>}</div>
          {side.length > 0 && <ul className="pre-lado">{side.map((n) => <Nota key={n.id} n={n} big />)}</ul>}
        </div>
        {low.length > 0 && <ul className="pre-bajo">{low.map((n) => <Nota key={n.id} n={n} />)}</ul>}
        {brief.length > 0 && <ul className="pre-breves">{brief.map((n) => <Nota key={n.id} n={n} />)}</ul>}
      </article>
    </section>
  );
}
