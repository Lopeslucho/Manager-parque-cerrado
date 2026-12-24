/** Pendiente: esta pantalla la hace otro agente. Reemplazá este archivo entero (docs/UI-GUIA.md). */
import { Button, EmptyState, Screen } from '@ui/kit';
import { navigate } from '@app/router';

export default function Pendiente() {
  return (
    <Screen title="Fin de semana">
      <EmptyState icon="bandera" title="Esta pantalla todavía se está armando" action={<Button onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>Prácticas, puesta a punto, clasificación y plan de carrera.</EmptyState>
    </Screen>
  );
}
