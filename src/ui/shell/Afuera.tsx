/** Sin equipo no hay auto, ni gente, ni caja: esas pantallas cuentan por qué están cerradas y devuelven al escritorio, donde llegan las propuestas. */
import { navigate } from '@app/router';
import { useSel } from '@app/store';
import { Button, EmptyState, Screen, type IconName } from '@ui/kit';

export const CERRADAS: Record<string, [string, IconName, string, string]> = {
  auto: ['El auto', 'auto', 'El auto quedó en la fábrica', 'Ya no ves la telemetría ni los repuestos. Cómo le va se sigue por la clasificación, como todo el mundo.'],
  desarrollo: ['Desarrollo', 'tunel', 'Los planos no se van con vos', 'Lo que dejaste en marcha lo termina otra persona. En el próximo equipo empezás con lo que haya en su túnel.'],
  fabrica: ['Fábrica', 'fabrica', 'Entregaste la credencial', 'La fábrica sigue sin vos. Las obras que pagaste las va a aprovechar quien te reemplace.'],
  motor: ['Motor', 'motor', 'Sin auto no hay motor que cuidar', 'El motorista y el cupo del próximo equipo se ven el día que firmes.'],
  pilotos: ['Pilotos', 'casco', 'Tus pilotos ya no son tuyos', 'La relación queda: quien se llevó bien con vos se va a acordar cuando le ofrezcas una butaca.'],
  mercado: ['Mercado', 'mercado', 'No tenés butacas para ofrecer', 'Para sentarte a negociar hace falta un equipo atrás. El mercado se sigue moviendo mientras tanto.'],
  personal: ['Personal', 'personal', 'Hoy no dirigís a nadie', 'Tu gente quedó en el equipo. En el próximo vas a poder ir a buscar a quien quieras, si hay con qué pagarle.'],
  academia: ['Academia', 'academia', 'Los juveniles siguen su camino', 'Los que fichaste tienen contrato con el equipo, no con vos.'],
  boxes: ['Boxes', 'gato', 'La cuadrilla para sin vos', 'Los tiempos de cada equipo los volvés a ver cuando tengas una propia.'],
  finde: ['Fin de semana', 'bandera', 'Este fin de semana lo mirás de afuera', 'Las carreras se corren igual y los resultados quedan en la clasificación.'],
  finanzas: ['Finanzas', 'finanzas', 'No tenés cuentas que cuidar', 'Lo que dejaste en la caja es del equipo. Del próximo vas a ver primero esto: cuánto hay y cuánto se puede gastar.'],
  patrocinadores: ['Patrocinadores', 'acuerdo', 'Las marcas firmaron con el equipo', 'Los contratos quedan allá. Cuando tengas otro auto, los lugares libres los vendés vos.'],
  directorio: ['Directorio', 'directorio', 'Hoy no respondés ante nadie', 'Cuando firmes, los dueños te van a escribir acá qué esperan y para cuándo.'],
  politica: ['Política', 'politica', 'En la Comisión se sientan los equipos', 'Sin uno no tenés voto. Las reglas de los próximos años las están discutiendo otros.'],
  rivales: ['Rivales', 'rivales', 'Hoy los once son posibles jefes', 'Cuando vuelvas a dirigir, acá vas a ver qué tan rápido es cada uno y qué está haciendo.'],
  agenda: ['Agenda', 'agenda', 'Tenés la semana libre', 'En el próximo equipo vas a repartir pocas horas entre mucha gente. Por ahora sólo queda esperar el llamado.'],
};
export function Cerrada({ id }: { id: string }) {
  const [title, icon, head, text] = CERRADAS[id]!, n = useSel((s) => s.manager.jobOffers.length);
  return <Screen title={title}><EmptyState icon={icon} title={head} action={<Button kind="primary" onClick={() => navigate('escritorio')}>{n ? (n === 1 ? 'Ver la propuesta que tenés' : `Ver las ${n} propuestas que tenés`) : 'Volver al escritorio'}</Button>}>{text}</EmptyState></Screen>;
}
