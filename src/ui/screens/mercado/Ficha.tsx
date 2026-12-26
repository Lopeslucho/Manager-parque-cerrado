/** Ficha de alguien que no es tuyo: cuánto vale, si vendría, cuánto cuesta y qué podés hacer ya. La usan mercado, pilotos y personal. */
import { useState, type ReactNode } from 'react';
import type { Contract, Driver, GameState, Staff, StaffRole } from '@core/types';
import { fechaCorta, fechaLarga } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, EntityLink, Flag, HelmetAvatar, Notice, PersonAvatar, Que, RangeBar, Segmented, Select, Tip } from '@ui/kit';
import { anios, ATR, ATR_GRUPOS, ATR_STAFF, bidFor, contractFor, cooling, donde, duelo, edad, enDias, ganas, isRace, juniorTeam, lista, lower, negFor, nombre, PESA, plural, RASGO, retiring, ROL, seatOf, staffRange, texto } from '../pilotos/gente';
import './mercado.css';

export const mitad = (r: [number, number]): number => (r[0] + r[1]) / 2;
export const franja = (r: [number, number]): string => (r[1] - r[0] < 1.5 ? num(mitad(r)) : `${num(r[0])}-${num(r[1])}`);
export const visto = (s: GameState, id: string): { attrs: Record<string, [number, number]>; overall: [number, number]; potential: [number, number] } => query('visibleAttrs', (a) => a.visibleAttrs(s, id), { attrs: {}, overall: [0, 0], potential: [0, 0] });
/** Cinco escalones de interés: se lee sin número */
export function Ganas({ v, why, short }: { v: number; why?: string; short?: boolean }) {
  const n = v >= 72 ? 5 : v >= 57 ? 4 : v >= 42 ? 3 : v >= 26 ? 2 : 1;
  return <span className="mer-ganas"><i aria-hidden>{[1, 2, 3, 4, 5].map((k) => <b key={k} className={cx(k <= n && 'es-on')} />)}</i>{!short && <span>{ganas(v)}{why && <small>{why}</small>}</span>}</span>;
}
/** el titular tuyo contra el que tiene sentido comparar: el que queda libre primero o, si no, el de menor nivel */
/** Diferencia de nivel contra quien tenés: a la derecha es mejor, a la izquierda peor. El largo es lo que no se sabe. */
export function Contra({ r, mv }: { r: readonly [number, number]; mv: number }) {
  const T = 24, X = (v: number): number => 50 + (Math.max(-T, Math.min(T, v)) / T) * 50, a = Math.round(r[0] - mv), b = Math.round(r[1] - mv), t = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
  return <span className="mer-contra" aria-label={`Entre ${t(a)} y ${t(b)}`}><span aria-hidden><i className={a >= 0 && b > 0 ? 'es-mejor' : b <= 0 ? 'es-peor' : undefined} style={{ left: `${X(a)}%`, width: `${Math.max(3, X(b) - X(a))}%` }} /></span><b className="u-dato">{a === b ? t(a) : `${t(a)} a ${t(b)}`}</b></span>;
}
export function contraQuien(s: GameState): Driver | null {
  const l = s.teams[s.playerTeam]!.drivers.map((x) => (x ? s.drivers[x] : undefined)).filter((d): d is Driver => !!d); if (!l.length) return null;
  return [...l].sort((a, b) => Number(isRace(contractFor(a, s.year + 1))) - Number(isRace(contractFor(b, s.year + 1))) || mitad(visto(s, a.id).overall) - mitad(visto(s, b.id).overall))[0]!;
}
export const libres = (s: GameState, year: number): number => 2 - Object.values(s.drivers).filter((d) => { const c = contractFor(d, year); return c?.team === s.playerTeam && isRace(c) && d.series !== 'RETIRED'; }).length;

