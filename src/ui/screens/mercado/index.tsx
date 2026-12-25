/** Mercado: ¿a quién sumo, por cuánto y antes que quién? */
import type { GameState } from '@core/types';
import { diffDays } from '@core/util/dates';
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { Screen, Tabs } from '@ui/kit';
import { cayo } from './caida';
import { bidFor, contractFor, enDias, flagStr, isRace, negFor, openNegs, retiring } from '../pilotos/gente';
import Butacas, { tablero } from './Butacas';
import { libres } from './Ficha';
import { Personal, Pilotos } from './Listas';
import Mesa from './Mesa';
import Ojeadores from './Ojeadores';
import './mercado.css';

type Tab = 'butacas' | 'mesa' | 'pilotos' | 'personal' | 'ojeadores';
const TABS: Tab[] = ['butacas', 'mesa', 'pilotos', 'personal', 'ojeadores'];
const leer = (s: GameState, param?: string): { tab: Tab; sel?: string; rol?: string } => {
  if (!param) return { tab: openNegs(s).some((n) => !n.replyOn && (n.round > 0 || n.status === 'agreed')) ? 'mesa' : 'butacas' };
  if ((TABS as string[]).includes(param)) return { tab: param as Tab };
  if (param.startsWith('personal:')) return { tab: 'personal', rol: param.slice(9) };
  const id = s.market.negotiations.find((n) => n.id === param)?.target ?? param;
  // recién caída: te quedás en la mesa y ves por qué
  if (negFor(s, id) || cayo(s, id)) return { tab: 'mesa', sel: id };
  return s.drivers[id] ? { tab: 'pilotos', sel: id } : s.staff[id] ? { tab: 'personal', sel: id } : { tab: 'butacas' };
};
/** La situación en una frase: es el título de la pantalla */
function titular(s: GameState): [string, string] {
  const y = s.year + 1, l = openNegs(s), who = (id: string): string => s.drivers[id]?.last ?? s.staff[id]?.name ?? '', ok = l.find((n) => n.status === 'agreed'), toca = l.find((n) => n.status === 'open' && !n.replyOn && n.round > 0), falta = libres(s, y), t = s.teams[s.playerTeam]!;
  const abiertas = tablero(s).filter((r) => r.status !== 'confirmed'), resto = abiertas.filter((r) => r.team !== s.playerTeam).length, plazo = diffDays(s.date, `${s.year}-12-20`);
  const cierre = plazo > 0 && plazo < 200 ? ` El mercado cierra ${enDias(s.date, `${s.year}-12-20`)}.` : '', grid = resto === 1 ? 'En la parrilla queda otra butaca abierta.' : resto ? `En la parrilla quedan otras ${resto} butacas abiertas.` : 'En la parrilla no queda ninguna otra butaca.';
  const ds = t.drivers.map((x) => (x ? s.drivers[x] : undefined)), mios = ds.filter((d) => d && !isRace(contractFor(d, y)) && !d.nextContract), conOferta = mios.find((d) => d && bidFor(s, d.id)), quit = ds.find((d) => d && retiring(s, d.id));
  if (ok) { const f = flagStr(s, `people:agr:${ok.id}`); return [`Hay trato con ${who(ok.target)}: falta tu firma`, `${f ? `Si no firmás, se cae ${enDias(s.date, f)}. ` : ''}${grid}`]; }
  if (toca) return [`${who(toca.target)} te contestó`, `Te toca a vos. ${grid}`];
  if (conOferta) { const b = bidFor(s, conOferta.id)!; return [`${s.teams[b.team]?.name} quiere llevarse a ${conOferta.last}`, `Contesta ${enDias(s.date, b.ends)}. Si no hacés nada, firma con ellos.`]; }
  if (falta >= 2) return [`No tenés a nadie firmado para ${y}`, `${grid}${cierre}`];
  if (falta === 1) return [quit ? `${quit.last} se retira: te falta un piloto para ${y}` : `Te falta un piloto para ${y}`, `${mios[0] && !quit ? `${mios[0].last} termina contrato y todavía no arregló con nadie. ` : ''}${grid}${cierre}`];
  return [`Tenés a los dos para ${y}`, `${grid} Mirar no compromete: ojear ahora achica las dudas para cuando se abra un lugar.`];
}
export default function Mercado({ param }: { param?: string }) {
  const s = useGame(), { tab, sel, rol } = leer(s, param), [title, lead] = titular(s), n = openNegs(s).length;
  return (
    <Screen title={title} lead={lead} className="mer" tabs={
      <Tabs label="Secciones del mercado" value={tab} onChange={(v) => navigate('mercado', v)} options={[{ value: 'butacas', label: `Butacas ${s.year + 1}` }, { value: 'mesa', label: 'La mesa', badge: n || undefined }, { value: 'pilotos', label: 'Pilotos' }, { value: 'personal', label: 'Técnicos' }, { value: 'ojeadores', label: 'Ojeadores' }]} />}>
      {tab === 'butacas' ? <Butacas s={s} /> : tab === 'mesa' ? <Mesa s={s} sel={sel} /> : tab === 'pilotos' ? <Pilotos s={s} sel={sel} /> : tab === 'personal' ? <Personal key={rol} s={s} sel={sel} rol={rol} /> : <Ojeadores s={s} />}
    </Screen>
  );
}
