/** Pendiente: esta pantalla la hace otro agente. Reemplazá este archivo entero (docs/UI-GUIA.md). */
import { Button, EmptyState, Screen } from '@ui/kit';
import { navigate } from '@app/router';

export default function Pendiente() {
  return (
    <Screen title="Documental">
      <EmptyState icon="estrella" title="Esta pantalla todavía se está armando" action={<Button onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>El año contado en tus momentos de más peso.</EmptyState>
    </Screen>
  );
}
