/** Finanzas: ¿llego a fin de año y dentro del tope? */
import { navigate } from '@app/router';
import { useGame } from '@app/store';
import { dinero } from '@core/util/format';
import { EmptyState, Screen, Tabs } from '@ui/kit';
import './finanzas.css';
import { mio, plural } from '../clasificacion/comun';
import { flujo, tope } from './cuentas';
import { Caja } from './Caja';
import { Presupuesto } from './Presupuesto';
import { Plata } from './Plata';
import { Libro } from './Libro';

type Tab = 'caja' | 'presupuesto' | 'plata' | 'libro';
export default function Finanzas({ param = '' }: { param?: string }) {
  const s = useGame(), t = mio(s), [head, cat] = param.split('-'), tab: Tab = head === 'presupuesto' || head === 'plata' || head === 'libro' ? head : 'caja';
  if (s.manager.unemployed || !s.biz) return <Screen title="Finanzas"><EmptyState icon="finanzas" title="No tenés cuentas que cuidar">Cuando dirijas un equipo, vas a ver su caja y su tope de gastos acá.</EmptyState></Screen>;
  const m = t.finance.months, last = m[m.length - 1], avg = m.slice(-3).reduce((a, x) => a + x.inM - x.outM, 0) / Math.max(1, Math.min(3, m.length)), f = flujo(s), x = tope(s);
  const caja = t.finance.cashM, seca = f.meses.slice(f.hoy).findIndex((y) => y.cashM < 0 && y.ym.startsWith(String(s.year)));
  const lead = caja < 0 ? `Vivís del descubierto: ${dinero(-caja)}. Hay que conseguir plata o frenar gastos antes de que el banco corte.` : seca >= 0 ? `En ${plural(seca + 1, 'mes', 'meses')} te quedás sin plata si no cambia nada.` : x.free < 0 ? `La plata alcanza, pero el gasto se pasa del tope por ${dinero(-x.free)}.`
    : `Hay ${dinero(t.finance.cashM)} en la caja.${last ? ` En los últimos meses ${avg >= 0 ? 'entraron' : 'se fueron'} ${dinero(Math.abs(avg))} ${avg >= 0 ? 'más de lo que salió' : 'más de lo que entró'}, por mes.` : ''}`;
  const titulo = tab === 'presupuesto' ? 'En qué se va el año' : tab === 'plata' ? 'De dónde puede salir más plata' : tab === 'libro' ? 'Todo lo que entró y salió' : caja < 0 ? 'La caja está en rojo' : seca >= 0 ? 'Así no llegás a fin de año' : x.free < 0 ? 'Te pasás del tope de gastos' : 'Las cuentas cierran';
  return (
    <Screen className="fin" title={titulo} lead={lead} tabs={<Tabs<Tab> label="Qué mirar" value={tab} onChange={(k) => navigate('finanzas', k === 'caja' ? undefined : k, { replace: true })} options={[{ value: 'caja', label: 'Caja y tope' }, { value: 'presupuesto', label: 'Presupuesto' }, { value: 'plata', label: 'Conseguir plata' }, { value: 'libro', label: 'Libro' }]} />}>
      {tab === 'caja' && <Caja s={s} />}{tab === 'presupuesto' && <Presupuesto s={s} />}{tab === 'plata' && <Plata s={s} />}{tab === 'libro' && <Libro s={s} cat={cat} />}
    </Screen>
  );
}
