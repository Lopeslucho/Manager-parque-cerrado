import { Component, Suspense, type ReactNode } from 'react';
import { useApp } from '@app/store';
import { navigate, useRouter } from '@app/router';
import { screenComponent, screenDef } from './screens/registry';
import { Outside } from './shell/Outside';
import { Shell } from './shell/Shell';
import { Button, EmptyState, EntityLayer, OverlayHost, Screen } from './kit';

class Net extends Component<{ children: ReactNode; id: string }, { err: Error | null }> {
  override state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error): { err: Error } { return { err }; }
  override componentDidCatch(e: Error): void { console.error(`pantalla ${this.props.id}:`, e); }
  override componentDidUpdate(p: { id: string }): void { if (p.id !== this.props.id && this.state.err) this.setState({ err: null }); }
  override render(): ReactNode {
    if (!this.state.err) return this.props.children;
    return <Screen><EmptyState icon="alerta" title="Esta pantalla se rompió" action={<Button kind="primary" onClick={() => { this.setState({ err: null }); navigate(useApp.getState().game ? 'escritorio' : 'titulo'); }}>Volver</Button>}>Tu partida está guardada y a salvo. Volvé y seguí; si se repite, exportala desde Opciones.{import.meta.env.DEV && <code style={{ display: 'block', marginTop: 12, whiteSpace: 'pre-wrap' }}>{String(this.state.err.stack ?? this.state.err)}</code>}</EmptyState></Screen>;
  }
}
const Wait = () => <div className="cargando" role="status"><i /><span className="u-oculto">Cargando</span></div>;

export function App() {
  const { screen, param } = useRouter(), playing = useApp((s) => !!s.game), def = screenDef(screen);
  const C = screenComponent(def && (def.outside || playing) ? screen : playing ? 'escritorio' : 'titulo');
  const body = <Net id={screen}><Suspense fallback={<Wait />}>{C && <C param={param} />}</Suspense></Net>;
  const bare = !def?.outside || def.id === 'titulo' || def.id === 'nueva';
  return <>{playing && def?.frame !== 'full' ? <Shell>{body}</Shell> : bare ? body : <Outside playing={playing}>{body}</Outside>}<EntityLayer /><OverlayHost /></>;
}
