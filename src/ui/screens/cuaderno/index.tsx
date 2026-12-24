/** Pendiente: esta pantalla la hace otro agente. Reemplazá este archivo entero (docs/UI-GUIA.md). */
import { Button, EmptyState, Screen } from '@ui/kit';
import { navigate } from '@app/router';

export default function Pendiente() {
  return (
    <Screen title="Cuaderno">
      <EmptyState icon="lista" title="Esta pantalla todavía se está armando" action={<Button onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>Tus decisiones de peso con lo que esperabas, lo que pasó y por qué, más las promesas que hiciste.</EmptyState>
    </Screen>
  );
}
