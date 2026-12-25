/** Por dónde empezar: las tres piezas que más tiempo dan con lo que hoy está libre. */
import { useMemo } from 'react';
import type { GameState } from '@core/types';
import { addDays } from '@core/util/dates';
import { dinero, num } from '@core/util/format';
import { query } from '@app/api';
import { navigate } from '@app/router';
import { Button, Icono, Panel } from '@ui/kit';
import { activeProjects, band, byZone, enDe, gpShort, lista, mine, PACE, PART, PARTS, preview, roundFor, seg, upcoming } from '../auto/comun';
import { budget } from './Cupo';

export function Ideas({ s }: { s: GameState }) {
  const t = mine(s), w = query('workforce', (a) => a.workforce(s), null), b = budget(s), free = Math.max(0, w?.free ?? 0), pool = Math.floor(b?.idleWeek ?? 0), e = Math.min(60, free), r = Math.max(1, Math.min(45, pool));
  const list = useMemo(() => {
    if (free < 4) return [];
    const busy = new Set(activeProjects(t).filter((p) => p.forYear === s.year && p.stage !== 'manufacture').map((p) => p.type));
    return PARTS.filter((p) => !busy.has(p)).flatMap((ty) => (['major', 'minor'] as const).flatMap((ambition) => {
      const v = preview(s, { type: ty, forYear: s.year, focus: 'balanced', ambition, atrPerWeek: ty === 'gearbox' ? 0 : r, engineers: e, rush: false, legalityRisk: 0 }), gp = v && roundFor(s, addDays(s.date, v.days)); if (!v || !gp || v.lapGainS < 0.004) return [];
      const quedan = upcoming(s).filter((x) => x.round >= gp.round).length; return [{ ty, ambition, v, gp, quedan, rinde: v.lapGainS * v.confidence * quedan }];
    }).sort((x, y) => y.rinde - x.rinde).slice(0, 1)).sort((x, y) => y.rinde - x.rinde).slice(0, 3);
  }, [s, s.date, free, pool, t.projects.length]);
  if (!list.length) return <Panel title="Por dónde empezar"><p className="u-2">{free < 4 ? 'No queda gente libre: para abrir otro proyecto hay que sacarla de alguno.' : `Ninguna pieza nueva llega a correr este año. Lo que hagas ahora sirve para el auto ${s.year + 1}.`}</p><div><Button onClick={() => navigate('desarrollo', 'proximo')}>Ver el auto {s.year + 1}</Button></div></Panel>;
  const max = Math.max(...list.map((x) => band(x.v.lapGainS, x.ambition, x.v.confidence)[1]));
  return (
    <Panel title="Por dónde empezar" note={`Lo que más suma de acá a fin de año. Cada una, con ${num(e)} ingenieros y ${num(r)} corridas por semana.`} actions={<Button size="s" kind="ghost" onClick={() => navigate('desarrollo', 'nuevo')}>Comparar las ocho piezas</Button>}>
      <ul className="des-piezas">{list.map(({ ty, ambition, v, gp, quedan }, i) => { const [lo, hi] = band(v.lapGainS, ambition, v.confidence), z = byZone(s, v.expected).filter((x) => x.s > 0).slice(0, 2); return (
        <li key={ty}><header><Icono n={PART[ty].icon} size={22} /><h3>{PART[ty].name}</h3></header><b className="u-dato">{seg(v.lapGainS)}</b><small>por vuelta{z.length > 0 && `, sobre todo en ${lista(z.map((x) => PACE[x.key].name.toLowerCase()))}`}</small>
          <span className="des-i-via" aria-hidden><i style={{ left: `${(Math.max(0, lo) / max) * 100}%`, width: `${((hi - Math.max(0, lo)) / max) * 100}%` }} /><em style={{ left: `${(v.lapGainS / max) * 100}%` }} /></span>
          <p>{ambition === 'major' ? 'Paquete mayor' : 'Retoque'}: estrena en <b>{gpShort(gp)}</b> y rinde en {quedan === 1 ? 'una carrera' : `${quedan} carreras`}. Cuesta {dinero(v.costM)} y funciona {enDe(v.confidence)}{Math.round(v.confidence * 10) < 10 ? ' veces' : ''}.</p>
          <Button kind={i ? 'secondary' : 'primary'} onClick={() => navigate('desarrollo', `nuevo-${ty}`)}>Diseñar {PART[ty].the}</Button></li>); })}</ul>
    </Panel>
  );
}
