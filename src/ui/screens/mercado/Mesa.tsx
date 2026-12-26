/** La mesa: lo que piden contra lo que ofrecés, cláusula por cláusula, cómo caería antes de mandarla y los plazos. */
import { useState, type ReactNode } from 'react';
import type { Driver, GameState, Negotiation, Staff } from '@core/types';
import { fechaCorta } from '@core/util/dates';
import { dinero } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { ask as pregunta, Button, cx, DocPaper, EmptyState, EntityLink, HelmetAvatar, LinkRow, Meter, Notice, PersonAvatar, Seal, Select, Slider, Stepper, Switch, Tip } from '@ui/kit';
import { cayo } from './caida';
import { anios, bidFor, contractFor, cooling, enDias, flagStr, isRace, lista, lower, nombre, openNegs, plural, ROL, ROL_PILOTO, texto, upper } from '../pilotos/gente';

type Terms = Record<string, number | string | boolean>;
const N = (t: Terms | undefined, k: string): number => (typeof t?.[k] === 'number' ? (t[k] as number) : 0);
const paso = (v: number): number => (v >= 20 ? 0.5 : v >= 4 ? 0.1 : v >= 0.8 ? 0.05 : 0.01);
/** nombre de cada cláusula dentro de una frase: «lo que más pesa es …» */
const NOM: Record<string, string> = { salaryM: 'el sueldo', years: 'la duración', role: 'el lugar en el equipo', signOnM: 'la prima', bonusWinM: 'el premio por victoria', bonusPodiumM: 'el premio por podio', bonusPointM: 'el premio por punto', bonusTitleM: 'el premio por título', exitBelowPos: 'la cláusula de salida', releaseClauseM: 'la cláusula de compra', promiseSeatYear: 'la butaca prometida', promiseFp1: 'la primera práctica', buyoutM: 'la compra a su equipo' };
const quien = (s: GameState, n: Negotiation): { d?: Driver; p?: Staff; name: string; corto: string } => { const d = n.kind === 'driver' ? s.drivers[n.target] : undefined, p = n.kind === 'staff' ? s.staff[n.target] : undefined; return { d, p, name: d ? nombre(d) : (p?.name ?? ''), corto: d?.last ?? p?.name ?? '' }; };
export const estado = (s: GameState, n: Negotiation): string => { if (n.status === 'agreed') { const f = flagStr(s, `people:agr:${n.id}`); return `Hay trato. Falta tu firma${f ? `, ${enDias(s.date, f)} se cae` : ''}`; } if (n.status === 'open') return n.replyOn ? `Contestan ${enDias(s.date, n.replyOn)}` : n.round ? 'Te contestaron: te toca a vos' : 'Esperan tu primera oferta'; return texto(n.log[n.log.length - 1]?.textKey ?? 'neg.expired', n.log[n.log.length - 1]?.vars); };

function Fila({ n, pide, children, tono, nota }: { n: ReactNode; pide: ReactNode; children: ReactNode; tono?: 'menos' | 'mas' | 'igual'; nota?: ReactNode }) {
  return <div className={cx('mer-fila', tono && `es-${tono}`)}><span className="mer-fila-n">{n}{nota && <small>{nota}</small>}</span><span className="mer-fila-p">{pide}</span><div className="mer-fila-o">{children}</div></div>;
}
function Etapas({ s, n }: { s: GameState; n: Negotiation }) {
  const at = n.status === 'agreed' ? 2 : n.round > 0 ? 1 : 0, f = flagStr(s, `people:agr:${n.id}`), l: [string, string][] = [['Contacto', fechaCorta(n.startedOn)], ['Ofertas', n.round ? plural(n.round, 'ronda', 'rondas') : 'ninguna todavía'], ['Acuerdo', n.status === 'agreed' ? 'de palabra' : 'falta'], ['Firma', n.status === 'agreed' && f ? `hasta el ${fechaCorta(f)}` : '']];
  return <ol className="mer-etapas">{l.map(([t, x], i) => <li key={t} className={cx(i < at && 'es-hecha', i === at && 'es-actual')} aria-current={i === at ? 'step' : undefined}><b>{t}</b><span>{x}</span></li>)}</ol>;
}
const PAC = (v: number): [string, 'ok' | 'neutral' | 'warn' | 'bad'] => (v >= 60 ? ['Sin apuro', 'ok'] : v >= 35 ? ['Quiere resolverlo', 'neutral'] : v >= 16 ? ['Se está cansando', 'warn'] : ['Una más y se va', 'bad']);
const CLI = (v: number): [string, 'ok' | 'neutral' | 'warn' | 'bad'] => (v >= 68 ? ['Muy bueno', 'ok'] : v >= 48 ? ['Cordial', 'neutral'] : v >= 28 ? ['Frío', 'warn'] : ['Tenso', 'bad']);

