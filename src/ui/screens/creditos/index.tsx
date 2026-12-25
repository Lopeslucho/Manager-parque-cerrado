/** Créditos: qué es este juego, qué es real, qué es inventado y de dónde salió cada cosa. */
import { Screen } from '@ui/kit';
import { LICENSES, SOURCES } from './licencias';
import { outside } from '../../shell/Outside';
import './creditos.css';

function Creditos() {
  return (
    <Screen className="crd" title="Créditos">
      <section className="crd-aviso">
        <h2>Un juego de fans, no oficial</h2>
        <p>Parque Cerrado no es un producto oficial. No tiene relación con Formula 1, Formula One Group, la FIA, los equipos, los pilotos, los circuitos ni los patrocinadores, y ninguno lo aprobó ni lo revisó. Los nombres y las marcas son de sus dueños y aparecen sólo para identificar a quién se refiere cada cosa.</p>
        <p>No se vende y no usa logos, fotos ni imágenes oficiales.</p>
      </section>
      <section className="crd-dos">
        <div><h2>Lo real</h2><p>Los resultados hasta 2026, el calendario, los reglamentos, las medidas de los circuitos, y qué piloto y qué jefe estaba en cada equipo al empezar la temporada.</p></div>
        <div><h2>Lo inventado</h2><p>Todo lo que pasa desde que firmás. Lo que dicen y hacen las personas reales en tu partida es ficción: sus niveles y su carácter son estimaciones nuestras, igual que los sueldos y los costos. Muchos empleados, los patrocinadores, los medios y los juveniles que van apareciendo no existen.</p></div>
      </section>
      {SOURCES.map((g) => (
        <section key={g.title} className="crd-fuentes"><div><h2>{g.title}</h2>{g.note && <p>{g.note}</p>}</div>
          <ul>{g.rows.map((r) => <li key={r.name}><a href={r.url} target="_blank" rel="noreferrer noopener">{r.name}</a><span>{r.use}</span><small>{r.license}</small></li>)}</ul>
        </section>
      ))}
      <section className="crd-fuentes"><div><h2>Dibujado para el juego</h2></div><p>Los autos, las marcas de los equipos, los cascos, los retratos, los precintos, las medallas, los trofeos, la música y los sonidos se hicieron desde cero para Parque Cerrado.</p></section>
      <section className="crd-fuentes"><div><h2>Licencias</h2><p>Los avisos que acompañan al programa, en su idioma original.</p></div>
        <div>{LICENSES.map((l) => <details key={l.name}><summary>{l.name}</summary><div lang="en">{l.holders.map((h) => <p key={h}><b>{h}</b></p>)}{l.text.map((t) => <p key={t}>{t}</p>)}</div></details>)}</div>
      </section>
    </Screen>
  );
}
export default outside(Creditos, true);
