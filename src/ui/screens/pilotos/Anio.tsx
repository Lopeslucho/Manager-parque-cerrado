/** El año de un piloto, fecha por fecha: de dónde largó, dónde llegó, su compañero y lo que el auto daba para esperar. */
import type { Driver, GameState } from '@core/types';
import { CIRCUIT_BY_ID } from '@core/data';
import { num } from '@core/util/format';
import { cx, Flag, Tip } from '@ui/kit';
import { fechas, plural, type Fecha } from './gente';
import { evaluacion, esperado } from './necesita';

const cuenta = (f: Fecha, mate?: string): string => `${f.gp.replace(/^Gran Premio (de |del )?/, '')}: ${f.grid ? `largó ${f.grid}.º` : 'largó desde boxes'}, ${f.dnf ? 'abandonó' : `llegó ${f.pos}.º`}${f.points ? `, ${plural(f.points, 'punto', 'puntos')}` : ''}.${mate && f.mate ? ` ${mate}, ${f.mate}.º.` : ''}`;
export function Anio({ s, d, eva }: { s: GameState; d: Driver; eva: number }) {
  const l = fechas(s, d.id), n = s.teamOrder.length * 2, e = esperado(s, d.id), y = (p: number): string => `${((p - 1) / (n - 1)) * 100}%`, total = s.season.rounds.length, mate = l.length ? s.drivers[l[l.length - 1]!.mateId ?? '']?.last : undefined;
  const fin = l.filter((f) => !f.dnf && f.pos), media = fin.length ? fin.reduce((x, f) => x + f.pos!, 0) / fin.length : null, gana = fin.filter((f) => f.grid && f.pos! < f.grid).length, mejora = fin.reduce((a, f) => a + (f.grid ? f.grid - f.pos! : 0), 0);
  if (!l.length) return <p className="u-2">Todavía no corrió este año. Por el auto y por su nivel, se lo espera cerca del {num(Math.round(e))}.º puesto.</p>;
  return (
    <div className="pil-anio">
      <p className="pil-frase"><b>{evaluacion(eva)}.</b> Por el auto y por su nivel se lo espera cerca del {num(Math.round(e))}.º{media === null ? '.' : `; llega, en promedio, ${num(Math.round(media))}.º.`} {gana ? `Ganó puestos en ${gana} de ${plural(fin.length, 'carrera terminada', 'carreras terminadas')}${mejora > 0 ? ` (${mejora} en total)` : ''}.` : ''}</p>
      <div className="pil-graf" role="img" aria-label={`Puesto de llegada de ${d.last} en cada carrera`}>
        <div className="pil-eje" aria-hidden>{[1, 5, 10, 15, n].map((p) => <span key={p} style={{ top: y(p) }}>{p}.º</span>)}</div>
        <div className="pil-campo"><i className="pil-zona" style={{ height: y(10.5) }} aria-hidden /><i className="pil-espera" style={{ top: y(Math.min(n, Math.max(1, e))) }} aria-hidden />
          {s.season.rounds.map((r) => { const f = l.find((x) => x.round === r.round), pos = f ? (f.pos ?? n) : null, g = f?.grid ?? null; return (
            <span key={r.round} className="pil-col" style={{ width: `${100 / total}%` }}>{f && pos !== null && <Tip text={cuenta(f, mate)}><button type="button" className="pil-hit" aria-label={cuenta(f, mate)}>
              {g && !f.dnf && g !== pos && <u className={cx(g > pos ? 'es-sube' : 'es-baja')} style={{ top: y(Math.min(g, pos)), height: `${(Math.abs(g - pos) / (n - 1)) * 100}%` }} />}{f.mate && <s style={{ top: y(f.mate) }} />}<b className={cx(f.dnf && 'es-dnf', pos <= 10 && 'es-puntos')} style={{ top: y(pos) }}>{f.dnf ? '×' : ''}</b></button></Tip>}</span>); })}
        </div>
        <div className="pil-gps" aria-hidden>{s.season.rounds.map((r) => <span key={r.round} style={{ width: `${100 / total}%` }} className={cx(r.status !== 'done' && 'es-falta')}><Flag c={CIRCUIT_BY_ID[r.circuit]?.nat} w={18} /></span>)}</div>
      </div>
      <p className="pil-ley"><span><b className="es-puntos" /> Llegada</span><span><u className="es-sube" /> Desde su largada</span><span><s /> {mate ?? 'El compañero'}</span><span><i /> Lo que se espera hoy</span><span><em /> Zona de puntos</span></p>
    </div>
  );
}