function Lado({ s, n, terms }: { s: GameState; n: Negotiation; terms: Terms }) {
  const { d, p, corto } = quien(s, n), [cl, ct] = CLI(n.mood), [pa, pt] = PAC(n.patience), bid = d ? bidFor(s, d.id) : null, w = d?.wants;
  const r = n.status === 'open' && !n.replyOn ? query('offerReading', (a) => a.offerReading(s, n.id, terms), null) : null;
  const pesos = w ? ([['ganar', w.winning], ['la plata', w.money], ['el proyecto', w.project], ['sentirse parte del equipo', w.loyalty]] as [string, number][]).sort((a, b) => b[1] - a[1]) : [];
  const ag = query('agendaOptions', (a) => a.agendaOptions(s).find((o) => o.activity === 'recruit') ?? null, null), planned = s.agenda.planned.some((x) => x.activity === 'recruit' && x.target === n.target && !x.done), noPide = n.ask.role !== 'first' && w?.roleFirst;
  const BAND = { insult: ['Cae mal', 'La van a tomar como una falta de respeto.'], far: ['Está lejos', 'Contestan con otra cifra y pierden paciencia.'], close: ['Está cerca', 'Con un empujón más, firma.'], likely: ['Debería alcanzar', 'Es muy probable que digan que sí.'] } as const;
  return (
    <div className="mer-otro">
      {r && <section className={cx('mer-lectura', `es-${r.band}`)} aria-live="polite"><h3>Si la mandás así</h3><strong>{BAND[r.band][0]}</strong><p>{BAND[r.band][1]}{r.missing.length && r.band !== 'likely' ? ` Lo que más pesa en contra: ${lista(r.missing.slice(0, 3).map((m) => NOM[m.key] ?? m.key))}.` : ''}</p><small>Lo leés con {r.sure >= 0.8 ? 'mucha' : r.sure >= 0.6 ? 'bastante' : 'poca'} seguridad{r.sure < 0.6 ? ': depende de tu oficio para negociar y de las rondas que llevan' : ''}.</small></section>}
      <section><h3>Del otro lado</h3>
        {pesos.length > 0 && <p>A {corto} le importa sobre todo {pesos[0]![0]}; después, {pesos[1]![0]}.{noPide ? ' Quiere ser primer piloto.' : ''}</p>}
        <Meter label="Clima" value={n.mood} right={cl} tone={ct} size="s" /><Meter label="Paciencia" value={n.patience} right={pa} tone={pt} size="s" />
        {bid ? <Notice tone="warn"><EntityLink kind="team" id={bid.team} /> tiene una oferta firme de {anios(bid.years)}{bid.salaryM ? ` por unos ${dinero(Math.round(bid.salaryM))}` : ''}. Elige {enDias(s.date, bid.ends)}.</Notice> : n.rivals.length > 0 && <p>{d ? 'Su representante dice' : 'Dice'} que también {n.rivals.length === 1 ? 'llamó' : 'llamaron'} {lista(n.rivals.map((t) => s.teams[t]?.name ?? t))}. Puede ser verdad.</p>}
        {ag && n.status === 'open' && <Tip text={ag.available || planned ? ag.hint : (ag.reason ?? '')}><Button size="s" icon="agenda" disabled={planned || !ag.available} why={planned ? 'Ya está en tu agenda' : ag.reason} onClick={() => run((a, g) => a.planAgenda(g, 'recruit', n.target), { ok: 'Queda en tu agenda de esta semana' })}>{planned ? 'La visita ya está en tu agenda' : `Ir a hablar en persona (${plural(ag.cost, 'hueco', 'huecos')} de agenda)`}</Button></Tip>}
      </section>
      <section><h3>Lo que se dijo</h3><ol className="mer-charla">{[...n.log].reverse().map((l, i) => <li key={i} className={l.who === 'us' ? 'es-nuestro' : undefined}><time dateTime={l.date}>{fechaCorta(l.date)}</time><p><b>{l.who === 'us' ? 'Vos' : d ? `Rep. de ${d.last}` : (p?.name.split(' ')[0] ?? '')}</b> {texto(l.textKey, l.vars)}</p></li>)}</ol></section>
    </div>
  );
}

