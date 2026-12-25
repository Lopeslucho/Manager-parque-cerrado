/** Cuaderno del jefe: tu puntería como decisor y el libro de lo que prometiste. */
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { Screen, Tabs } from '@ui/kit';
import './cuaderno.css';
import { plural } from '../clasificacion/comun';
import { Decisiones } from './Decisiones';
import { Promesas } from './Promesas';

export default function Cuaderno({ param = '' }: { param?: string }) {
  const s = useGame(), com = s.commitments.some((c) => c.id === param), tab = param === 'promesas' || com ? 'promesas' : 'decisiones', open = s.commitments.filter((c) => c.status === 'open').length, dec = s.decisions.some((d) => d.id === param) ? param : undefined;
  return (
    <Screen className="cua" title="Cuaderno" lead={tab === 'promesas' ? 'Todo lo que le prometiste a alguien, con fecha. La otra parte también lleva la cuenta.' : 'Cada vez que decidís algo grande queda anotado qué esperabas. Acá se ve si acertaste.'} tabs={<Tabs label="Qué mirar" value={tab} onChange={(k) => navigate('cuaderno', k === 'promesas' ? 'promesas' : undefined, { replace: true })} options={[{ value: 'decisiones', label: 'Tu puntería' }, { value: 'promesas', label: open ? `Promesas (${plural(open, 'abierta', 'abiertas')})` : 'Promesas' }]} />}>
      {tab === 'promesas' ? <Promesas s={s} focus={param} /> : <Decisiones key={dec} s={s} focus={dec} />}
    </Screen>
  );
}