type Rol = Contract['role'];
const PARA: { value: Rol; label: string; sub: string }[] = [
  { value: 'equal', label: 'Titular, en igualdad', sub: 'Los dos pilotos con el mismo trato' }, { value: 'first', label: 'Primer piloto', sub: 'Prioridad en la estrategia y en las piezas; el otro lo va a sentir' }, { value: 'second', label: 'Segundo piloto', sub: 'Más barato y más difícil de vender' },
  { value: 'reserve', label: 'Reserva', sub: 'Reemplaza en caso de lesión y prueba en el simulador' }, { value: 'loan', label: 'A préstamo', sub: 'Un año, y vuelve a su equipo' }, { value: 'academy', label: 'Academia', sub: 'Contrato de formación, sin butaca de F1' },
];
/** Abrir la mesa: para qué puesto y desde qué año. */
export function AbrirMesa({ s, d }: { s: GameState; d: Driver }) {
  const libre = !seatOf(s, d.id), joven = edad(s, d) <= 22 && !d.career.starts, mine = d.contract?.team === s.playerTeam;
  const opts = PARA.filter((o) => (o.value === 'academy' ? joven : o.value === 'loan' ? !!d.contract && !mine && libre : o.value === 'reserve' ? libre : true));
  const [rol, setRol] = useState<Rol>(joven && d.series !== 'F1' ? 'academy' : mine && d.contract && isRace(d.contract) && d.contract.role !== 'loan' ? d.contract.role : 'equal'), [y, setY] = useState(s.year + 1);
  const hold = cooling(s, d.id), ido = d.nextContract, quit = retiring(s, d.id);
  if (quit) return <Notice>{d.last} anunció que se retira a fin de año.</Notice>;
  if (ido) return <Notice>Ya firmó con {s.teams[ido.team]?.name ?? ido.team} para {ido.from}{ido.until > ido.from ? `, hasta ${ido.until}` : ''}.</Notice>;
  if (hold) return <Notice tone="warn">La última charla terminó mal. Su representante no atiende hasta el {fechaCorta(hold)}.</Notice>;
  return (
    <div className="mer-abrir">
      <Select label="Para qué lo querés" value={rol} options={opts} onChange={setRol} block />
      {libre && !mine && <Segmented label="Desde cuándo" value={y} onChange={setY} options={[{ value: s.year, label: `Ya, en ${s.year}` }, { value: s.year + 1, label: `Desde ${s.year + 1}` }]} block />}
      <Button kind="primary" icon="acuerdo" block onClick={() => { const r = run((a, g) => a.openNegotiation(g, 'driver', d.id, libre && !mine ? y : g.year + 1, rol)); if (r.ok) navigate('mercado', d.id); }}>{mine ? 'Sentarse a renovar' : 'Llamar a su representante'}</Button>
    </div>
  );
}
export function Cabeza({ art, name, nat, sub, right }: { art: ReactNode; name: string; nat: string; sub: ReactNode; right?: ReactNode }) {
  return <header className="mer-cabeza">{art}<div className="u-crece"><h2>{name} <Flag c={nat} w={20} /></h2><p>{sub}</p></div>{right}</header>;
}
export function Rasgos({ l }: { l: string[] }) { const t = l.filter((x) => RASGO[x]); return t.length ? <ul className="mer-rasgos">{t.map((x) => <li key={x}><b>{RASGO[x]![0]}.</b> {RASGO[x]![1]}</li>)}</ul> : null; }
/** Los trece rasgos agrupados por para qué sirven, con la marca del tuyo. */
export function Trazos({ s, d, ref_, nameRef }: { s: GameState; d: Driver; ref_?: Driver | null; nameRef?: string }) {
  const a = visto(s, d.id).attrs, b = ref_ ? visto(s, ref_.id).attrs : null; if (!Object.keys(a).length) return null;
  return <div className="mer-trazos">{ATR_GRUPOS.map(([g, ks]) => <div key={g}><h4>{g}</h4>{ks.map((k) => a[k] && <RangeBar key={k} label={<Que de="attr" k={k}>{ATR[k]}</Que>} range={a[k]!} compare={b?.[k] ? mitad(b[k]!) : undefined} />)}</div>)}{ref_ && <p className="mer-leyenda"><i aria-hidden /> La marca es {nameRef ?? ref_.last}.</p>}</div>;
}
const ordinal = (n: number, f?: string): string => `${n}.${f === 'f' ? 'ª' : 'º'}`;

