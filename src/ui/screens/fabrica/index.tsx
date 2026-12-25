/** Fábrica: ¿llego a la próxima carrera con repuestos? y ¿en qué obra pongo la plata? */
import type { FacilityKey } from '@core/types';
import { useGame } from '@app/store';
import { navigate } from '@app/router';
import { fechaCorta } from '@core/util/dates';
import { Panel, Screen, Tabs } from '@ui/kit';
import './fabrica.css';
import { gpShort, lastName, mine, PART, upcoming } from '../auto/comun';
import { OBRA, OBRAS, PESO, puesto, stock } from './taller';
import { Stock } from './Stock';
import { Encargo, Unidades } from './Encargo';
import { freno, Marcha, tandas } from './Marcha';
import { Obras } from './Obras';

export default function Fabrica({ param }: { param?: string }) {
  const s = useGame(), t = mine(s), obra = OBRAS.includes(param as FacilityKey) ? (param as FacilityKey) : null, tab = obra || param === 'obras' ? 'obras' : 'taller';
  const tabs = <Tabs label="Fábrica" value={tab} onChange={(v) => navigate('fabrica', v === 'obras' ? 'obras' : undefined)} options={[{ value: 'taller', label: 'Taller' }, { value: 'obras', label: 'Instalaciones' }]} />;
  if (tab === 'obras') {
    const flojo = [...OBRAS].filter((k) => !t.facilities[k].upgrading && t.facilities[k].level < 10).sort((a, b) => puesto(s, b) - puesto(s, a) || t.facilities[a].level - t.facilities[b].level)[0] ?? 'windTunnel', en = OBRAS.filter((k) => t.facilities[k].upgrading), p = puesto(s, flojo);
    return <Screen className="fab" title={p > 4 ? `Lo más flojo es ${OBRA[flojo].the}` : 'Tenés instalaciones de punta'} lead={en.length ? `${en.length === 1 ? 'Hay una obra en marcha' : 'Hay dos obras en marcha'}: ${en.map((k) => `${OBRA[k].n.toLowerCase()}, hasta el ${fechaCorta(t.facilities[k].upgrading!.doneOn)}`).join('; ')}.` : 'No hay obras en marcha. Los edificios no cuentan para el tope de gastos; las máquinas, de a poco.'} tabs={tabs}><Obras key={obra ?? flojo} s={s} sel={obra ?? flojo} onPick={(k) => navigate('fabrica', k)} /></Screen>;
  }
  const rows = stock(s), malos = rows.filter((r) => PESO[r.tono] >= 2).sort((a, b) => PESO[b.tono] - PESO[a.tono]), gast = rows.filter((r) => r.cambiar.length), sel = rows.find((r) => r.type === param) ?? gast.find((r) => r.box.length) ?? malos[0] ?? rows.find((r) => r.tono === 'justo') ?? rows[0]!, next = upcoming(s)[0], para = next ? ` para ${gpShort(next)}` : '', l = tandas(s).filter((x) => !x.plan), f = freno(s), nuevas = rows.filter((r) => r.sinMontar).length;
  const g0 = gast[0], title = gast.length > 1 ? `Hay ${gast.length} piezas para cambiar antes de ${next ? gpShort(next) : 'correr'}` : g0 ? `Hay que cambiar ${PART[g0.type].the}${g0.cambiar.length === 1 ? ` de ${lastName(s, t.drivers[g0.cambiar[0]!])}` : ''}` : malos.length === 1 ? `No hay repuesto de ${PART[malos[0]!.type].name.toLowerCase()}${para}` : malos.length ? `Faltan repuestos de ${malos.length} piezas${para}` : `Estás cubierto${para}`;
  return (
    <Screen className="fab" title={title} lead={`${l.length ? `Hay ${l.length === 1 ? 'una tanda' : `${l.length} tandas`} en producción; lo próximo sale el ${fechaCorta(l[0]!.on)}.` : 'No hay nada en producción.'}${f.tone ? ` ${f.t}.` : ''}${nuevas ? ` Hay ${nuevas === 1 ? 'una pieza nueva' : `${nuevas} piezas nuevas`} sin montar.` : ''}`} tabs={tabs}>
      <div className="fab-taller"><div className="fab-lado"><Panel title="El depósito"><Stock s={s} rows={rows} sel={sel.type} onPick={(x) => navigate('fabrica', x)} /></Panel><Marcha s={s} /></div><div className="fab-lado" key={sel.type}><Encargo s={s} r={sel} /><Unidades s={s} r={sel} /></div></div>
    </Screen>
  );
}
