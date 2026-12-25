/** Historia: ¿qué lugar vas a ocupar vos? Setenta y tantos años de campeones, los récords que se pueden romper y tu propio camino. */
import { HISTORY } from '@core/data';
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { Screen, Tabs } from '@ui/kit';
import './historia.css';
import { Campeones } from './Campeones';
import { Carrera } from './Carrera';
import { Records } from './Records';

type Tab = 'campeones' | 'records' | 'vos';
export default function Historia({ param = '' }: { param?: string }) {
  const s = useGame(), year = /^\d{4}$/.test(param) ? Number(param) : undefined, tab: Tab = param === 'records' ? 'records' : param === 'vos' ? 'vos' : 'campeones', n = HISTORY.seasons.length + s.archive.filter((a) => a.year > 2025).length;
  return (
    <Screen className="his" title="Historia" lead={tab === 'records' ? 'Todo lo que pasó desde 1950 más lo que está pasando ahora. Los que siguen corriendo van en blanco.' : tab === 'vos' ? 'Lo que hiciste, lo que aprendiste y lo que se va a contar de vos.' : `${n} campeonatos y ${new Set(HISTORY.seasons.map((x) => x.driverChampion.name)).size} campeones reales. ${s.archive.length ? 'Los últimos ya son de tu partida.' : 'El próximo se escribe en tu partida.'}`} tabs={<Tabs<Tab> label="Qué mirar" value={tab} onChange={(k) => navigate('historia', k === 'campeones' ? undefined : k, { replace: true })} options={[{ value: 'campeones', label: 'Los campeones' }, { value: 'records', label: 'Récords' }, { value: 'vos', label: 'Tu lugar' }]} />}>
      {tab === 'records' ? <Records s={s} /> : tab === 'vos' ? <Carrera s={s} /> : <Campeones s={s} year={year} />}
    </Screen>
  );
}
