/** M2: el tablero de asientos del año que viene. Quién está firmado, qué butaca está abierta y qué se dice de cada una. */
import { useMemo, useState } from 'react';
import type { Driver, GameApi, GameState } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { cx, EmptyState, HelmetAvatar, LinkRow, Modal, Segmented, TeamMark, Tip, useCompact } from '@ui/kit';
import { bidFor, contractFor, credito, ganas, nombre, retiring, rumorCredit, rumorText, seatOf, texto } from '../pilotos/gente';
import { FichaPiloto, Ganas, mitad, visto } from './Ficha';

type Row = ReturnType<GameApi['seatBoard']>[number];
export const tablero = (s: GameState, y = s.year + 1): Row[] => query('seatBoard', (a) => a.seatBoard(s, y), [] as Row[]);

function Asiento({ s, r, on, pick }: { s: GameState; r: Row; on: string | null; pick: (id: string) => void }) {
  const d = r.driver ? s.drivers[r.driver] : null;
  if (r.status === 'confirmed' && d) {
    const nuevo = seatOf(s, d.id)?.team.id !== r.team;
    return <button type="button" className={cx('mer-asiento', on === d.id && 'es-elegido')} onClick={() => pick(d.id)}><HelmetAvatar colors={d.helmet} seed={d.id} size={24} /><span className="u-crece"><b>{nombre(d)}</b><small>{nuevo ? <em>Llega. </em> : ''}Firmado hasta {r.until}</small></span></button>;
  }
  return (
    <div className="mer-asiento es-abierto">
      <p>{r.status === 'option' ? 'El equipo tiene la opción' : r.rumors.length ? 'Abierta' : 'Abierta, y nadie suena'}</p>
      {r.rumors.map((q) => { const x = s.drivers[q.driver]; return x && (
        <button key={q.driver} type="button" className={cx('mer-rumor', on === x.id && 'es-elegido')} onClick={() => pick(x.id)} style={{ '--v': `${q.credibility}%` } as React.CSSProperties}>
          <span className="u-corta">{x.last}</span><i aria-hidden /><Tip text={`${texto(q.sourceKey)}. Le creemos un ${q.credibility} %.`}><small>{q.sourceKey === 'src.incumbent' ? 'está hoy' : credito(q.credibility)}</small></Tip>
        </button>); })}
    </div>
  );
}
export default function Butacas({ s }: { s: GameState }) {
  const y = s.year + 1, rows = tablero(s), [sel, setSel] = useState<string | null>(null), [solo, setSolo] = useState<'todas' | 'abiertas'>('todas'), compact = useCompact();
  const orden = useMemo(() => { const p = new Map(s.season.teams.map((t) => [t.id, t.pos])); return [...s.teamOrder].sort((a, b) => Number(b === s.playerTeam) - Number(a === s.playerTeam) || (p.get(a) ?? 99) - (p.get(b) ?? 99)); }, [s, s.date]);
  const libresL = useMemo(() => query('marketDrivers', (a) => a.marketDrivers(s, { free: true }), []).filter((m) => m.driver.contract?.team !== s.playerTeam && m.driver.series !== 'F3' && !retiring(s, m.driver.id) && !contractFor(m.driver, y)).slice(0, 9), [s, s.date, s.market.negotiations.length, y]);
  if (!rows.length) return <EmptyState icon="mercado" title="El tablero todavía no está disponible">Aparece cuando el mercado abre.</EmptyState>;
  const d = sel ? s.drivers[sel] : null, equipos = orden.map((id) => ({ t: s.teams[id]!, r: rows.filter((x) => x.team === id).sort((a, b) => a.seat - b.seat) })).filter((e) => solo === 'todas' || e.t.isPlayer || e.r.some((x) => x.status !== 'confirmed'));
  const rum = [...s.market.rumors].filter((q) => q.about.some((x) => s.drivers[x] || s.staff[x])).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5), log = [...s.market.transferLog].filter((l) => s.drivers[l.who] && ['sign', 'renew', 'release', 'retire', 'loan', 'swap', 'comeback'].includes(l.kind)).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
  const ficha = d && <FichaPiloto key={d.id} s={s} d={d} onClose={() => setSel(null)} />;
  return (
    <div className="mer-tablero">
      <section>
        <header className="mer-barra"><h2>La parrilla de {y}</h2><Segmented size="s" label="Qué butacas ver" value={solo} onChange={setSolo} options={[{ value: 'todas', label: 'Todas' }, { value: 'abiertas', label: 'Sólo las abiertas' }]} /></header>
        <ol className="mer-parrilla">{equipos.map(({ t, r }) => (
          <li key={t.id} className={cx(t.isPlayer && 'es-mio')}>
            <span className="mer-equipo"><TeamMark team={t} size={30} /><b>{t.name}</b></span>
            {r.map((x) => <Asiento key={x.seat} s={s} r={x} on={sel} pick={setSel} />)}
          </li>))}</ol>
        <p className="mer-leyenda">La barra dice cuánto le creemos a cada versión y baja sola si nadie la repite. «Está hoy» es quien ocupa la butaca: ahí la barra es la chance de que renueve.</p>
      </section>
      {ficha && !compact ? <aside className="mer-lado">{ficha}</aside> : (
        <aside className="mer-lado">
          <section><h2>Quedan sueltos</h2>{libresL.length ? libresL.map(({ driver: x, interest, askSalaryM }) => { const b = bidFor(s, x.id), v = visto(s, x.id).overall; return <LinkRow key={x.id} art={<HelmetAvatar colors={x.helmet} seed={x.id} size={26} />} title={nombre(x)} sub={b ? `${s.teams[b.team]?.name} ya le ofreció` : `Nivel ${num(mitad(v))}, pediría ${dinero(askSalaryM)}`} right={<Tip text={ganas(interest)}><span><Ganas v={interest} short /></span></Tip>} onClick={() => setSel(x.id)} />; }) : <p className="u-2">Nadie con nivel de F1 termina contrato este año.</p>}
            <button type="button" className="enlace" onClick={() => navigate('mercado', 'pilotos')}>Buscar entre todos los pilotos</button></section>
          <section><h2>Lo último</h2>
            {log.length > 0 && <ul className="mer-ultimo">{log.map((l, i) => { const x = s.drivers[l.who]!, to = l.to ? s.teams[l.to]?.name : '', de = l.from ? s.teams[l.from]?.name : ''; return <li key={i}><time dateTime={l.date}>{fechaCorta(l.date)}</time><span><button type="button" className="entidad" onClick={() => setSel(x.id)}>{nombre(x)}</button> {l.kind === 'renew' ? `renovó con ${to}` : l.kind === 'release' ? `quedó afuera de ${de}` : l.kind === 'retire' ? 'anunció su retiro' : l.kind === 'swap' ? `cambió de auto en ${to || de}` : l.kind === 'loan' ? `va a préstamo a ${to}` : l.kind === 'comeback' ? 'vuelve a correr' : `firmó con ${to}`}{l.salaryM && l.salaryM >= 1 ? ` por ${dinero(l.salaryM)}` : ''}</span></li>; })}</ul>}
            {rum.length > 0 && <><h3>Y lo que se comenta</h3><ul className="mer-ultimo">{rum.map((q) => <li key={q.id}><time dateTime={q.date}>{fechaCorta(q.date)}</time><span>{rumorText(q)} <small>({credito(rumorCredit(s, q))})</small></span></li>)}</ul></>}
            {!log.length && !rum.length && <p className="u-2">El mercado está quieto. Suele moverse de mayo a octubre.</p>}
          </section>
        </aside>)}
      {compact && <Modal open={!!d} onClose={() => setSel(null)} label={d ? nombre(d as Driver) : ''}>{d && <FichaPiloto key={d.id} s={s} d={d} />}</Modal>}
    </div>
  );
}