function Hoja({ s, n, t, set }: { s: GameState; n: Negotiation; t: Terms; set: (p: Terms) => void }) {
  const a = n.ask, { d, p, name, corto } = quien(s, n), y0 = d ? N(a, 'forYear') || s.year + 1 : s.year, years = N(t, 'years') || 1, fijo = !!n.replyOn || n.status === 'agreed', askS = N(a, 'salaryM'), hoyS = d?.contract?.salaryM ?? p?.contract?.salaryM ?? 0, st = paso(askS);
  const mx = Math.max(askS * 1.5, hoyS * 1.2, st * 10), mn = Math.min(askS * 0.4, hoyS > 0 && hoyS < askS ? Math.max(hoyS * 0.8, askS * 0.25) : askS * 0.4), snap = (v: number): number => Math.round(v / st) * st;
  const cmp = (k: string): 'menos' | 'mas' | 'igual' => { const x = N(t, k) - N(a, k); return Math.abs(x) < 1e-6 ? 'igual' : x < 0 ? 'menos' : 'mas'; }, race = isRace({ role: t.role } as never), eq = s.teams[s.playerTeam]!;
  const plata = (k: string, label: string, nota?: string): ReactNode => { const base = N(a, k) || N(t, k) || (k === 'signOnM' ? askS * 0.1 : askS * 0.02), q = Math.max(0.005, paso(base) / (k === 'bonusPointM' ? 4 : 1)); return <Fila key={k} n={label} nota={nota} pide={N(a, k) ? dinero(N(a, k)) : 'Nada'} tono={cmp(k)}>{fijo ? <b className="u-num">{N(t, k) ? dinero(N(t, k)) : 'Nada'}</b> : <Stepper label={label} value={N(t, k)} min={0} max={Math.max(base * 3, 1)} step={q} format={(v) => (v ? dinero(v) : 'Nada')} onChange={(v) => set({ [k]: v })} />}</Fila>; };
  const si = (k: string, label: string, hint: string, on: number | true, disabled?: boolean): ReactNode => <Switch key={k} checked={!!t[k]} disabled={fijo || disabled} onChange={(v) => set({ [k]: v ? on : k === 'promiseSeatYear' || k === 'promiseTopCarYear' ? 0 : false })} label={label} hint={hint} />;
  const upfront = N(t, 'signOnM') + N(t, 'buyoutM'), total = N(t, 'salaryM') * years + upfront, caja = eq.finance.cashM;
  const roles = d ? (['equal', 'first', 'second', 'reserve', 'loan', 'academy'] as const).filter((r) => (race ? r === 'equal' || r === 'first' || r === 'second' : r === t.role)) : [];
  return (
    <DocPaper kind="contrato" className="mer-hoja" from={eq.fullName} to={name} date={s.date} title={d ? `Contrato de piloto, ${y0}${years > 1 ? ` a ${y0 + years - 1}` : ''}` : `Contrato de trabajo, ${lower(ROL[(t.role as Staff['role']) ?? p!.role] ?? '')}`} sealed={undefined}
      foot={<div className="mer-cuenta"><dl><div><dt>{years > 1 ? `En ${anios(years)}` : 'En el año'}</dt><dd>{dinero(total)}{race && (N(t, 'bonusPointM') || N(t, 'bonusWinM')) ? <small>más premios</small> : null}</dd></div><div><dt>Hoy sale de la caja</dt><dd className={cx(upfront > caja && 'u-mal')}>{upfront ? dinero(upfront) : 'Nada'}{upfront > 0 && <small>te quedan {dinero(caja - upfront)}</small>}</dd></div><div><dt>Tope de gastos</dt><dd>{d ? 'No cuenta' : 'Cuenta'}<small>{d ? 'los pilotos van aparte' : 'salvo los tres sueldos más altos'}</small></dd></div></dl></div>}>
      <div className="mer-filas" role="group" aria-label="Condiciones">
        <div className="mer-fila mer-fila-cab" aria-hidden><span>Condición</span><span>{corto} pide</span><span>{n.status === 'agreed' ? 'Acordado' : 'Ofrecés'}</span></div>
        <div className={cx('mer-sueldo', `es-${cmp('salaryM')}`)}>
          <Fila n="Sueldo por temporada" nota={hoyS ? `hoy gana ${dinero(hoyS)}` : 'hoy no tiene contrato'} pide={<b>{dinero(askS)}</b>} tono={cmp('salaryM')}><b className="mer-monto u-num">{dinero(N(t, 'salaryM'))}</b></Fila>
          {!fijo && <Slider bare label="Sueldo por temporada" min={snap(mn)} max={snap(mx)} step={st} value={N(t, 'salaryM')} onChange={(v) => set({ salaryM: Math.round(v * 1000) / 1000 })} marks={[{ at: askS, label: 'pide' }, ...(hoyS > mn && hoyS < mx && Math.abs(hoyS - askS) / (mx - mn) > 0.12 ? [{ at: hoyS, label: 'hoy' }] : [])]} />}
        </div>
        <Fila n="Duración" pide={anios(N(a, 'years') || 1)} tono={N(t, 'years') === N(a, 'years') ? 'igual' : 'menos'}>{fijo || t.role === 'loan' ? <b>{anios(years)}</b> : <Stepper label="Duración" value={years} min={1} max={5} onChange={(v) => set({ years: v })} format={anios} />}</Fila>
        {d ? <Fila n="Lugar en el equipo" pide={ROL_PILOTO[String(a.role)]} tono={t.role === a.role ? 'igual' : t.role === 'first' ? 'mas' : 'menos'}>{fijo || roles.length < 2 ? <b>{ROL_PILOTO[String(t.role)]}</b> : <Select label="Lugar en el equipo" value={String(t.role)} options={roles.map((r) => ({ value: r as string, label: ROL_PILOTO[r]! }))} onChange={(v) => set({ role: v })} />}</Fila>
          : <Fila n="Puesto" pide={ROL[a.role as Staff['role']]}><b>{ROL[t.role as Staff['role']]}</b></Fila>}
        {N(a, 'buyoutM') > 0 && plata('buyoutM', `Compra a ${s.teams[d?.contract?.team ?? p?.team ?? '']?.name ?? 'su equipo'}`, 'tiene contrato vigente')}
        {(N(a, 'signOnM') > 0 || N(t, 'signOnM') > 0 || !fijo) && plata('signOnM', 'Prima de firma', 'se paga al firmar')}
        {race && <>{plata('bonusPointM', 'Por punto')}{plata('bonusPodiumM', 'Por podio')}{plata('bonusWinM', 'Por victoria')}{(N(a, 'bonusTitleM') > 0 || N(t, 'bonusTitleM') > 0) && plata('bonusTitleM', 'Por título')}
          <Fila n="Puede irse si terminan" nota="peor que ese puesto en constructores" pide={N(a, 'exitBelowPos') ? `${a.exitBelowPos}.º` : 'No lo pide'} tono={!a.exitBelowPos ? 'igual' : !t.exitBelowPos ? 'menos' : 'igual'}>{fijo ? <b>{t.exitBelowPos ? `${t.exitBelowPos}.º` : 'Sin cláusula'}</b> : <Stepper label="Cláusula de salida" value={N(t, 'exitBelowPos')} min={0} max={11} onChange={(v) => set({ exitBelowPos: v })} format={(v) => (v ? `${v}.º` : 'No')} />}</Fila>
          {(N(a, 'releaseClauseM') > 0 || N(t, 'releaseClauseM') > 0) && plata('releaseClauseM', 'Otro equipo se lo lleva por', 'sin pedirte permiso')}</>}
        {N(a, 'sponsorM') > 0 && <Fila n="Trae patrocinio propio" pide="" tono="igual"><b className="u-num">{dinero(N(a, 'sponsorM'))} al año</b></Fila>}
      </div>
      {d && (!fijo || ['promiseSeatYear', 'promiseFp1', 'promiseEqualParts', 'promiseFirst', 'promiseTopCarYear', 'optionYear'].some((k) => t[k])) && <div className="mer-promesas"><h3>Promesas</h3><p>Quedan anotadas en tu cuaderno con fecha. Si no las cumplís, te lo va a cobrar y se entera el resto.</p>
        {(!race || !!a.promiseSeatYear) && si('promiseSeatYear', `Butaca de titular en F1 antes de ${N(t, 'promiseSeatYear') || N(a, 'promiseSeatYear') || y0 + 2}`, a.promiseSeatYear ? 'La pide' : 'No la pidió: suma', N(a, 'promiseSeatYear') || y0 + 2)}
        {(!race || !d.career.starts) && si('promiseFp1', `Una primera práctica en ${y0}`, a.promiseFp1 ? 'La pide' : 'No la pidió: suma', true)}
        {race && si('promiseEqualParts', 'Las mismas piezas que su compañero', 'Te obliga a fabricar de a dos', true)}
        {race && !!d.wants.roleFirst && si('promiseFirst', 'Que va a ser el primer piloto', 'Quiere escucharlo', true)}
        {race && si('promiseTopCarYear', `Un auto entre los tres primeros en ${y0}`, 'Lo convence si le importa ganar. Es la más difícil de cumplir', y0)}
        {race && si('optionYear', 'Opción del equipo por un año más', 'Te sirve a vos: no suele gustar', true)}
      </div>}
    </DocPaper>
  );
}

