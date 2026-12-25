/** Clasificación: ¿cómo viene el campeonato y qué te estás jugando? */
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { query } from '@app/api';
import { dinero } from '@core/util/format';
import { Screen, Tabs } from '@ui/kit';
import './clasificacion.css';
import { mio, plural, raced } from './comun';
import { EnJuego, Equipos } from './Equipos';
import { Pilotos } from './Pilotos';
import { Companeros } from './Companeros';
import { Fechas } from './Fechas';
import { Carrera } from './Carrera';

type Tab = 'equipos' | 'pilotos' | 'companeros' | 'fechas';
export default function Clasificacion({ param }: { param?: string }) {
  const s = useGame(), round = param && /^\d+$/.test(param) ? s.season.rounds.find((r) => r.round === Number(param) && r.results.RACE) : undefined; if (round) return <Carrera key={round.round} s={s} r={round} />;
  const tab: Tab = param === 'pilotos' || param === 'companeros' || param === 'fechas' ? param : 'equipos', me = mio(s), rows = s.season.teams, r = rows.find((x) => x.id === me.id), up = r && rows[r.pos - 2], down = r && rows[r.pos], prize = query('prizeEstimate', (a) => a.prizeEstimate(s), []);
  const lead = !r || !raced(s).length ? `Todavía no se corrió. El directorio espera terminar ${me.board.targetPos}.º o mejor.` : r.pos === 1 ? `Tenés ${plural(r.points, 'punto', 'puntos')}${down ? `, ${r.points - down.points} más que ${s.teams[down.id]!.name}` : ''}.`
    : `${tab === 'equipos' ? 'Sumás' : `En constructores estás ${r.pos}.º, con`} ${plural(r.points, 'punto', 'puntos')}. ${up ? `${s.teams[up.id]!.name} está a ${up.points - r.points}` : ''}${up && prize.length ? ` y pasarlo vale ${dinero((prize[r.pos - 2]?.amountM ?? 0) - (prize[r.pos - 1]?.amountM ?? 0))}` : ''}.`;
  const titulo = !r || !raced(s).length ? 'La temporada está por empezar' : tab === 'pilotos' ? 'El campeonato de pilotos' : tab === 'companeros' ? 'La pelea adentro de cada equipo' : tab === 'fechas' ? 'El año, carrera por carrera' : r.pos === 1 ? 'Sos líder de constructores' : `Vas ${r.pos}.º en constructores`;
  return (
    <Screen className="cla" title={titulo} lead={lead} tabs={<Tabs<Tab> label="Qué campeonato" value={tab} onChange={(t) => navigate('clasificacion', t === 'equipos' ? undefined : t, { replace: true })} options={[{ value: 'equipos', label: 'Constructores' }, { value: 'pilotos', label: 'Pilotos' }, { value: 'companeros', label: 'Compañeros' }, { value: 'fechas', label: 'Fecha por fecha' }]} />}>
      {tab === 'equipos' && <><Equipos s={s} /><EnJuego s={s} /></>}{tab === 'pilotos' && <Pilotos s={s} />}{tab === 'companeros' && <Companeros s={s} />}{tab === 'fechas' && <Fechas s={s} />}
    </Screen>
  );
}
