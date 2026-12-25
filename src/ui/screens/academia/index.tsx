/** Academia: ¿quién de los tuyos puede llegar a la F1 y qué paso le toca ahora? */
import { useGame } from '@app/store';
import { navigate } from '@app/router';
import { Button, EmptyState, Modal, Panel, Screen, Segmented, useCompact } from '@ui/kit';
import './academia.css';
import { ask, plantel } from '../pilotos/gente';
import { area } from '../personal/datos';
import { escalon, juveniles, META, oa, total, puntos } from './datos';
import { Camino, Escalera } from './Escalera';
import { Juvenil } from './Juvenil';
import { Busca } from './Busca';

export default function Academia({ param }: { param?: string }) {
  const s = useGame(), compact = useCompact(), t = s.teams[s.playerTeam]!, l = juveniles(s).sort((a, b) => total(s, b) - total(s, a) || (a.birth < b.birth ? 1 : -1)), cupo = ask<number>('academySlots', 4, t), libres = cupo - t.academy.length, faltan = ask<number>('rookieFP1Pending', 0, s, t.id), quedan = s.season.rounds.filter((r) => r.status === 'future').length, dir = plantel(s, t, 'academyDirector')[0];
  const cerca = l.filter((d) => d.contract?.role !== 'reserve'), top = cerca[0], d = l.find((x) => x.id === param) ?? top ?? l[0], go = (id: string): void => navigate('academia', id), ver = param === 'buscar' ? 'buscar' : 'nuestros';
  const title = ver === 'buscar' ? (libres > 0 ? (libres === 1 ? 'Hay lugar para uno más' : `Hay lugar para ${libres} más`) : 'La academia está completa') : !l.length ? 'No tenés a nadie en camino' : faltan > 0 && !quedan ? 'El año cerró sin cumplir con los novatos' : faltan > 0 && quedan <= faltan + 2 ? `${faltan === 1 ? 'Falta una práctica' : `Faltan ${faltan} prácticas`} con novato y ${quedan === 1 ? 'queda una carrera' : `quedan ${quedan} carreras`}` : top && escalon(s, top) === 'listo' ? `${top.last} ya está list${oa(top)} para la F1` : top && puntos(s, top) > 0 ? (total(s, top) >= META ? `${top.last} termina el año con superlicencia, si aguanta` : `A ${top.last} le faltan ${Math.ceil(META - puntos(s, top))} puntos para la F1`) : 'El relevo todavía está lejos';
  const lead = `${t.academy.length} de ${cupo} lugares ocupados.${dir ? ` La dirige ${dir.name}, ${area(s, 'academyDirector').rank}.º de la parrilla en lo suyo.` : ' No tiene quien la dirija.'}${s.regs.mandatoryRookieFP1 ? ` ${faltan ? `${faltan === 1 ? 'Falta 1' : `Faltan ${faltan}`} de las ${s.regs.mandatoryRookieFP1} prácticas con novato que pide el reglamento.` : 'Las prácticas con novato del año están cumplidas.'}` : ''}`;
  return (
    <Screen className="aca" title={title} lead={lead} actions={<Segmented label="Academia" value={ver} onChange={(v) => navigate('academia', v === 'buscar' ? 'buscar' : undefined)} options={[{ value: 'nuestros', label: 'Los nuestros' }, { value: 'buscar', label: 'Buscar talento' }]} />}>
      {ver === 'buscar' ? <Busca s={s} libres={libres} /> : !l.length ? <EmptyState icon="academia" title="La academia está vacía" action={<Button kind="primary" onClick={() => navigate('academia', 'buscar')}>Buscar talento</Button>}>Un juvenil tarda entre tres y cinco años en llegar a la F1. El que fichás hoy es la butaca de {s.year + 4}.</EmptyState> : <>
        <Panel strong title="La escalera"><Escalera s={s} l={l} sel={d?.id} onPick={go} /></Panel>
        <div className="aca-tablero"><Panel title="El plan de cada uno"><Camino s={s} l={l} sel={d?.id} onPick={go} />{libres > 0 && <div className="aca-libre"><p><b>{libres === 1 ? 'Queda un lugar libre.' : `Quedan ${libres} lugares libres.`}</b> El que fiches hoy es la butaca de {s.year + 4}.</p><Button onClick={() => navigate('academia', 'buscar')}>Buscar talento</Button></div>}</Panel>{!compact && d && <Juvenil key={d.id} s={s} d={d} />}</div>
      </>}
      {compact && d && <Modal open={param === d.id} onClose={() => navigate('academia')} label={d.last}><Juvenil key={d.id} s={s} d={d} /></Modal>}
    </Screen>
  );
}
