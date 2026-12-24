/** Radio y dirección de carrera: quién dijo qué, con lo tuyo a la vista y lo importante para volver a verlo. */
import { useState } from 'react';
import { cx, Icono, Segmented } from '@ui/kit';
import { usePulso, useVivo } from './sesion';
import { reloj, VOZ, type Linea } from './textos';
import { colorDe } from './Torre';

type Filtro = 'todo' | 'mios' | 'direccion';
export function Radio() {
  const v = useVivo(), [filtro, setFiltro] = useState<Filtro>('todo'); usePulso(400);
  const pasa = (l: Linea): boolean => filtro === 'todo' || (filtro === 'direccion' ? l.voz === 'direccion' : l.car !== undefined && v.esMio.has(l.car)), l = v.lineas.filter(pasa).slice(-70).reverse();
  const momento = (id: number) => v.reg.momentos.find((m) => m.id === id);
  return (
    <div className="car-radio">
      <Segmented size="s" block label="Qué se escucha" value={filtro} onChange={setFiltro} options={[{ value: 'todo', label: 'Todo' }, { value: 'mios', label: 'Tus autos' }, { value: 'direccion', label: 'Dirección' }]} />
      <ol className="u-scroll" aria-live="polite">
        {l.map((x) => { const m = momento(x.id), mio = x.car !== undefined && v.esMio.has(x.car); return (
          <li key={x.id} data-voz={x.voz} data-tono={x.tono} className={cx(mio && 'es-mio')}>
            <span className="car-r-v u-dato">{v.esCarrera ? (x.lap > 0 ? `V${x.lap}` : 'Grilla') : reloj(x.t)}</span>
            <div><small>{x.car !== undefined && x.voz !== 'direccion' && <i style={{ background: colorDe(v, x.car) }} />}{x.voz === 'piloto' ? v.apellido(x.car ?? 0) : x.voz === 'ingeniero' && mio ? v.gente.ingenieros[(x.car! % 2) as 0 | 1] : x.voz === 'muro' ? v.gente.estratega : VOZ[x.voz]}</small><p>{x.texto}</p>{m && <button type="button" onClick={() => v.repetir(m)}><Icono n="repetir" size={14} />Verlo de nuevo</button>}</div>
          </li>); })}
        {!l.length && <li className="es-vacio"><p>{filtro === 'direccion' ? 'Dirección de carrera no dijo nada todavía.' : 'La radio está en silencio.'}</p></li>}
      </ol>
    </div>
  );
}
