/** Desarrollo: ¿en qué gasto las horas de túnel y la gente? */
import { useGame } from '@app/store';
import { navigate } from '@app/router';
import { fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { Button, Screen, Tabs } from '@ui/kit';
import './desarrollo.css';
import { activeProjects, gpShort, isPart, mine, PART, roundFor } from '../auto/comun';
import { budget, Tunnel } from './Cupo';
import { Timeline } from './Linea';
import { ProjectPanel } from './Proyecto';
import { Designer } from './Nuevo';
import { NextCar } from './Proximo';
import { Ideas } from './Ideas';

export default function Desarrollo({ param }: { param?: string }) {
  const s = useGame(), t = mine(s), next = param === 'proximo';
  if (param === 'nuevo' || param?.startsWith('nuevo-')) { const k = param.slice(6); return <Screen className="des" title="Proyecto nuevo" actions={<Button kind="ghost" icon="atras" onClick={() => navigate('desarrollo')}>Volver</Button>}><Designer key={k} s={s} start={isPart(k) ? k : undefined} /></Screen>; }
  const list = [...activeProjects(t)].sort((a, b) => (a.eta < b.eta ? -1 : 1)), sel = t.projects.find((p) => p.id === param) ?? list[0], b = budget(s);
  const soon = list.find((p) => p.forYear === s.year), r = soon ? roundFor(s, soon.eta) : null, stuck = list.filter((p) => p.blocked && p.blocked !== 'shutdown');
  const vence = !!b && b.idle > b.v.runs.total * 0.12, title = next ? `El ${s.year + 1} se lleva el ${num(t.nextCar.focusPct)} % del trabajo` : stuck.length ? (stuck.length === 1 ? 'Hay un proyecto frenado' : `Hay ${stuck.length} proyectos frenados`) : vence ? `Se vencen ${num(b.idle)} corridas de túnel` : soon ? (r ? `Lo próximo llega en ${gpShort(r)}` : 'Lo próximo ya no llega este año') : 'No hay nada en marcha';
  const lead = next ? (t.nextCar.concept ? `Ya elegiste con qué idea se hace. Cuanto más sepas antes de diciembre, mejor arranca.` : s.date.slice(5) >= '07-01' ? 'Falta elegir con qué idea se hace: cambiarla después sale mucho más caro.' : 'La idea se elige desde julio. Hasta entonces, lo que decidís es el reparto.')
    : stuck.length ? `${stuck.length === 1 ? `Es ${PART[stuck[0]!.type].the}` : 'Miralos abajo'}: cada semana así es una semana perdida.`
      : vence ? `Son del período que cierra el ${fechaCorta(b.v.to)} y nadie las tiene asignadas. ${soon && r ? `Lo próximo que llega es ${PART[soon.type].the}, para ${gpShort(r)}.` : 'Los rivales sí están trabajando.'}`
        : soon ? `Es ${PART[soon.type].the}. ${list.length > 1 ? `Hay ${list.length} proyectos abiertos.` : 'Es el único proyecto abierto.'}` : 'Los rivales sí están trabajando.';
  return (
    <Screen className="des" title={title} lead={lead} actions={!next && <Button kind={!list.length || vence ? 'secondary' : 'primary'} icon="sumar" onClick={() => navigate('desarrollo', 'nuevo')}>Proyecto nuevo</Button>}
      tabs={<Tabs label="Qué auto" value={next ? 'next' : 'now'} onChange={(x) => navigate('desarrollo', x === 'next' ? 'proximo' : undefined, { replace: true })} options={[{ value: 'now', label: 'Este año' }, { value: 'next', label: `Auto ${s.year + 1}` }]} />}>
      {next ? <NextCar s={s} /> : <>
        <Tunnel s={s} />
        {list.length ? <Timeline s={s} projects={list} sel={sel?.id} onPick={(id) => navigate('desarrollo', id, { replace: true })} /> : <Ideas s={s} />}
        {sel && <ProjectPanel key={sel.id} s={s} p={sel} />}
        {list.length > 0 && vence && <Ideas s={s} />}
      </>}
    </Screen>
  );
}