function Una({ s, n }: { s: GameState; n: Negotiation }) {
  const base = (): Terms => { const { forYear: _f, sponsorM: _s, ...x } = n.ask; return { ...(n.lastOffer ?? x) }; }, [t, setT] = useState<Terms>(base), [seen, setSeen] = useState(`${n.id}${n.round}${n.status}`), key = `${n.id}${n.round}${n.status}`;
  if (seen !== key) { setSeen(key); setT(base()); }
  const { d, p, corto } = quien(s, n), eq = s.teams[s.playerTeam]!, up = N(t, 'signOnM') + N(t, 'buyoutM'), agr = flagStr(s, `people:agr:${n.id}`), y0 = d ? N(n.ask, 'forYear') || s.year + 1 : s.year;
  const igual = Object.keys(n.ask).every((k) => k === 'forYear' || k === 'sponsorM' || t[k] === n.ask[k]);
  const salir = async (): Promise<void> => { const r = await pregunta({ title: `¿Levantarte de la mesa con ${corto}?`, body: n.status === 'agreed' ? 'Ya habían dado la palabra. Echarse atrás se sabe en todo el paddock: los próximos te van a creer menos y eso no se olvida.' : `No vuelve a atender por un mes.${d?.contract?.team === s.playerTeam ? ' Y corre para vos: le va a doler.' : ''}`, options: [{ id: 'si', label: 'Levantarme', kind: 'danger' }, { id: 'no', label: 'Seguir hablando' }] }); if (r === 'si') { run((a, g) => a.closeNegotiation(g, n.id, false)); navigate('mercado', 'mesa'); } };
  const firmar = (msg: string): boolean => { const r = run((a, g) => a.closeNegotiation(g, n.id, true), { ok: msg }); if (r.ok) setTimeout(() => navigate(d ? (d.contract?.team === s.playerTeam || d.nextContract?.team === s.playerTeam ? 'pilotos' : 'mercado') : 'personal', d ? (d.contract?.team === s.playerTeam ? d.id : undefined) : undefined), 900); return r.ok; };
  const otro = d ? eq.drivers.filter((x) => x && x !== d.id).map((x) => s.drivers[x!]!).find((x) => !isRace(contractFor(x, y0))) : null;
  return (
    <div className="mer-mesa">
      <header className="mer-mesa-cab">{d ? <HelmetAvatar colors={d.helmet} seed={d.id} number={d.number} size={56} /> : p && <PersonAvatar name={p.name} colors={p.team ? s.teams[p.team]?.colors : undefined} size={56} />}<div className="u-crece"><h2><EntityLink kind={d ? 'driver' : 'staff'} id={n.target} plain /></h2><p>{estado(s, n)}</p></div><Etapas s={s} n={n} /></header>
      <div className="mer-mesa-cuerpo">
        <div className="mer-mesa-hoja">
          <Hoja s={s} n={n} t={t} set={(x) => setT((q) => ({ ...q, ...x }))} />
          <div className="mer-mesa-pie">
            {n.status === 'agreed' ? <><Seal id={n.id} year={s.year} label={`Firmar con ${corto}`} note={<>{d ? `Queda en el equipo hasta ${y0 + (N(t, 'years') || 1) - 1}.` : 'Queda contratado.'}{otro && isRace({ role: t.role } as never) && d?.contract?.team !== s.playerTeam ? ` ${otro.last} pelea por la otra butaca.` : ''}{agr ? ` Si no firmás, el trato se cae ${enDias(s.date, agr)}.` : ''}</>} disabled={up > eq.finance.cashM} why="No hay caja para la prima y la compra" doneLabel="Firmado" onSeal={() => firmar(`${corto} firmó`)} /><Button kind="ghost" onClick={() => void salir()}>Echarme atrás</Button></>
              : n.replyOn ? <Notice action={<Button size="s" kind="ghost" onClick={() => void salir()}>Retirar la oferta</Button>}>Tu oferta está sobre su escritorio. Contestan {enDias(s.date, n.replyOn)}: el calendario se frena solo cuando llegue la respuesta.</Notice>
                : <><Button kind="primary" size="l" icon="acuerdo" disabled={up > eq.finance.cashM} why={`Hoy no hay caja: la prima y la compra suman ${dinero(up)}`} onClick={() => run((a, g) => a.offer(g, n.id, t), { ok: `Oferta enviada. Contestan en pocos días` })}>Mandar la oferta</Button>
                  {!igual && <Button onClick={() => { const { forYear: _f, sponsorM: _s, ...x } = n.ask; setT({ ...x }); }}>Igualar lo que pide</Button>}
                  {igual && <Button onClick={() => void (async () => { const r = await pregunta({ title: `Firmar ya con ${corto}`, body: `Aceptás todo lo que pide: ${dinero(N(n.ask, 'salaryM'))} por temporada y ${anios(N(n.ask, 'years') || 1)}. No hay más vueltas.`, options: [{ id: 'si', label: 'Aceptar y firmar', kind: 'primary' }, { id: 'no', label: 'Todavía no' }] }); if (r === 'si') firmar(`${corto} firmó`); })()}>Aceptar y firmar hoy</Button>}
                  <Button kind="ghost" onClick={() => void salir()}>Levantarme de la mesa</Button></>}
          </div>
        </div>
        <Lado s={s} n={n} terms={t} />
      </div>
    </div>
  );
}

