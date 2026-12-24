/** Desarrollo: ¿en qué gasto las horas de túnel y la gente? */
import { useGame } from '@app/store';
import { navigate } from '@app/router';
import { fechaCorta } from '@core/util/dates';
import { num } from '@core/util/format';
import { Button, EmptyState, Panel, Screen, Tabs } from '@ui/kit';
import './desarrollo.css';
import { activeProjects, gpShort, isPart, mine, PART, projectTitle, roundFor } from '../auto/comun';
import { budget, Tunnel } from './Cupo';
import { Timeline } from './Linea';
import { ProjectPanel } from './Proyecto';
import { Designer } from './Nuevo';
import { NextCar } from './Proximo';

export default function Desarrollo({ param }: { param?: string }) {
  const s = useGame(), t = mine(s), next = param === 'proximo';
  if (param === 'nuevo' || param?.startsWith('nuevo-')) { const k = param.slice(6); return <Screen className="des" title="Proyecto nuevo" actions={<Button kind="ghost" icon="atras" onClick={() => navigate('desarrollo')}>Volver</Button>}><Designer key={k} s={s} start={isPart(k) ? k : undefined} /></Screen>; }
  const list = [...activeProjects(t)].sort((a, b) => (a.eta < b.eta ? -1 : 1)), sel = t.projects.find((p) => p.id === param) ?? list[0], b = budget(s);
  const soon = list.find((p) => p.forYear === s.year), r = soon ? roundFor(s, soon.eta) : null, stuck = list.filter((p) => p.blocked && p.blocked !== 'shutdown');
  const lead = next ? undefined
    : stuck.length ? `${stuck.length === 1 ? `Hay un proyecto frenado, ${PART[stuck[0]!.type].the},` : `Hay ${stuck.length} proyectos frenados`} y se pierden semanas.`
      : b && b.idle > b.v.runs.total * 0.12 ? `Se te vencen ${num(b.idle)} corridas de túnel el ${fechaCorta(b.v.to)} sin que nadie las use.`
        : soon ? `Lo próximo: ${projectTitle(soon).toLowerCase()}, ${r ? `para ${gpShort(r)}` : 'que ya no llega este año'}.` : 'No hay nada en marcha. Los rivales sí están trabajando.';
  return (
    <Screen className="des" title="Desarrollo" lead={lead} actions={!next && <Button kind="primary" icon="sumar" onClick={() => navigate('desarrollo', 'nuevo')}>Proyecto nuevo</Button>}
      tabs={<Tabs label="Qué auto" value={next ? 'next' : 'now'} onChange={(x) => navigate('desarrollo', x === 'next' ? 'proximo' : undefined, { replace: true })} options={[{ value: 'now', label: 'Este año' }, { value: 'next', label: `Auto ${s.year + 1}` }]} />}>
      {next ? <NextCar s={s} /> : <>
        <Tunnel s={s} />
        {list.length ? <Timeline s={s} projects={list} sel={sel?.id} onPick={(id) => navigate('desarrollo', id, { replace: true })} /> : <Panel title="En marcha"><EmptyState icon="tunel" title="La oficina técnica está libre" action={<Button onClick={() => navigate('desarrollo', 'nuevo')}>Elegir una pieza</Button>}>Un paquete mayor tarda entre dos y cinco meses en llegar al auto.</EmptyState></Panel>}
        {sel && <ProjectPanel key={sel.id} s={s} p={sel} />}
      </>}
    </Screen>
  );
}
