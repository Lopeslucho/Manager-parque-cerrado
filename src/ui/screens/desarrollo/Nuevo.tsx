/** Proyecto nuevo: qué pieza ataca el problema, para qué carrera, con cuánta gente y cuánto túnel. */
import { useEffect, useMemo, useState } from 'react';
import type { DevProject, GameState, PartType } from '@core/types';
import { addDays, diffDays, fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, Facts, Flag, Icono, Notice, Panel, Segmented, Select, sfx, Slider, Switch, useMobile, ayudaDe } from '@ui/kit';
import { CIRCUIT_BY_ID } from '@core/data';
import { activeProjects, AMBITION, band, byZone, enDe, FOCUS, gpShort, lista, mine, PACE, PART, PARTS, preview, roundFor, seg, segS, upcoming, WARN, type PaceKey, type Recipe } from '../auto/comun';
import { budget } from './Cupo';
import { GainRange } from './Proyecto';

type Ambition = DevProject['ambition'];
const KIT: PartType[] = ['frontWing', 'rearWing', 'floor'];
/** menor valor de lo..hi que cumple (la condición es monótona) */
const least = (lo: number, hi: number, f: (n: number) => boolean): number => { let a = lo, b = hi; while (a < b) { const m = (a + b) >> 1; if (f(m)) b = m; else a = m + 1; } return a; };