export function FichaPiloto({ s, d, onClose }: { s: GameState; d: Driver; onClose?: () => void }) {
  const v = visto(s, d.id), m = query('marketDrivers', (a) => a.marketDrivers(s).find((x) => x.driver.id === d.id) ?? null, null), mio = contraQuien(s), mv = mio ? visto(s, mio.id).overall : null, [all, setAll] = useState(false);
  const c = d.contract, seat = seatOf(s, d.id), mate = seat ? seat.team.drivers[seat.car === 0 ? 1 : 0] : null, du = seat ? duelo(s, d.id, mate) : null, pos = s.season.drivers.find((x) => x.id === d.id), bid = bidFor(s, d.id), neg = negFor(s, d.id);
  const js = d.series === 'F2' ? s.juniors.f2 : d.series === 'F3' ? s.juniors.f3 : null, jp = js?.standings.findIndex((x) => x.id === d.id) ?? -1, jr = jp >= 0 ? js!.standings[jp]! : null;
  const reps = s.market.reports.filter((r) => r.driverId === d.id).sort((a, b) => (a.date < b.date ? 1 : -1)), sl = query('superPoints', (a) => a.superPoints(d, s.year + 1), null as number | null), ok = query('superLicenceOk', (a) => a.superLicenceOk(d, s.year + 1), null as { ok: boolean; reason?: string } | null);
  const cmp = mio && mv && mio.id !== d.id ? (v.overall[0] > mv[1] ? `Está por encima de ${mio.last} (${franja(mv)}).` : v.overall[1] < mv[0] ? `Hoy está por debajo de ${mio.last} (${franja(mv)}).` : `En el mismo rango que ${mio.last} (${franja(mv)}).`) : '';
  const scouts = s.teams[s.playerTeam]!.staff.map((x) => s.staff[x]).filter((p): p is Staff => p?.role === 'scout'), sobre = s.market.scouting.find((a) => a.target.type === 'driver' && a.target.id === d.id);
  const libre = scouts.find((p) => !s.market.scouting.some((a) => a.scoutId === p.id)) ?? scouts.find((p) => s.market.scouting.find((a) => a.scoutId === p.id)?.target.type !== 'driver') ?? scouts[0];
  const kid = d.series !== 'F1' && !d.career.starts && edad(s, d) <= 22, cost = kid && !d.academy && !d.contract ? query('academyCost', (a) => a.academyCost(s, d), null as number | null) : null;
  return (
    <article className="mer-ficha">
      <Cabeza art={<HelmetAvatar colors={d.helmet} seed={d.id} number={d.number} size={60} />} name={nombre(d)} nat={d.nat} sub={<>{edad(s, d)} años, {donde(s, d)}{d.academy && d.academy !== s.playerTeam ? <> · academia de {s.teams[d.academy]?.name}</> : null}</>} right={onClose && <Button size="s" icon="cerrar" onClick={onClose}>Cerrar</Button>} />
      <section>
        <p className="mer-nivel"><strong className="u-exp">{franja(v.overall)}</strong><span>de nivel hoy.{' '}{edad(s, d) < 26 && v.potential[1] > v.overall[1] + 1 ? `Puede llegar a ${franja(v.potential)}. ` : ''}{cmp}</span></p>
        <Rasgos l={d.scouted > 0.3 || d.career.starts > 20 ? d.traits : []} />
        {all && <Trazos s={s} d={d} ref_={mio?.id === d.id ? null : mio} />}
        <button type="button" className="enlace" onClick={() => setAll(!all)}>{all ? 'Ocultar el detalle' : `Comparar los trece rasgos${mio && mio.id !== d.id ? ` con ${mio.last}` : ''}`}</button>
      </section>
      {(du && du.n > 0 || jr) && <section><h3>Su temporada</h3>
        {du && mate ? <p>{pos ? `${ordinal(pos.pos)} con ${plural(pos.points, 'punto', 'puntos')}. ` : ''}Contra <EntityLink kind="driver" id={mate} />: {du.q[0]}-{du.q[1]} en clasificación y {du.r[0]}-{du.r[1]} en carrera{du.gap !== null ? `, ${du.gap < 0 ? 'más rápido' : 'más lento'} por ${num(Math.abs(du.gap), 2)} s` : ''}.</p>
          : jr ? <p>{ordinal(jp + 1)} en {d.series} con {plural(jr.points, 'punto', 'puntos')}, {plural(jr.wins, 'victoria', 'victorias')} y {plural(jr.podiums, 'podio', 'podios')} en {juniorTeam(d.seriesTeam)}.</p> : null}
        {ok && !d.career.starts && <p className={cx(!ok.ok && 'u-ojo')}>{ok.ok ? `Superlicencia en regla para ${s.year + 1}${sl !== null ? ` (${sl} puntos)` : ''}.` : `Sin superlicencia para ${s.year + 1}: ${sl !== null ? `suma ${sl} de 40 puntos. ` : ''}${ok.reason ?? ''}`}</p>}
      </section>}
      <section><h3>¿Vendría?</h3>
        {m ? <Ganas v={m.interest} why={texto(m.reason)} /> : null}
        <dl className="mer-cond">
          {m && <div><dt>Pediría</dt><dd>{dinero(m.askSalaryM)} al año</dd></div>}
          <div><dt>Contrato</dt><dd>{c ? <>{s.teams[c.team]?.name ?? c.team} hasta {c.until}{c.optionYear ? ', con opción del equipo' : ''}</> : 'Libre'}</dd></div>
          {!!c?.releaseClauseM && c.team !== s.playerTeam && <div><dt>Cláusula de compra</dt><dd>{dinero(c.releaseClauseM)}</dd></div>}
        </dl>
        {bid && <Notice tone="warn"><EntityLink kind="team" id={bid.team} /> ya le ofreció {anios(bid.years)}. Contesta {enDias(s.date, bid.ends)}.</Notice>}
      </section>
      {reps.length > 0 && <section><h3>Lo que escribió el ojeador</h3>{reps.slice(0, 2).map((r) => <Informe key={r.id} notes={r.notesKeys} date={r.date} precision={r.precision} projected={r.projected} />)}</section>}
      <footer className="mer-acciones">
        {neg ? <Button kind="primary" block icon="acuerdo" onClick={() => navigate('mercado', d.id)}>Volver a la mesa</Button> : <AbrirMesa key={d.id} s={s} d={d} />}
        {cost !== null && <Tip text="Entra al programa de tu academia: vos pagás la butaca y decidís su carrera."><Button block icon="academia" onClick={() => run((a, g) => a.signAcademy(g, d.id), { ok: `${d.last} entra a tu academia` })}>Sumar a la academia por {dinero(cost)} al año</Button></Tip>}
        {d.contract?.team !== s.playerTeam && (sobre ? <p className="u-3">{s.staff[sobre.scoutId]?.name} sigue sus carreras hasta el {fechaCorta(sobre.until)}.</p> : libre ? <Button block icon="ojeador" onClick={() => run((a, g) => a.assignScout(g, libre.id, { type: 'driver', id: d.id }), { ok: `${libre.name} va a seguir sus carreras` })}>Mandar a {libre.name} a seguir sus carreras cinco semanas</Button> : <p className="u-3">No tenés ojeadores para seguir sus carreras.</p>)}
      </footer>
    </article>
  );
}
export function Informe({ notes, date, precision, projected, who }: { notes: string[]; date: string; precision: number; projected: [number, number]; who?: ReactNode }) {
  return <div className="mer-informe"><p>{who}{lista(notes.map((k, i) => (i ? lower(texto(k)) : texto(k))))}. Le ve un techo de <b className="u-num">{franja(projected)}</b>.</p><small>{fechaLarga(date)}. {precision >= 0.75 ? 'Lo vio mucho: es confiable' : precision >= 0.5 ? 'Lo vio lo suficiente para opinar' : 'Lo vio poco: tomalo con pinzas'}.</small></div>;
}

