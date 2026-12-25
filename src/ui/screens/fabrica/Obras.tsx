/** Instalaciones: en qué obra conviene poner la plata, cuándo rinde y qué cuesta sostenerla. */
import { lazy, Suspense, useState } from 'react';
import type { FacilityKey, GameState } from '@core/types';
import { addDays, diffDays, fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { usePrefs } from '@app/prefs';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, cx, FieldStrip, Notice, Panel, say, Seal, sfx, Slider, Tag, ayudaDe } from '@ui/kit';
import { mine } from '../auto/comun';
import { calidadDe } from '../carrera/camara';
import { conObra, info, OBRA, OBRAS, puesto } from './taller';

const Sede = lazy(() => import('@render/campus/Sede'));
const Nivel = ({ n, to }: { n: number; to?: number }) => <span className="fab-nivel" role="img" aria-label={`Nivel ${n} de 10${to ? `, en obra hacia ${to}` : ''}`}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={cx(i < n && 'es-on', to !== undefined && i >= n && i < to && 'es-obra')} />)}</span>;
export function Obras({ s, sel, onPick }: { s: GameState; sel: FacilityKey; onPick: (k: FacilityKey) => void }) {
  const t = mine(s), f = t.facilities[sel], O = OBRA[sel], hoy = info(s, sel), des = f.level < 10 && !f.upgrading ? conObra(s, sel) : null, en = OBRAS.filter((k) => t.facilities[k].upgrading), need = OBRAS.reduce((a, k) => a + (info(s, k)?.upkeepM ?? 0), 0), plan0 = t.finance.budgetPlan.facilities ?? need, [plan, setPlan] = useState(plan0);
  const nx = hoy?.next, fin = nx ? addDays(s.date, nx.days) : null, last = s.season.rounds[s.season.rounds.length - 1]?.dates[1] ?? `${s.year}-12-06`, quedan = fin ? s.season.rounds.filter((r) => r.dates[0] >= fin && r.status === 'future').length : 0, up = f.upgrading, dur = up ? Math.max(1, Math.round(diffDays(s.date, up.doneOn))) : 0;
  const cal = usePrefs((p) => p.quality), [sin3d, setSin3d] = useState(false), cover = need > 0 ? plan / need : 1;
  return (
    <div className="fab-obras">
      {!sin3d && <div className="fab-sede"><p>Abriendo los portones de la sede</p><Suspense fallback={null}><Sede onFalla={() => setSin3d(true)} levels={Object.fromEntries(OBRAS.map((k) => [k, t.facilities[k].level])) as Record<FacilityKey, number>} works={Object.fromEntries(OBRAS.map((k) => [k, !!t.facilities[k].upgrading]))} colors={t.colors} selected={sel} nombres={Object.fromEntries(OBRAS.map((k) => [k, OBRA[k].n])) as Record<FacilityKey, string>} quality={calidadDe(cal)} onPick={(k) => { sfx('tap'); onPick(k); }} /></Suspense></div>}
      <Panel strong title="Las ocho instalaciones" note="Del 1 al 10. La marca es tu lugar entre los once equipos.">
        <ul className="fab-inst">{OBRAS.map((k) => { const x = t.facilities[k], p = puesto(s, k); return (
          <li key={k} className={cx(k === sel && 'es-elegida')}><button type="button" aria-pressed={k === sel} onClick={() => { sfx('tap'); onPick(k); }}>
            <span><b>{OBRA[k].n}</b><small>{OBRA[k].para}</small></span><span className="fab-i-niv"><Nivel n={x.level} to={x.upgrading?.to} /><small>{x.upgrading ? `En obra hasta el ${fechaCorta(x.upgrading.doneOn)}` : x.condition < 60 ? `Descuidada: rinde menos` : `Nivel ${x.level}`}</small></span>
            <span className={cx('fab-i-pos', p >= 8 && 'es-flojo')}><b className="u-dato">{p}.º</b><small>de {s.teamOrder.length}</small></span></button></li>); })}</ul>
        <div className="fab-mant"><Slider label="Mantenimiento por año" value={plan} min={0} max={Math.ceil(need * 1.25)} step={0.1} ghost={[need * 0.95, need * 1.05]} format={(v) => dinero(v, 1)} onChange={setPlan} onCommit={(v) => run((a, g) => a.setBudget(g, { facilities: Math.round(v * 10) / 10 }), { ok: 'Mantenimiento ajustado' })} />
          <p>{cover >= 1 ? 'Alcanza para recuperar lo que se gasta.' : cover >= 0.75 ? `Hacen falta ${dinero(need)}. Con esto se sostiene, sin margen.` : `Hacen falta ${dinero(need)}. Así se van deteriorando: primero rinden menos y después bajan de nivel.`}</p></div>
      </Panel>
      <Panel title={O.n} note={ayudaDe('facility', sel)} actions={<Button size="s" kind="ghost" onClick={() => navigate(O.to)}>{O.ver}</Button>} className="fab-obra">
        <FieldStrip label="En la parrilla" right={`${f.level} de 10`} points={s.teamOrder.map((x) => ({ id: x, v: s.teams[x]!.facilities[sel].level, color: s.teams[x]!.colors.primary, name: s.teams[x]!.name, mine: x === t.id }))} />
        {up ? <div className="fab-encurso"><h3>Obra en marcha: pasa a nivel {up.to}</h3><p>Termina el {fechaCorta(up.doneOn)}{up.doneOn.slice(0, 4) !== String(s.year) ? ` de ${up.doneOn.slice(0, 4)}` : ''}: faltan {num(dur)} días. Costó {dinero(up.costM)} y ya está paga. Mientras dura, rinde un poco menos.</p></div> : null}
        <div className="fab-antes"><div><h3>Hoy</h3><p>{hoy?.effect ?? 'Sin datos.'}</p></div>{des && <div className="es-des"><h3>Con nivel {f.level + 1}</h3><p>{des.effect}</p></div>}</div>
        {nx && fin && <>
          {nx.effectKeys.length > 0 && <ul className="fab-gana">{nx.effectKeys.map((k) => <li key={k}>{say(k)}</li>)}</ul>}
          <dl className="fab-datos"><div><dt>Se paga hoy</dt><dd>{dinero(nx.costM)}<small>te quedan {dinero(t.finance.cashM - nx.costM)} en caja</small></dd></div><div><dt>Tarda</dt><dd>{num(Math.round(nx.days / 30))} meses<small>termina el {fechaCorta(fin)}{fin.slice(0, 4) !== String(s.year) ? ` de ${fin.slice(0, 4)}` : ''}</small></dd></div><div><dt>Rinde desde</dt><dd>{fin <= last && quedan > 0 ? (quedan === 1 ? 'La última carrera' : `Las últimas ${quedan} carreras`) : `La temporada ${fin.slice(5) > '03-01' && fin.slice(0, 4) !== String(s.year) && fin.slice(5) > '10-01' ? Number(fin.slice(0, 4)) + 1 : Math.max(s.year + 1, Number(fin.slice(0, 4)))}`}<small>mientras tanto, rinde un poco menos</small></dd></div><div><dt>Después, por año</dt><dd>{dinero((des?.upkeepM ?? hoy!.upkeepM) - hoy!.upkeepM)} más<small>{nx.capYearM ? `y ${dinero(nx.capYearM)} de amortización dentro del tope` : 'de mantenimiento'}</small></dd></div></dl>
          {en.length >= 2 ? <Notice tone="warn">Ya hay dos obras a la vez ({en.map((k) => OBRA[k].n.toLowerCase()).join(' y ')}): no entra otra hasta que termine una.</Notice> : t.finance.cashM < nx.costM ? <Notice tone="warn">No alcanza la caja: faltan {dinero(nx.costM - t.finance.cashM)}. Podés buscar un préstamo o pedirle a los dueños en <button type="button" className="enlace" onClick={() => navigate('finanzas')}>Finanzas</button>.</Notice>
            : <Seal key={`${sel}${f.level}`} id={`obra-${sel}-${f.level + 1}`} label="Contratar la obra" note={`${O.n} a nivel ${f.level + 1}. No se cancela ni se devuelve.`} onSeal={() => run((a, g) => a.upgradeFacility(g, sel), { ok: `Arranca la obra en ${O.the}` }).ok} />}</>}
        {f.level >= 10 && <Tag tone="ok">Está en el máximo</Tag>}
      </Panel>
    </div>
  );
}