export function Designer({ s, start }: { s: GameState; start?: PartType }) {
  const t = mine(s), mobile = useMobile(), w = query('workforce', (a) => a.workforce(s), null), b = budget(s), free = Math.max(0, w?.free ?? 0), pool = Math.max(0, Math.floor(b?.idleWeek ?? 0));
  const busy = new Set(activeProjects(t).filter((p) => p.forYear === s.year && !p.trackType && p.stage !== 'manufacture').map((p) => p.type));
  const [goal, setGoal] = useState<PaceKey | 'all'>('all'), [type, setType] = useState<PartType | null>(start && !busy.has(start) ? start : null), [ambition, setAmbition] = useState<Ambition>('major'), [focus, setFocus] = useState<DevProject['focus']>('balanced');
  const [kit, setKit] = useState<'all' | 'low' | 'high'>('all'), [rush, setRush] = useState(false), [edge, setEdge] = useState(0), [eng, setEng] = useState(0), [runs, setRuns] = useState(0);
  const amb: Ambition = kit === 'all' ? ambition : 'minor', maxE = Math.min(free, 120), races = upcoming(s);
  const recipe = (ty: PartType, engineers: number, atrPerWeek: number): Recipe => ({ type: ty, forYear: s.year, focus, ambition: amb, ...(kit !== 'all' && KIT.includes(ty) ? { trackType: kit } : {}), atrPerWeek, engineers, rush, legalityRisk: edge });

  // Las ocho piezas con los mismos recursos: así se comparan de verdad.
  const same = { e: Math.max(4, Math.min(40, free || 40)), r: Math.max(2, Math.min(10, pool || 10)) };
  const table = useMemo(() => PARTS.flatMap((ty) => {
    const v = preview(s, recipe(ty, same.e, same.r)); if (!v) return [];
    const z = goal === 'all' ? v.lapGainS : byZone(s, v.expected).find((x) => x.key === goal)?.s ?? 0;
    const race = roundFor(s, addDays(s.date, v.days)), mas = race ? null : preview(s, recipe(ty, Math.max(4, maxE), ty === 'gearbox' ? 0 : Math.max(1, pool)));
    return [{ ty, v, z, race, apura: !!mas && !!roundFor(s, addDays(s.date, mas.days)), r: band(z, amb, v.confidence) }];
  }).sort((x, y) => y.z - x.z), [s, s.date, goal, amb, focus, kit, rush, edge, same.e, same.r]);
  const top = Math.max(0.02, ...table.map((x) => x.r[1]));

  // Receta recomendada: la gente que rinde sin estorbarse y el túnel justo para no frenarla.
  const base = useMemo(() => {
    if (!type || maxE < 4) return null;
    const days = (e: number, r: number): number => preview(s, recipe(type, e, r))?.days ?? 999;
    const ideal = Math.max(4, Math.round(least(4, 200, (e) => !!preview(s, recipe(type, e, 1))?.warnings.includes('warn.tooManyCooks')) / 1.6)), e = Math.min(ideal, maxE);
    const R = type === 'gearbox' ? 0 : Math.max(1, pool), at = days(e, R);
    return { ideal, e, r: R ? least(1, R, (x) => days(e, x) <= at + 1) : 0, fast: days(Math.min(maxE, Math.round(ideal * 1.6)), R), days };
  }, [s, s.date, type, amb, focus, kit, rush, maxE, pool]);
  useEffect(() => { if (base) { setEng(base.e); setRuns(base.r); } }, [base]);
  const first = base ? roundFor(s, addDays(s.date, base.fast)) : null;
  /** Reparte los recursos mínimos para llegar a esa carrera. */
  const aim = (round: number): void => {
    const r = races.find((x) => x.round === round); if (!r || !base || !type) return;
    const D = diffDays(s.date, r.dates[0]), capE = Math.min(maxE, Math.round(base.ideal * 1.6)), R = type === 'gearbox' ? 0 : Math.max(1, pool), k = least(1, 20, (i) => base.days(Math.max(4, Math.round((capE * i) / 20)), Math.ceil((R * i) / 20)) <= D);
    const e = Math.max(4, Math.round((capE * k) / 20)); sfx('tap'); setEng(e); setRuns(R ? least(1, R, (x) => base.days(e, x) <= D) : 0);
  };
  const v = type ? preview(s, recipe(type, eng, runs)) : null, eta = v ? addDays(s.date, v.days) : null, race = eta ? roundFor(s, eta) : null, W = type ? PART[type] : null, [lo, hi] = v ? band(v.lapGainS, amb, v.confidence) : [0, 0], zones = v ? byZone(s, v.expected) : [];
  const left = race ? races.filter((r) => r.round >= race.round).length : 0, warnings = (v?.warnings ?? []).filter((x) => x !== 'warn.rush' && x !== 'warn.noEngineers'), down = zones.find((z) => z.s < -0.004);
  const begin = (): void => { if (!type) return; const r = run((a, x) => a.startProject(x, recipe(type, eng, runs)), { ok: `${PART[type].name}: proyecto en marcha`, sound: 'confirm' }); if (r.ok) navigate('desarrollo', mine(s).projects.at(-1)?.id, { replace: true }); };

  return (
    <div className="des-nuevo">
      <Panel strong title="Qué pieza" note={`Las ocho con los mismos recursos: ${num(same.e)} ingenieros y ${num(same.r)} corridas por semana.`} actions={<Select label="Qué querés mejorar" value={goal} onChange={setGoal} options={[{ value: 'all', label: 'Todo el ritmo' }, ...(Object.keys(PACE) as PaceKey[]).map((k) => ({ value: k, label: PACE[k].name }))]} />}>
        <div className="des-filtros">
          <Segmented size="s" label="Tamaño" value={amb} onChange={(x) => { setKit('all'); setAmbition(x); }} options={(Object.keys(AMBITION) as Ambition[]).map((k) => ({ value: k, label: AMBITION[k].name }))} />
          <Select label="Enfoque" value={focus} onChange={setFocus} options={(Object.keys(FOCUS) as DevProject['focus'][]).map((k) => ({ value: k, label: FOCUS[k].name, sub: FOCUS[k].gives }))} />
        </div>
        <p className="u-2 des-explica">{kit === 'all' ? AMBITION[ambition].hint : 'Versión para un tipo de circuito: es siempre un retoque.'} {FOCUS[focus].gives} {FOCUS[focus].costs}</p>
        <ul className="des-ocho">{table.map(({ ty, v: p, z, race: r, apura, r: [a, c] }) => {
          const off = busy.has(ty) && kit === 'all', X = (n: number): number => Math.max(0, Math.min(100, (n / top) * 100));
          return (
            <li key={ty}><button type="button" aria-pressed={type === ty} aria-disabled={off || undefined} className={cx(type === ty && 'es-elegida', off && 'es-off')} onClick={() => { sfx(off ? 'error' : 'tap'); if (off) return; setType(ty); if (!KIT.includes(ty)) setKit('all'); if (mobile) setTimeout(() => document.querySelector('.des-receta')?.scrollIntoView({ behavior: 'smooth' }), 60); }}>
              <Icono n={PART[ty].icon} size={20} /><b>{PART[ty].name}</b>
              <span className="des-o-via" aria-hidden><i style={{ left: `${X(a)}%`, width: `${X(c) - X(a)}%` }} /><em style={{ left: `${X(z)}%` }} /></span>
              <span className="u-dato des-o-gana">{z > 0.0015 ? seg(z) : 'nada'}</span>
              <span className="des-o-det">{off ? 'Ya está en marcha' : <>{r ? gpShort(r) : apura ? 'Llega con más gente' : 'No llega este año'}<small className="u-dato">{dinero(p.costM)}, funciona {enDe(p.confidence)}</small></>}</span>
            </button></li>
          );
        })}</ul>
      </Panel>

      {!type || !v || !W ? <Panel title="Elegí una pieza" className="des-receta"><p className="u-2">{free < 4 ? `Hacen falta al menos 4 ingenieros y tenés ${num(free)} libres. Sacale gente a otro proyecto o al auto ${s.year + 1}.` : 'La barra muestra cuánto puede dar por vuelta, de lo peor a lo mejor razonable.'}</p>{free < 4 && <div><Button onClick={() => navigate('desarrollo')}>Ver los proyectos</Button></div>}</Panel> : (
        <Panel title={`${W.name}: para cuándo`} note={ayudaDe('part', type)} className="des-receta">
          {KIT.includes(type) && <Segmented block size="s" label="Versión" value={kit} onChange={setKit} options={[{ value: 'all', label: 'Todo el año' }, { value: 'low', label: 'Baja carga' }, { value: 'high', label: 'Alta carga' }]} />}
          {kit !== 'all' && <p className="u-2 u-chico">{kit === 'low' ? 'Para pistas de recta larga, como Monza. En el resto pierde.' : 'Para pistas lentas, como Mónaco. En el resto pierde.'} La cuenta de abajo es para ese circuito.</p>}
          <div className="des-carreras" role="group" aria-label="Carrera de estreno">{races.slice(0, 16).map((r) => { const ok = !!first && r.round >= first.round; return (
            <button key={r.round} type="button" aria-pressed={race?.round === r.round} disabled={!ok} title={ok ? undefined : 'No llega ni con toda la gente'} className={cx(race?.round === r.round && 'es-elegida')} onClick={() => aim(r.round)}><Flag c={CIRCUIT_BY_ID[r.circuit]?.nat} w={20} /><span>{gpShort(r)}</span><small className="u-dato">{fechaCorta(r.dates[0])}</small></button>); })}</div>
          {!first && <p className="u-2 u-chico">Ni con toda la gente llega a correr este año. Probá con un retoque.</p>}
          <Slider label="Ingenieros" min={4} max={Math.max(5, maxE)} value={Math.min(Math.max(4, eng), Math.max(5, maxE))} onChange={setEng} format={(x) => `${num(x)} de ${num(free)} libres`} marks={base && base.ideal < maxE ? [{ at: base.ideal, label: 'ideal' }] : undefined} />
          {type === 'gearbox' ? <p className="u-2 u-chico">La caja no usa túnel: se resuelve en el banco de pruebas.</p> : <Slider label="Túnel por semana" min={0} max={Math.max(4, pool)} value={Math.min(runs, Math.max(4, pool))} onChange={setRuns} format={(x) => `${num(x)} de ${num(pool)} corridas`} />}
          <Switch label="Apurar" hint="Un 30 % más rápido y un 35 % más caro. Sube el riesgo." checked={rush} onChange={setRush} />
          <div className="des-borde"><span>Reglamento</span><Segmented size="s" label="Cuánto se estira el reglamento" value={edge} onChange={setEdge} options={[{ value: 0, label: 'Sin riesgo' }, { value: 0.35, label: 'Al borde' }, { value: 0.7, label: 'Zona gris' }]} /></div>
          <div className="des-resumen">
            <GainRange lo={lo} mid={v.lapGainS} hi={hi} max={Math.max(hi * 1.1, 0.03)} />
            <p>{race && eta ? <>Queda lista el <b>{fechaCorta(eta)}</b> y estrena en <b>{gpShort(race)}</b>: rinde en {left === 1 ? 'una carrera' : `${left} carreras`}.</> : <>Tarda {num(v.days)} días: no llega a correr este año.</>} Funciona <b>{enDe(v.confidence)}</b>{Math.round(v.confidence * 10) < 10 ? ' veces' : ''}.</p>
            <Facts items={[['Mejora sobre todo', lista(zones.filter((z) => z.s > 0).slice(0, 2).map((z) => PACE[z.key].name.toLowerCase())) || 'nada medible'], ...(down ? [['Empeora', `${PACE[down.key].name.toLowerCase()}, ${segS(down.s)}`] as [string, string]] : []), ['Diseño', dinero(v.costM)], ['Tope después de esto', v.capAfterM >= 0 ? `${dinero(v.capAfterM)} libres` : `${dinero(-v.capAfterM)} por encima`]]} />
            {warnings.map((x) => <Notice key={x} tone={x === 'warn.capOver' || x === 'warn.noCash' || x === 'warn.tooLate' ? 'bad' : 'warn'}>{WARN[x] ?? 'Hay algo para revisar en este plan.'}</Notice>)}
            <Button kind="primary" size="l" block disabled={eng < 4 || eng > free || (type !== 'gearbox' && runs < 1)} why={eng > free ? 'No te alcanzan los ingenieros' : 'Falta asignarle gente o túnel'} onClick={begin}>Empezar el proyecto</Button>
          </div>
        </Panel>
      )}
    </div>
  );
}
