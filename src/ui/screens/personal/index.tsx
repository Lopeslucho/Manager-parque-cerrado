/** Personal: ¿qué área está floja y a quién podés perder? */
import type { StaffRole } from '@core/types';
import { useGame } from '@app/store';
import { navigate } from '@app/router';
import { cx, Modal, Panel, Screen, useCompact } from '@ui/kit';
import './personal.css';
import { FichaStaff } from '../mercado/Ficha';
import { ROL } from '../pilotos/gente';
import { area, cupo, EL, puestos, temas } from './datos';
import { Organigrama } from './Organigrama';
import { Persona, Vacante } from './Persona';
import { Vence } from './Vence';
import { Adentro } from './Adentro';

export default function Personal({ param }: { param?: string }) {
  const s = useGame(), compact = useCompact(), t = s.teams[s.playerTeam]!, x = param ? s.staff[param] : undefined, go = (id: string): void => navigate('personal', id);
  if (x && x.team !== t.id) return <Screen title={x.name} lead={`${ROL[x.role]}${x.team ? ` en ${s.teams[x.team]?.name}` : ', sin equipo'}.`}><div className="per-ajeno"><FichaStaff s={s} p={x} /></div></Screen>;
  const hay = puestos(s), l = temas(s), orden = hay.map((r) => ({ r, k: area(s, r).rank })).sort((a, b) => b.k - a.k), flojo = orden[0]!, fuerte = orden[orden.length - 1]!, de = (r: StaffRole): string => t.staff.find((i) => s.staff[i]?.role === r) ?? r;
  const rol = param && ROL[param as StaffRole] ? (param as StaffRole) : null, sel = x?.id ?? (rol ? (t.staff.filter((i) => s.staff[i]?.role === rol).length < cupo(rol) ? rol : de(rol)) : (l[0]?.sel ?? de(flojo.r))), p = s.staff[sel], vac = !p && ROL[sel as StaffRole] ? (sel as StaffRole) : null;
  const ficha = p ? <Persona key={p.id} s={s} p={p} /> : vac ? <Vacante key={vac} s={s} r={vac} /> : null;
  const top = l[0], title = top && top.w >= 60 ? top.t : flojo.k >= 7 ? `Lo más flojo es ${EL[flojo.r]}: ${flojo.k}.º de ${s.teamOrder.length}` : 'Tenés un plantel sólido en todas las áreas';
  const lead = top && top.w >= 60 ? `${top.d}${l.length > 1 ? ` Hay ${l.length - 1 === 1 ? 'un tema más' : `${l.length - 1} temas más`} con tu gente.` : ''}` : `Lo más fuerte, ${EL[fuerte.r]}: ${fuerte.k}.º. Cambiar a alguien con contrato lleva de seis meses a un año: lo de ${s.year + 1} se arma ahora.`;
  return (
    <Screen className="per" title={title} lead={lead}>
      {l.length > 1 && <ul className="per-temas">{l.slice(0, 4).map((q) => <li key={q.sel + q.t}><button type="button" className={cx(q.tone && `es-${q.tone}`)} onClick={() => go(q.sel)}><b>{q.t}</b><span>{q.d}</span></button></li>)}</ul>}
      <div className="per-tablero"><Panel strong title="Quién sostiene qué"><Organigrama s={s} sel={sel} onPick={go} /></Panel>{!compact && <aside>{ficha}</aside>}</div>
      <Vence s={s} sel={sel} onPick={go} />
      <Adentro s={s} />
      {compact && <Modal open={!!param && !!ficha} onClose={() => navigate('personal')} label={p?.name ?? 'Puesto'}>{ficha}</Modal>}
    </Screen>
  );
}