/** A quién convendría sentar: los tuyos que terminan contrato */
export const porRenovar = (s: GameState): { id: string; kind: 'driver' | 'staff'; name: string; que: string }[] => {
  const t = s.teams[s.playerTeam]!;
  return [...t.drivers, t.reserve].map((x) => (x ? s.drivers[x] : undefined)).filter((d): d is Driver => !!d?.contract && d.contract.until <= s.year && !d.nextContract && d.contract.team === t.id).map((d) => ({ id: d.id, kind: 'driver' as const, name: nombre(d), que: `${ROL_PILOTO[d.contract!.role]}: vence a fin de ${d.contract!.until}` }))
    .concat(t.staff.map((x) => s.staff[x]).filter((p): p is Staff => !!p?.contract && p.contract.until <= s.year && !p.next).map((p) => ({ id: p.id, kind: 'staff' as never, name: p.name, que: `${upper(ROL[p.role])}: vence a fin de ${p.contract!.until}` })));
};
/** Se levantó de la mesa: por qué, y qué se puede hacer ahora. */
function Caida({ s, n }: { s: GameState; n: Negotiation }) {
  const q = quien(s, n), f = n.log[n.log.length - 1], hold = cooling(s, n.target), dr = n.kind === 'driver';
  return <section className="mer-caida"><h2>{n.status === 'expired' ? `La charla con ${q.corto} se enfrió` : `${q.corto} se levantó de la mesa`}</h2><p>{texto(f?.textKey ?? 'neg.expired', f?.vars)}</p>{hold && <p className="u-2">Por ahora no quiere volver a hablar. Con el tiempo se le pasa, y ayuda que lo trates bien si es de los tuyos.</p>}
    <div><Button kind="primary" icon="mercado" onClick={() => navigate('mercado', dr ? 'pilotos' : `personal:${s.staff[n.target]?.role ?? ''}`)}>{dr ? 'Buscar a otro piloto' : 'Buscar a otra persona'}</Button><Button onClick={() => navigate(dr ? 'pilotos' : 'personal', n.target)}>Ver su ficha</Button></div></section>;
}
export default function Mesa({ s, sel }: { s: GameState; sel?: string }) {
  const l = openNegs(s), n = l.find((x) => x.target === sel) ?? (sel ? undefined : l[0]), ren = porRenovar(s).filter((r) => !l.some((x) => x.target === r.id)), cerradas = s.market.negotiations.filter((x) => x.team === s.playerTeam && (x.status === 'broken' || x.status === 'expired')).slice(-5).reverse();
  const caida = sel && !n ? cayo(s, sel) : undefined;
  return (
    <div className="mer-mesas">
      {l.length > 1 && <nav className="mer-hilos" aria-label="Negociaciones abiertas">{l.map((x) => { const q = quien(s, x); return <button key={x.id} type="button" aria-current={x === n || undefined} onClick={() => navigate('mercado', x.target, { replace: true })}><b>{q.corto}</b><span>{estado(s, x)}</span></button>; })}</nav>}
      {n ? <Una key={n.id} s={s} n={n} /> : caida ? <Caida s={s} n={caida} /> : <EmptyState icon="acuerdo" title="No hay nadie sentado a la mesa" action={<Button onClick={() => navigate('mercado', 'pilotos')}>Buscar pilotos</Button>}>Podés tener hasta cuatro conversaciones a la vez. Cada una ocupa días, y los demás equipos también llaman.</EmptyState>}
      {(ren.length > 0 || cerradas.length > 0) && <div className="mer-pendientes">
        {ren.length > 0 && <section><h2>Se te vencen</h2>{ren.slice(0, 8).map((r) => <LinkRow key={r.id} icon={r.kind === 'driver' ? 'casco' : 'persona'} title={r.name} sub={r.que} right="Renovar" onClick={() => { const d = s.drivers[r.id], x = run((a, g) => a.openNegotiation(g, r.kind, r.id, g.year + 1, d ? (d.contract?.role === 'loan' ? 'equal' : (d.contract?.role ?? 'equal')) : g.staff[r.id]!.role)); if (x.ok) navigate('mercado', r.id); }} />)}</section>}
        {cerradas.length > 0 && <section><h2>Se cayeron</h2>{cerradas.map((x) => { const q = quien(s, x), f = x.log[x.log.length - 1]; return <LinkRow key={x.id} icon="cerrar" title={q.name} sub={texto(f?.textKey ?? 'neg.expired', f?.vars)} right={f ? fechaCorta(f.date) : ''} onClick={() => navigate(x.kind === 'driver' ? 'pilotos' : 'personal', x.target)} />; })}</section>}
      </div>}
    </div>
  );
}

