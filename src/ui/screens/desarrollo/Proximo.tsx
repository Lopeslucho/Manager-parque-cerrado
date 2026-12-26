/** El auto que viene: cuánto se le saca a este para dárselo al otro, qué se aprendió y con qué filosofía se encara. */
import { useEffect, useState } from 'react';
import type { CarRatings, GameState } from '@core/types';
import { diffDays, fechaCorta } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { run } from '@app/store';
import { Button, Columns, cx, EmptyState, Facts, Meter, Notice, Panel, Seal, sfx, Slider, Tag } from '@ui/kit';
import { activeProjects, enDe, lista, mine, PACE, seg, type Area, type PaceKey } from '../auto/comun';
import { budget } from './Cupo';

type ConceptId = 'bold' | 'balanced' | 'safe';
const IDEA: Record<ConceptId, { name: string; text: string; gains: string; loses: string }> = {
  bold: { name: 'Romper con todo', text: 'Una arquitectura nueva que apunta a pelear arriba.', gains: 'El techo más alto y mucha carga en curva rápida.', loses: 'Ventana angosta, sufre detrás de otro auto y se rompe más. El túnel puede engañar medio año.' },
  balanced: { name: 'Evolucionar lo que hay', text: 'Mantener lo que el equipo ya entiende y corregir lo que no anda.', gains: 'Margen para seguir creciendo durante el año.', loses: 'Difícil que alcance para dar un salto.' },
  safe: { name: 'Ir a lo seguro', text: 'Un auto barato y confiable, cerrado temprano.', gains: 'Llega a la bandera, cuida la goma y libera gente y plata.', loses: 'Se queda sin desarrollo antes que los demás.' },
};
const RESET: Partial<Record<Area, string>> = { aeroMid: 'la carga en curva media', aeroHigh: 'la carga en curva rápida', aeroLow: 'la carga en curva lenta', tyreDeg: 'el desgaste de la goma', tyreWarm: 'la temperatura de la goma', reliability: 'la confiabilidad', dragEff: 'la resistencia en recta', mech: 'el agarre mecánico', brakes: 'los frenos', cooling: 'la refrigeración', following: 'el aire sucio' };

