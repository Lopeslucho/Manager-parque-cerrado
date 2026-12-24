/** Pendiente: esta pantalla la hace otro agente. Reemplazá este archivo entero (docs/UI-GUIA.md). */
import { Button, EmptyState, Screen } from '@ui/kit';
import { navigate } from '@app/router';

export default function Pendiente() {
  // Pantalla completa: sin riel. Dejá siempre una salida visible.
  return (
    <Screen title="Carrera en vivo">
      <EmptyState icon="semaforo" title="Esta pantalla todavía se está armando" action={<Button onClick={() => navigate('escritorio')}>Volver al escritorio</Button>}>La sesión en 3D con mapa táctico, tiempos y muro.</EmptyState>
    </Screen>
  );
}
