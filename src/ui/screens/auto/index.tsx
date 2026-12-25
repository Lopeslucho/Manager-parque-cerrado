/** El auto: ¿dónde pierdo tiempo?, qué lleva montado cada piloto y si lo que se estrenó dio lo que prometía. */
import { useEffect, useMemo, useState } from 'react';
import type { GameState, PartType } from '@core/types';
import { num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { run, useGame } from '@app/store';
import { Button, Columns, DriverCell, EmptyState, Facts, FieldStrip, Meter, Notice, Panel, Screen, Segmented, Select, TeamMark, toast } from '@ui/kit';
import './auto.css';
import { CarMap, waiting, type Zone } from './Mapa';
import { Gap, share } from './Brecha';
import { PartPanel } from './Pieza';
import { Upgrades } from './Mejoras';
import { designOf, gpShort, isPart, lastName, lista, mine, mounted, PACE, PART, PARTS, seg, unitOf, upcoming, usable, type PaceKey } from './comun';

/** qué conviene mirar primero: una mejora sin montar, después lo más gastado */
const firstLook = (s: GameState): PartType => {
  const t = mine(s), fresh = PARTS.find((p) => waiting(s, p) > 0);
  return fresh ?? [...PARTS].sort((a, b) => Math.min(mounted(t, 0, a).u?.condition ?? 0, mounted(t, 1, a).u?.condition ?? 0) - Math.min(mounted(t, 0, b).u?.condition ?? 0, mounted(t, 1, b).u?.condition ?? 0))[0]!;
};

/** Material distinto entre compañeros: quién va adelante, hace cuánto y cómo se empareja. */
function Uneven({ s, onSee }: { s: GameState; onSee: (p: PartType) => void }) {
  const t = mine(s), x = t.tech?.asym;
  if (!x) return null;
  const ci = t.drivers.indexOf(x.behind) as 0 | 1, ca = (ci ? 0 : 1) as 0 | 1, rule = t.houseRules?.newParts;
  const fix = x.parts.map((p) => { const want = mounted(t, ca, p).d; return { p, u: t.units.find((u) => u.fittedTo === undefined && u.designId === want?.id && usable(s, t, u)) }; }), missing = fix.filter((f) => !f.u).map((f) => PART[f.p].name.toLowerCase());
  const even = (): void => { let n = 0; for (const f of fix) if (f.u && run((a, st) => a.fitPart(st, ci, f.u!.id), { quiet: n > 0 }).ok) n++; if (n) toast(`${lastName(s, x.behind)} ya tiene el mismo auto`, { tone: 'ok' }); };
  return (
    <Notice tone="warn" action={missing.length ? <Button size="s" onClick={() => navigate('fabrica', fix.find((f) => !f.u)!.p)}>Fabricar lo que falta</Button> : <Button size="s" disabled={!!s.weekend?.parcFerme} why="Rige el parque cerrado" onClick={even}>Emparejar los autos</Button>}>
      <b>{lastName(s, x.ahead)} corre con {seg(x.lapS)} de ventaja sobre {lastName(s, x.behind)}</b>{x.rounds > 0 ? ` desde hace ${x.rounds} ${x.rounds === 1 ? 'fecha' : 'fechas'}` : ''}: {lista(x.parts.map((p) => PART[p].name.toLowerCase()))}.{' '}
      {rule === 'first' ? 'Las reglas internas dicen que estrena el primer piloto.' : rule === 'alternate' ? 'Las reglas internas dicen que se turnan.' : rule === 'ahead' ? 'Las reglas internas dicen que estrena el mejor ubicado.' : `${lastName(s, x.behind)} lo sabe, y no hay reglas firmadas sobre quién estrena.`}{missing.length > 0 && ` No hay otra unidad de ${lista(missing)}.`}{' '}
      <button type="button" className="enlace" onClick={() => onSee(x.parts[0]!)}>Ver la pieza</button>
    </Notice>
  );
}

export default function Auto({ param }: { param?: string }) {
  const s = useGame(), t = mine(s), next = upcoming(s)[0];
  const unit = unitOf(t, param), fromUnit = unit ? designOf(t, unit.designId)?.type : undefined;
  const [first] = useState(() => firstLook(s));
  const zone: Zone = param === 'motor' ? 'motor' : fromUnit ?? (isPart(param) ? param : first);
  const [where, setWhere] = useState<'next' | 'year'>(next ? 'next' : 'year'), [area, setArea] = useState<PaceKey | null>(null), [rivalPick, setRival] = useState<string | null>(null);
  const circuit = where === 'next' ? next?.circuit : undefined;
  const rows = query('paceBreakdown', (a) => a.paceBreakdown(s, circuit), []), rank = query('ranking', (a) => a.ranking(s), []);
  const meR = rank.find((r) => r.team === s.playerTeam), myPos = rank.findIndex((r) => r.team === s.playerTeam) + 1, best = rank.find((r) => r.team !== s.playerTeam);
  const rival = rivalPick && s.teams[rivalPick] ? rivalPick : best?.team ?? s.teamOrder.find((x) => x !== s.playerTeam)!;
  const lit = useMemo(() => (area ? share(s, area) : null), [area, s, t.cars[0].fitted, t.units.length]);
  const pick = (z: Zone): void => { if (z === 'motor') navigate('motor'); else navigate('auto', z, { replace: true }); };
  useEffect(() => { if (param && (fromUnit || isPart(param))) document.querySelector('.aut-pieza')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);

  const worst = rows.map((r) => ({ k: r.key, x: r.teams.find((q) => q.team === rival)?.s ?? 0 })).sort((a, b) => b.x - a.x), diff = (meR?.paceGapS ?? 0) - (rank.find((r) => r.team === rival)?.paceGapS ?? 0), R = s.teams[rival];
  const flaco = worst.filter((w) => w.x > 0.02).slice(0, 2).map((w) => PACE[w.k].name.toLowerCase()), auto = t.chassis || 'auto';
  const title = !rows.length || !R ? (t.chassis ? `El ${t.chassis}` : 'El auto') : diff > 0.02 && flaco[0] ? `El ${auto} pierde en ${flaco[0]}` : myPos === 1 ? `El ${auto} es el auto a batir` : diff < -0.02 ? `El ${auto} es mejor que el de ${R.name}` : `El ${auto} está a la par de ${R.name}`;
  const lead = !rows.length || !R ? undefined : diff > 0.02
    ? `${R.name} te saca ${seg(diff)} por vuelta${where === 'next' && next ? ` para ${gpShort(next)}` : ''} y sos ${myPos}.º en ritmo.${flaco[1] ? ` Después de eso, lo que más pesa es ${flaco[1]}.` : ''}`
    : diff < -0.02 ? `Le sacás ${seg(diff)} por vuelta a ${R.name}.${worst[0] && worst[0].x > 0.02 ? ` Todavía te gana en ${PACE[worst[0].k].name.toLowerCase()}.` : ''}` : `Estás a la par de ${R.name}. La diferencia la hacen los detalles.`;
  const fresh = PARTS.filter((p) => waiting(s, p) > 0);

  if (!t.designs.length) return <Screen title="El auto"><EmptyState icon="auto" title="El auto todavía no está armado" action={<Button onClick={() => navigate('desarrollo')}>Ver el desarrollo</Button>}>Las piezas se montan cuando la fábrica entrega las primeras unidades.</EmptyState></Screen>;
  return (
    <Screen title={title} lead={lead} actions={<Button icon="taller" kind={fresh.length ? 'primary' : 'secondary'} disabled={!!s.weekend?.parcFerme} why="Rige el parque cerrado" onClick={() => run((a, x) => { a.autoFit(x); return { ok: true, value: undefined }; }, { ok: 'Montado lo mejor que hay para la próxima carrera', sound: 'confirm' })}>{fresh.length ? `Montar ${fresh.length === 1 ? PART[fresh[0]!].the : 'todo lo nuevo'}` : 'Montar lo mejor que hay'}</Button>}>
      <div className="aut-tapa">
        <CarMap s={s} sel={zone} lit={lit} onPick={pick} />
        <Uneven s={s} onSee={pick} />
      </div>
      <Columns cols="minmax(0, 1.28fr) minmax(0, 1fr)" gap={44}>
        <Panel strong title="Dónde se va el tiempo" actions={next && <Segmented size="s" label="Circuito" value={where} onChange={setWhere} options={[{ value: 'next', label: gpShort(next) }, { value: 'year', label: 'Media del año' }]} />}>
          {rows.length ? <>
            <div className="aut-contra">
              <span>Contra</span>
              <Select label="Rival para comparar" value={rival} onChange={setRival} options={rank.filter((r) => r.team !== s.playerTeam).map((r) => ({ value: r.team, label: s.teams[r.team]!.name, lead: <TeamMark team={s.teams[r.team]!} size={22} />, sub: r.paceGapS < (meR?.paceGapS ?? 0) ? `${seg((meR?.paceGapS ?? 0) - r.paceGapS)} más rápido` : `${seg(r.paceGapS - (meR?.paceGapS ?? 0))} más lento` }))} />
              {rank.length > 0 && <FieldStrip lowIsGood points={rank.map((r) => ({ id: r.team, v: r.paceGapS, color: s.teams[r.team]!.colors.primary, name: s.teams[r.team]!.name, mine: r.team === s.playerTeam }))} format={(v) => (v < 0.005 ? 'el más rápido' : `a ${seg(v)}`)} right={`${myPos}.º en ritmo`} />}
            </div>
            <Gap s={s} rows={rows} rival={rival} open={area} onOpen={setArea} />
          </> : <EmptyState icon="medidor" title="Falta el análisis de ritmo">El departamento de rendimiento todavía no tiene datos para comparar.</EmptyState>}
        </Panel>
        {zone === 'motor' ? <EnginePeek s={s} /> : <PartPanel s={s} type={zone} focusUnit={unit?.id} />}
      </Columns>
      <Upgrades s={s} />
    </Screen>
  );
}
function EnginePeek({ s }: { s: GameState }) {
  const t = mine(s);
  return <Panel title="Motor" actions={<Button size="s" onClick={() => navigate('motor')}>Ver los elementos</Button>}>{([0, 1] as const).map((c) => { const p = t.cars[c].puPool[t.cars[c].puActive.ICE ?? -1]; return <div key={c}>{t.drivers[c] && <DriverCell id={t.drivers[c]!} />}<Meter label="Vida del motor de combustión" value={p ? (1 - p.wear) * 100 : 0} right={p ? `${num((1 - p.wear) * 100)} %` : 'sin motor'} /><Facts items={[['Elementos montados', Object.keys(t.cars[c].puActive).length]]} /></div>; })}</Panel>;
}
