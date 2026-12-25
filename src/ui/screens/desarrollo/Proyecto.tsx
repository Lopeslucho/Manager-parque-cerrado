/** Un proyecto en marcha: qué se espera, qué puede salir mal y qué pasa si le ponés más gente, más túnel o lo apurás. */
import { useEffect, useMemo, useState } from 'react';
import type { DevProject, GameState } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { ask, Button, Facts, Notice, Panel, Slider, Switch } from '@ui/kit';
import { AMBITION, BLOCKED, byZone, enDe, FOCUS, g, gpShort, margen, mine, needsTunnel, PACE, PART, projectTitle, roundFor, seg, segS } from '../auto/comun';
import { budget } from './Cupo';
import { Steps } from './Linea';

/** La previsión con su margen: de lo peor razonable a lo mejor. Cada número va debajo de su punta. */
export function GainRange({ lo, mid, hi, max }: { lo: number; mid: number; hi: number; max: number }) {
  const a = Math.min(0, lo), X = (v: number): number => ((v - a) / (max - a)) * 100, L = lo < 0 ? segS(lo) : seg(lo), junto = X(hi) - X(lo) < 34;
  return (
    <div className="des-rango" role="img" aria-label={`Se esperan ${seg(mid)} por vuelta, entre ${segS(lo)} y ${segS(hi)}`}>
      <p className="u-dato"><strong>{seg(mid)} por vuelta</strong><span>lo más probable</span></p>
      <div><u style={{ left: `${X(0)}%` }} /><i style={{ left: `${X(lo)}%`, width: `${X(hi) - X(lo)}%` }} /><b style={{ left: `${X(mid)}%` }} /></div>
      <div className="des-r-pies u-dato">{junto ? <span style={{ left: `${Math.max(16, Math.min(84, X((lo + hi) / 2)))}%`, translate: '-50%' }}>entre {L} y {seg(hi)}</span> : <><span style={{ left: `${X(lo)}%` }}>{L}</span><span style={{ right: `${100 - X(hi)}%` }}>{seg(hi)}</span></>}</div>
    </div>
  );
}
type Change = { atrPerWeek?: number; engineers?: number; rush?: boolean };
/** Prueba el cambio sobre una copia del proyecto: devuelve cuándo llegaría y cuánto costaría, sin tocar la partida. */
function whatIf(s: GameState, id: string, c: Change): DevProject | null {
  const t = mine(s), copy = { ...s, teams: { ...s.teams, [s.playerTeam]: { ...t, projects: t.projects.map((p) => (p.id === id ? { ...p, ...(p.hidden ? { hidden: { ...p.hidden } } : {}) } : p)) } } } as GameState;
  return query('updateProject', (a) => (a.updateProject(copy, id, c).ok ? copy.teams[s.playerTeam]!.projects.find((p) => p.id === id)! : null), null);
}