export function NextCar({ s }: { s: GameState }) {
  const t = mine(s), Y = s.year + 1, [pct, setPct] = useState(t.nextCar.focusPct), [pick, setPick] = useState<ConceptId | null>(null), v = query('atrView', (a) => a.atrView(s), null), b = budget(s);
  useEffect(() => setPct(t.nextCar.focusPct), [t.nextCar.focusPct]);
  const know = t.nextCar.knowledge as Partial<CarRatings>, options = query('conceptOptions', (a) => a.conceptOptions(s), []), cur = t.nextCar.concept, open = options.length > 0, wait = diffDays(s.date, `${s.year}-07-01`);
  const eng = Math.round((t.engineers * pct) / 100), parts = t.engineers - eng, asked = activeProjects(t).filter((p) => p.stage !== 'manufacture').reduce((a, p) => a + p.engineers, 0), runs = v ? (v.perWeek.runs * pct) / 100 : 0;
  const reset = Object.entries(s.nextRegs.reset ?? {}).filter(([, k]) => (k ?? 1) < 0.999).sort((x, y) => x[1]! - y[1]!), worst = reset[0] ? 1 - reset[0][1]! : 0;
  const zones = (Object.keys(PACE) as PaceKey[]).map((k) => ({ k, x: PACE[k].areas.reduce((a, z) => a + (know[z] ?? 0), 0) / PACE[k].areas.length })).sort((x, y) => y.x - x.x), avg = zones.reduce((a, z) => a + z.x, 0) / zones.length;
  const opt = pick ? options.find((o) => o.id === pick) : undefined, all = v && b ? Math.min(100, Math.ceil(((v.use.nextCar + b.idleWeek) / Math.max(1, v.perWeek.runs)) * 100)) : 0;
  return (
    <>
      <Columns cols="minmax(0, 1.2fr) minmax(0, 1fr)" gap={44}>
        <Panel strong title="Cuánto le das desde ahora" note={`Lo que va al ${Y} deja de ir a las piezas de este año.`}>
          <Slider label={`Para el auto ${Y}`} value={pct} onChange={setPct} format={(x) => `${num(x)} %`} />
          <div className="des-reparto">
            <div><span>Este año</span><p><b className="u-dato">{num(parts)}</b> ingenieros</p>{v && <p><b className="u-dato">{num(v.perWeek.runs - runs)}</b> corridas por semana</p>}</div>
            <div><span>Auto {Y}</span><p><b className="u-dato">{num(eng)}</b> ingenieros</p>{v && <p><b className="u-dato">{num(runs)}</b> corridas por semana</p>}</div>
          </div>
          {asked > parts && <Notice tone="warn">Los proyectos en marcha piden {num(asked)} ingenieros: con {num(parts)} se atrasan todos.</Notice>}
          {b && b.idle > b.v.runs.total * 0.12 && all <= 60 && <p className="u-2">Hoy sobran {num(b.idle)} corridas hasta el {fechaCorta(b.v.to)}. Con el {num(all)} % para el {Y} no se perdería ninguna.</p>}
          <div><Button kind={pct !== t.nextCar.focusPct ? 'primary' : 'secondary'} disabled={pct === t.nextCar.focusPct} why="Es el reparto actual" onClick={() => run((a, x) => a.setNextCarFocus(x, pct), { ok: `Ahora el ${num(pct)} % trabaja en el auto ${Y}`, sound: 'confirm' })}>Aplicar el reparto</Button></div>
        </Panel>
        <Panel title={`Reglamento ${Y}`}>
          <p className="u-2">{worst < 0.05 ? `Cambia poco: casi todo lo que aprendas este año sirve para el ${Y}.` : worst < 0.2 ? 'Cambia en parte: algo de lo aprendido se pierde.' : 'Cambia mucho: quien empiece antes saca ventaja.'}{reset.length > 0 && ` Se toca ${lista(reset.slice(0, 3).flatMap(([k]) => RESET[k as Area] ?? []))}.`}</p>
          <Facts items={[['Tope de gastos', dinero(s.nextRegs.costCapM), s.nextRegs.costCapM !== s.regs.costCapM ? `hoy ${dinero(s.regs.costCapM)}` : undefined], ['Peso mínimo', `${num(s.nextRegs.minMassKg)} kg`, s.nextRegs.minMassKg !== s.regs.minMassKg ? `hoy ${num(s.regs.minMassKg)} kg` : undefined]]} />
        </Panel>
      </Columns>
      <Columns cols="minmax(0, 1fr) minmax(0, 1.55fr)" gap={44}>
        <Panel title={`Lo que ya se sabe del ${Y}`} note={avg < 15 ? 'Casi nada todavía.' : avg < 45 ? 'Hay una base, falta lo grueso.' : avg < 75 ? 'El auto ya tiene forma.' : 'El auto está maduro.'}>
          <div className="des-saber">{zones.map((z) => <Meter key={z.k} size="s" label={PACE[z.k].name} value={z.x} right={`${num(z.x)} %`} />)}</div>
          <p className="u-2 u-chico">También suma lo que se investiga en las piezas de este año.</p>
        </Panel>
        <Panel title={`Con qué idea se hace el ${Y}`} note={cur && !cur.revealed ? `Elegida el ${fechaCorta(cur.chosenOn)}. Se sabrá si fue buena cuando ruede en los tests.` : open ? 'Se puede definir hasta fin de octubre. Todos los equipos eligen a ciegas.' : undefined}>
          {!open ? <EmptyState icon="calendario" title={wait > 0 ? 'Se define a partir de julio' : 'Ya está cerrada'}>{wait > 0 ? `${wait === 1 ? 'Falta 1 día' : `Faltan ${num(wait)} días`}.` : 'Los moldes ya están encargados.'}</EmptyState> : <>
            <ul className="des-ideas" role="radiogroup" aria-label="Filosofía del auto nuevo">{options.map((o) => { const I = IDEA[o.id], on = (pick ?? cur?.id) === o.id; return (
              <li key={o.id}><button type="button" role="radio" aria-checked={on} className={cx(on && 'es-elegida')} onClick={() => { sfx('tap'); setPick(o.id); }}>
                <span className="des-i-cab"><b>{I.name}</b>{cur?.id === o.id && <Tag tone="team">En marcha</Tag>}</span><span>{I.text}</span>
                <span className="u-bien">{I.gains}</span><span className="u-2">{I.loses}</span>
                <span className="des-i-num"><span>Si sale bien <b className="u-dato">{seg(o.upside)}</b></span><span>Sale mal <b>{enDe(o.risk)}</b></span><span>Cuesta <b className="u-dato">{dinero(o.costM)}</b></span><span>Lleva <b className="u-dato">{num(o.weeks)}</b> semanas</span></span>
              </button></li>); })}</ul>
            {pick && opt && pick !== cur?.id && <Seal id={`concepto-${Y}-${pick}`} label={`Precintar: ${IDEA[pick].name.toLowerCase()}`} note={cur ? `Cambiar ahora cuesta ${dinero(opt.costM)} y tira parte de lo aprendido.` : `Cuesta ${dinero(opt.costM)}. Cambiar de idea después sale mucho más caro.`} onSeal={() => { if (run((a, x) => a.chooseConcept(x, pick), { ok: `El ${Y} ya tiene concepto: ${IDEA[pick].name.toLowerCase()}` }).ok) setPick(null); }} />}
          </>}
        </Panel>
      </Columns>
    </>
  );
}