const RECESO = 'Con preaviso obligatorio de 6 a 12 meses antes de sumarse';
export const nivelStaff = (p: Staff, role: StaffRole = p.role): [number, number] => { const w = [0.5, 0.3, 0.2], r = PESA[role].map((k) => staffRange(p, k)); return [r.reduce((a, x, i) => a + x[0] * w[i]!, 0), r.reduce((a, x, i) => a + x[1] * w[i]!, 0)]; };
export function FichaStaff({ s, p, onClose }: { s: GameState; p: Staff; onClose?: () => void }) {
  const mine = p.team === s.playerTeam, hoy = s.teams[s.playerTeam]!.staff.map((x) => s.staff[x]).filter((x): x is Staff => !!x && x.role === p.role && x.id !== p.id).sort((a, b) => mitad(nivelStaff(a)) - mitad(nivelStaff(b)))[0];
  const m = query('marketStaff', (a) => a.marketStaff(s, p.role).find((x) => x.staff.id === p.id) ?? null, null), buy = p.team && !mine ? query('staffBuyout', (a) => a.staffBuyout(s, p), null as number | null) : null, neg = negFor(s, p.id), hold = cooling(s, p.id);
  return (
    <article className="mer-ficha">
      <Cabeza art={<PersonAvatar name={p.name} colors={p.team ? s.teams[p.team]?.colors : undefined} size={60} />} name={p.name} nat={p.nat} sub={<>{edad(s, p)} años, {lower(ROL[p.role])}{p.team ? <> en <EntityLink kind="team" id={p.team} /></> : ', sin equipo'}</>} right={onClose && <Button size="s" icon="cerrar" onClick={onClose}>Cerrar</Button>} />
      <section><h3>Qué cambiaría</h3>
        <p>{hoy ? <>Ese puesto hoy lo tiene <EntityLink kind="staff" id={hoy.id} />. La marca es {hoy.name.split(' ')[0]}.</> : `Hoy ese puesto lo cubre un interino.`}</p>
        <div className="mer-trazos mer-trazos-1"><div>{PESA[p.role].map((k) => <RangeBar key={k} label={<Que de="attr" k={k}>{ATR_STAFF[k]}</Que>} range={staffRange(p, k)} compare={hoy ? mitad(staffRange(hoy, k)) : undefined} />)}</div></div>
      </section>
      <section><h3>¿Vendría?</h3>{m && <Ganas v={m.interest} why={p.team ? RECESO : 'Está libre: arranca apenas firma'} />}
        <dl className="mer-cond">{m && <div><dt>Pediría</dt><dd>{dinero(m.askSalaryM)} al año</dd></div>}<div><dt>Contrato</dt><dd>{p.contract && p.team ? `Hasta ${p.contract.until}` : 'Libre'}</dd></div>{!!buy && <div><dt>Compra a su equipo</dt><dd>{dinero(buy)}</dd></div>}{p.gardeningUntil && p.gardeningUntil > s.date && <div><dt>Preaviso obligatorio</dt><dd>Hasta el {fechaCorta(p.gardeningUntil)}</dd></div>}</dl>
      </section>
      <footer className="mer-acciones">
        {p.next ? <Notice>Ya firmó con {s.teams[p.next.team]?.name}. Empieza el {fechaLarga(p.next.from)}.</Notice> : hold ? <Notice tone="warn">No atiende hasta el {fechaCorta(hold)}.</Notice> : neg ? <Button kind="primary" block icon="acuerdo" onClick={() => navigate('mercado', p.id)}>Volver a la mesa</Button>
          : <Button kind="primary" block icon="acuerdo" onClick={() => { const r = run((a, g) => a.openNegotiation(g, 'staff', p.id, g.year + 1, p.role)); if (r.ok) navigate('mercado', p.id); }}>{mine ? 'Sentarse a renovar' : 'Hacer el primer llamado'}</Button>}
      </footer>
    </article>
  );
}
export const venceEn = (s: GameState, d: Driver): string => (!d.contract ? 'Libre' : d.contract.until <= s.year ? 'Vence este año' : `Hasta ${d.contract.until}`);

