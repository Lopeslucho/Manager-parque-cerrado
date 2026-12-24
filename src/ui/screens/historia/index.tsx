/** Pendiente: esta pantalla la hace otro agente. Reemplazá este archivo entero (docs/UI-GUIA.md). */
import { Button, EmptyState, Screen } from '@ui/kit';
import { navigate } from '@app/router';

export default function Pendiente() {
  return (
    <Screen title="Historia">
      <EmptyState icon="historia" title="Esta pantalla todavía se está armando" action={<Button onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>Temporadas pasadas, récords y la cuenta de la suerte.</EmptyState>
    </Screen>
  );
}
