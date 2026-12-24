import '@fontsource-variable/archivo/wdth.css';
import '@ui/kit/tokens.css';
import '@ui/kit/base.css';
import '@ui/kit/kit.css';
import '@ui/shell/shell.css';
import { createRoot } from 'react-dom/client';
import { initAudio } from '@app/audio';
import { loadApi } from '@app/api';
import { initPrefs } from '@app/prefs';
import { initRouter, initialRoute, navigate } from '@app/router';
import { initSaving, openGame, useApp, watchMedals, watchTeam } from '@app/store';
import { applyTheme } from '@ui/kit/color';
import { screenDef } from '@ui/screens/registry';
import { App } from '@ui/App';

initPrefs(); applyTheme(null); initAudio(); initSaving(); watchTeam(); watchMedals();
const start = initialRoute(), q = new URLSearchParams(location.search);
const boot = async (): Promise<void> => {
  void loadApi();
  if (import.meta.env.DEV && q.has('muestra')) {
    await loadApi();
    const dev = await import('@app/devState');
    openGame(q.has('fija') ? dev.devState(q.get('muestra') || undefined) : q.has('hasta') ? await dev.sampleGame(q.get('muestra') || undefined, q.get('hasta')!) : await dev.openSample(q.get('muestra') || undefined, q.has('fresca')), { dev: true, go: start && start.screen !== 'titulo' ? start.screen : 'escritorio', param: start?.param });
  }
  // Sin partida abierta sólo se entra a las pantallas de afuera
  initRouter((r) => (screenDef(r.screen) && (screenDef(r.screen)!.outside || useApp.getState().game) ? r : { screen: useApp.getState().game ? 'escritorio' : 'titulo' }));
  createRoot(document.getElementById('raiz')!).render(<App />);
};
void boot();
if (import.meta.env.DEV) Object.assign(window, { pc: { useApp, navigate } });
