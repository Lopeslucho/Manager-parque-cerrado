/** Pendiente: esta pantalla la hace otro agente. Reemplazá este archivo entero (docs/UI-GUIA.md). */
import { Button, EmptyState, Screen } from '@ui/kit';
import { navigate } from '@app/router';

export default function Pendiente() {
  return (
    <Screen title="Agenda">
      <EmptyState icon="agenda" title="Esta pantalla todavía se está armando" action={<Button onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>Repartís tus horas de la semana entre fábrica, pilotos, socios, prensa y política.</EmptyState>
    </Screen>
  );
}
