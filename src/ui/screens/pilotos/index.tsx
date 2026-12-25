/** Pilotos: ¿qué necesita cada uno de mí? */
import type { Driver } from '@core/types';
import { useGame } from '@app/store';
import { navigate } from '@app/router';
import { Button, EmptyState, HelmetAvatar, Screen, Tabs, TeamCell } from '@ui/kit';
import './pilotos.css';
import { FichaPiloto } from '../mercado/Ficha';
import { nombre, seatOf } from './gente';
import { necesita, tranquilo } from './necesita';
import { Duelo } from './Duelo';
import { Ficha } from './Piloto';
import { Reglas } from './Reglas';

export default function Pilotos({ param }: { param?: string }) {
  const s = useGame(), t = s.teams[s.playerTeam]!, [a, b] = t.drivers.map((x) => (x ? s.drivers[x] : undefined)), res = t.reserve ? s.drivers[t.reserve] : undefined, propios = [a, b, res].filter((d): d is Driver => !!d);
  const otro = param && param !== 'reglas' ? s.drivers[param] : undefined;
  if (otro && !propios.includes(otro)) {
    const seat = seatOf(s, otro.id), mio = otro.contract?.team === t.id || t.academy.includes(otro.id);
    return <Screen className="pil" title={nombre(otro)} actions={<><Button kind="ghost" icon="atras" onClick={() => navigate('pilotos')}>Tus pilotos</Button>{mio && <Button icon="academia" onClick={() => navigate('academia', otro.id)}>Ver su plan de carrera</Button>}</>}><div className="pil-ajeno"><FichaPiloto s={s} d={otro} />{seat && <TeamCell id={seat.team.id} />}</div></Screen>;
  }
  const urg = propios.flatMap((d) => necesita(s, d).map((n) => ({ d, n }))).sort((x, y) => y.n.w - x.n.w), top = urg[0], seg = urg.find((x) => x.d !== top?.d && x.n.w >= 30) ?? urg.find((x) => x !== top && x.n.w >= 50);
  const sel = propios.find((d) => d.id === param) ?? top?.d ?? a ?? b, tab = param === 'reglas' ? 'reglas' : 'pilotos';
  const falta = (d?: Driver): boolean => !!d && necesita(s, d).some((n) => n.id === 'contrato'), ambos = top?.n.id === 'contrato' && falta(a) && falta(b);
  const hueco = propios.length > 0 && (!a || !b);
  const title = tab === 'reglas' ? 'Las reglas entre compañeros' : !propios.length ? 'No tenés pilotos' : hueco ? 'Te falta un piloto' : ambos ? `Ni ${a!.last} ni ${b!.last} saben si siguen` : top && top.n.w >= 30 ? top.n.titular : 'Tus pilotos están tranquilos';
  const lead = tab === 'reglas' ? (t.houseRules ? undefined : 'Escribirlas ahora es gratis. Discutirlas con la carrera en marcha, no.') : hueco ? `Con una butaca vacía sale un solo auto. ${res ? `${res.last} es la reserva: fijate si puede correr.` : 'Tampoco tenés reserva.'}` : top && top.n.w >= 30 ? `${top.n.d}${seg && seg.d !== top.d && !ambos ? ` ${seg.n.titular}.` : ''}` : a || b ? 'Ninguno pide nada hoy. Es buen momento para hablar de lo que viene.' : undefined;
  return (
    <Screen className="pil" title={title} lead={lead} tabs={<Tabs label="Pilotos" value={tab} onChange={(v) => navigate('pilotos', v === 'reglas' ? 'reglas' : undefined)} options={[{ value: 'pilotos', label: 'Los pilotos' }, { value: 'reglas', label: 'Reglas entre compañeros', badge: t.houseRules ? undefined : 1 }]} />}>
      {tab === 'reglas' ? <Reglas key={t.houseRules?.signedOn ?? 'sin'} s={s} /> : !sel ? <EmptyState icon="casco" title="Las dos butacas están vacías" action={<Button kind="primary" onClick={() => navigate('mercado', 'pilotos')}>Buscar pilotos</Button>}>Sin titulares no hay carrera.</EmptyState> : <>
        <Duelo s={s} a={a} b={b} sel={sel.id} />
        {res && <button type="button" className={`pil-res${sel === res ? ' es-elegido' : ''}`} aria-pressed={sel === res} onClick={() => navigate('pilotos', res.id)}><HelmetAvatar colors={res.helmet} seed={res.id} number={res.number} size={30} /><span><b>{nombre(res)}</b> es la reserva</span><small>{necesita(s, res)[0]?.t ?? tranquilo(res)}</small></button>}
        <Ficha key={sel.id} s={s} d={sel} />
      </>}
    </Screen>
  );
}