export function ProjectPanel({ s, p }: { s: GameState; p: DevProject }) {
  const o = query('projectOutlook', (a) => a.projectOutlook(s, p.id), null), w = query('workforce', (a) => a.workforce(s), null), b = budget(s);
  const [eng, setEng] = useState(p.engineers), [runs, setRuns] = useState(Math.round(p.atrPerWeek)), [rush, setRush] = useState(p.rush);
  useEffect(() => { setEng(p.engineers); setRuns(Math.round(p.atrPerWeek)); setRush(p.rush); }, [p.id, p.engineers, p.atrPerWeek, p.rush]);
  const tunnel = needsTunnel(p), change: Change = { ...(eng !== p.engineers ? { engineers: eng } : {}), ...(runs !== Math.round(p.atrPerWeek) ? { atrPerWeek: runs } : {}), ...(rush !== p.rush ? { rush } : {}) }, dirty = Object.keys(change).length > 0;
  const n = useMemo(() => (dirty ? whatIf(s, p.id, change) : null), [s, p.id, eng, runs, rush, p.workDone, s.date]);
  const closed = p.stage === 'manufacture' || p.stage === 'done', r = p.forYear === s.year ? roundFor(s, p.eta) : null, nr = n && p.forYear === s.year ? roundFor(s, n.eta) : null, zones = byZone(s, p.expected).slice(0, 4);
  const maxE = p.engineers + Math.max(0, w?.free ?? 0), maxR = Math.max(4, Math.ceil(p.atrPerWeek + (b?.idleWeek ?? 0))), shift = n ? diffDays(p.eta, n.eta) : 0;
  const cancel = async (): Promise<void> => {
    const k = await ask({ title: `Cancelar ${PART[p.type].the}`, body: `Ya se gastaron ${dinero(p.spentM)}, que no vuelven. Una parte de lo investigado queda para el auto ${s.year + 1}.`, options: [{ id: 'no', label: 'Seguir' }, { id: 'si', label: 'Cancelar el proyecto', kind: 'danger' }] });
    if (k === 'si' && run((a, x) => a.cancelProject(x, p.id), { ok: 'Proyecto cancelado' }).ok) navigate('desarrollo', undefined, { replace: true });
  };
  return (
    <Panel title={projectTitle(p)} note={`${AMBITION[p.ambition].name}, ${FOCUS[p.focus].name.toLowerCase()}. Empezó el ${fechaCorta(p.startedOn)}.`} actions={!closed && <Button size="s" kind="ghost" onClick={cancel}>Cancelar</Button>} className="des-proy">
      <Steps p={p} />
      {p.blocked && <Notice tone={p.blocked === 'shutdown' ? 'info' : 'bad'}>{BLOCKED[p.blocked]}.</Notice>}
      <div className="des-proy-2">
        <div className="des-pila">
          {o && <GainRange lo={o.loS} mid={o.gainS} hi={o.hiS} max={Math.max(o.hiS * 1.1, 0.05)} />}
          {o && <p className="u-2">{o.failP < 0.05 ? 'El túnel y la pista vienen coincidiendo en esta pieza.' : <><b>{enDe(o.failP)}</b> piezas así no rinden en pista lo que prometió el túnel.</>}</p>}
          <ul className="des-zonas">{zones.map((z) => <li key={z.key}><span>{PACE[z.key].name}</span><b className={z.s > 0 ? 'u-dato u-bien' : 'u-dato u-mal'}>{segS(z.s)}</b></li>)}</ul>
          <Facts items={[['Llega a', p.forYear > s.year ? `Auto ${p.forYear}` : r ? gpShort(r) : 'no llega este año', p.forYear > s.year ? undefined : r ? `lista el ${fechaCorta(p.eta)}, ${margen(r, p.eta)} días antes` : undefined], ['Gastado', `${dinero(p.spentM)} de ${dinero(p.costM)}`]]} />
        </div>
        {closed ? <div className="des-pila"><p className="u-2">{p.stage === 'done' ? `El diseño está terminado y ${g(p.type, 'fabricado')}. Falta que la pista lo confirme.` : 'El diseño está cerrado. Las primeras unidades están en la fábrica.'}</p><div><Button icon="fabrica" onClick={() => navigate('fabrica', p.type)}>Ver en la fábrica</Button> <Button kind="ghost" onClick={() => navigate('auto', p.type)}>Ver en el auto</Button></div></div> : (
          <div className="des-pila">
            <Slider label="Ingenieros" min={0} max={Math.max(4, maxE)} value={eng} onChange={setEng} format={(v) => `${num(v)} de ${num(maxE)} posibles`} />
            {tunnel ? <Slider label="Túnel por semana" min={0} max={maxR} value={Math.min(maxR, runs)} onChange={setRuns} format={(v) => `${num(v)} corridas`} /> : p.type !== 'gearbox' && <p className="u-2 u-chico">Ya pasó por el túnel: no necesita más corridas.</p>}
            <Switch label="Apurar el diseño" hint="Un 30 % más rápido. Lo que falta cuesta un 35 % más y sube el riesgo." checked={rush} onChange={setRush} />
            {n && <p className="des-cambio" role="status"><b>{shift === 0 ? 'No cambia la fecha' : shift < 0 ? `Llega ${-shift} ${shift === -1 ? 'día' : 'días'} antes` : `Se atrasa ${shift} ${shift === 1 ? 'día' : 'días'}`}</b>{nr && r && nr.round !== r.round ? `: estrena en ${gpShort(nr)}, no en ${gpShort(r)}` : nr ? `: sigue siendo ${gpShort(nr)}` : p.forYear === s.year ? ': así no corre este año' : ''}.{Math.abs(n.costM - p.costM) > 0.005 && ` ${n.costM > p.costM ? 'Cuesta' : 'Ahorra'} ${dinero(Math.abs(n.costM - p.costM))}${n.costM > p.costM ? ' más' : ''}.`}</p>}
            <div><Button kind={dirty ? 'primary' : 'secondary'} disabled={!dirty} why="No cambiaste nada" onClick={() => run((a, x) => a.updateProject(x, p.id, change), { ok: 'Proyecto ajustado', sound: 'confirm' })}>Aplicar</Button>{dirty && <Button kind="ghost" onClick={() => { setEng(p.engineers); setRuns(Math.round(p.atrPerWeek)); setRush(p.rush); }}>Deshacer</Button>}</div>
          </div>
        )}
      </div>
    </Panel>
  );
}
