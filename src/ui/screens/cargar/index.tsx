/** Partidas guardadas: una fila por carrera, lo último primero, y sus copias adentro. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { TEAM_BY_ID } from '@core/data';
import { fechaLarga } from '@core/util/dates';
import { num } from '@core/util/format';
import { cloudAvailable, cloudList, saveFile } from '@app/cloud';
import { nextRace } from '@app/milestones';
import { navigate } from '@app/router';
import { deleteSave, exportSave, importFile, keepLatest, listSaves, loadSave, saveManual, type SaveMeta } from '@app/saves';
import { errorText, openGame, openSaved, saveNow, useApp } from '@app/store';
import { ask, Button, CarImage, cx, EmptyState, Icono, IconButton, Notice, Screen, TeamMark, TextInput, toast } from '@ui/kit';
import { outside } from '../../shell/Outside';
import './cargar.css';

/** «hace 5 minutos», «hoy a las 14:32», «ayer», «3 de enero» */
export const reloj = (t: number): string => {
  const now = new Date(), d = new Date(t), min = Math.round((now.getTime() - t) / 60_000), hm = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }), day = (x: Date): number => Math.floor((x.getTime() - x.getTimezoneOffset() * 60_000) / 86_400_000), n = day(now) - day(d);
  return min < 1 ? 'recién' : min < 60 ? `hace ${min} min` : n === 0 ? `hoy a las ${hm}` : n === 1 ? `ayer a las ${hm}` : d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
};
const MODE: Record<SaveMeta['mode'], string> = { career: 'Carrera', newTeam: 'Equipo propio', scenario: 'Desafío' };
const lugar = (gp: string): string => gp.replace(/^Gran Premio (de |del )?/i, '');
const size = (b: number): string => (b > 1e6 ? `${num(b / 1e6, 1)} MB` : `${num(Math.max(1, b / 1e3))} KB`);
const where = (m: SaveMeta): string => `${fechaLarga(m.date).replace(/^\S+ /, '')}. ${m.round ? `${m.round} de ${m.rounds} fechas corridas${m.pos ? `, ${m.pos}.º en constructores` : ''}` : 'Todavía no se corrió'}${m.nextGp ? `; sigue ${lugar(m.nextGp)}` : ''}.`;
const kind = (m: SaveMeta): string => (m.kind === 'auto' ? 'Autoguardado' : m.kind === 'previo' ? 'Copia automática' : m.name);

function Cargar() {
  const [saves, setSaves] = useState<SaveMeta[] | null>(null), [cloud, setCloud] = useState<SaveMeta[] | null>(null), [busy, setBusy] = useState(''), [name, setName] = useState<string | null>(null), [risk, setRisk] = useState(false), [over, setOver] = useState(false), file = useRef<HTMLInputElement>(null);
  const game = useApp((s) => s.game), dev = useApp((s) => s.dev), open = game && !dev ? game : null;
  const load = useCallback(async () => { setSaves(await listSaves().catch(() => [])); if (await cloudAvailable()) setCloud(await cloudList()); }, []);
  useEffect(() => { void (async () => { if (open) await saveNow(); await load(); setRisk(!(await navigator.storage?.persisted?.().catch(() => true) ?? true)); })(); }, [load]);
  const doing = async (id: string, f: () => Promise<void>): Promise<void> => { if (busy) return; setBusy(id); try { await f(); } catch (e) { console.warn('guardados:', e); toast(errorText(e), { tone: 'bad' }); } setBusy(''); };
  const enter = (m: SaveMeta): void => void doing(m.id, () => openSaved(m));
  const download = (m: SaveMeta): void => void doing(`x${m.id}`, async () => { const f = await exportSave(await loadSave(m)); if ((await saveFile(f.filename, f.blob)) === 'ok') toast('Partida exportada', { tone: 'ok' }); });
  const remove = (m: SaveMeta, last: boolean): void => void (async () => {
    const r = await ask({ title: last ? `¿Borrar la carrera en ${m.teamName}?` : '¿Borrar esta copia?', body: last ? 'Es la única copia que queda de esta carrera. No se puede recuperar.' : `${kind(m)}, ${fechaLarga(m.date).replace(/^\S+ /, '')}. La carrera sigue en las otras copias.`, options: [{ id: 'no', label: 'Dejarla' }, { id: 'si', label: 'Borrar', kind: 'danger', icon: 'borrar' }] });
    if (r === 'si') { await deleteSave(m); await load(); toast(last ? 'Carrera borrada' : 'Copia borrada', { tone: 'ok' }); }
  })();
  const bring = (f: File | undefined): void => void (f && doing('file', async () => {
    const g = await importFile(f), t = g.teams[g.playerTeam]!, had = saves?.find((x) => x.id === `auto:${g.id}`);
    const r = await ask({ title: `${t.name}, ${fechaLarga(g.date).replace(/^\S+ /, '')}`, body: `Partida de ${g.manager.name}.${had ? ` Ya tenés esta carrera en ${fechaLarga(had.date).replace(/^\S+ /, '')}: esa queda guardada aparte.` : ''}`, options: [{ id: 'no', label: 'Dejarla' }, { id: 'si', label: 'Abrir', kind: 'primary' }] });
    if (r === 'si') { await saveNow(); await keepLatest(g.id); openGame(g); }
  }));
  const saveHere = (): void => void (open && doing('manual', async () => { const m = await saveManual(open, name ?? ''); setName(null); await load(); toast(`Copia guardada: ${m.name}`, { tone: 'ok' }); }));

  const runs = new Map<string, SaveMeta[]>(); for (const m of saves ?? []) { const l = runs.get(m.gameId); if (l) l.push(m); else runs.set(m.gameId, [m]); }
  const list = [...runs.values()].sort((a, b) => Number(b[0]!.gameId === open?.id) - Number(a[0]!.gameId === open?.id)), gp = open && nextRace(open), total = (saves ?? []).reduce((a, m) => a + m.size, 0);
  const copy = (m: SaveMeta, all: SaveMeta[]) => (
    <li key={(m.cloud ? 'n' : '') + m.id} className="crg-copia">
      <span className="u-crece"><b>{kind(m)}</b><small>{where(m)}</small></span><span className="crg-hora">{reloj(m.savedAt)}</span>
      <Button size="s" busy={busy === m.id} onClick={() => enter(m)}>Abrir</Button>
      <IconButton size="s" icon="descargar" label="Exportar a un archivo" onClick={() => download(m)} />
      <IconButton size="s" icon="borrar" label="Borrar" onClick={() => remove(m, all.length === 1)} />
    </li>
  );
  return (
    <Screen title="Partidas guardadas" className="crg" lead={saves === null ? undefined : list.length ? `${list.length === 1 ? 'Una carrera' : `${list.length} carreras`} en este navegador. El juego guarda solo cada vez que hacés algo.` : undefined}
      actions={<><Button icon="subir" busy={busy === 'file'} onClick={() => file.current?.click()}>Traer un archivo</Button><input ref={file} type="file" hidden accept=".parquecerrado,application/gzip" onChange={(e) => { bring(e.target.files?.[0]); e.target.value = ''; }} /></>}>
      <div className={cx('crg-zona', over && 'es-encima')} onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); bring(e.dataTransfer.files[0]); }}>
        {open && (name === null
          ? <div className="crg-ahora"><p>Antes de una decisión difícil podés guardar una copia aparte y volver a este día.</p><Button icon="guardar" onClick={() => setName(gp ? `Antes de ${lugar(gp.gp)}` : `Cierre de ${open.year}`)}>Guardar una copia</Button></div>
          : <form className="crg-ahora" onSubmit={(e) => { e.preventDefault(); saveHere(); }}><label><span className="u-oculto">Nombre de la copia</span><TextInput value={name} onChange={setName} maxLength={48} autoFocus onFocus={(e) => e.target.select()} placeholder="Nombre de la copia" /></label><Button kind="primary" submit busy={busy === 'manual'}>Guardar la copia</Button><Button kind="ghost" onClick={() => setName(null)}>Dejarlo</Button></form>)}
        {list.map((all) => {
          const m = all[0]!, rest = all.slice(1), here = m.gameId === open?.id, real = !!TEAM_BY_ID[m.team], t = { id: m.team, name: m.teamName, shortCode: m.shortCode, colors: m.colors };
          return (
            <article key={m.gameId} className={cx('crg-carrera', here && 'es-abierta')}>
              <div className="crg-cab">
                <TeamMark team={t} size={56} />
                <div className="u-crece"><h2>{m.teamName}</h2><p>{m.manager}. {where(m)}</p><small>{MODE[m.mode]}, {here ? 'abierta ahora' : `guardada ${reloj(m.savedAt)}`}</small></div>
                <div className="crg-auto" aria-hidden><CarImage team={t} custom={!real} livery={real ? undefined : m.livery ?? 'flecha'} /></div>
                <div className="crg-acc">{here ? <Button kind="primary" iconEnd="adelante" onClick={() => navigate('escritorio')}>Seguir jugando</Button> : <Button kind="primary" iconEnd="adelante" busy={busy === m.id} onClick={() => enter(m)}>Abrir</Button>}<IconButton icon="descargar" label="Exportar a un archivo" onClick={() => download(m)} />{!here && <IconButton icon="borrar" label={rest.length ? 'Borrar lo último' : 'Borrar'} onClick={() => remove(m, !rest.length)} />}</div>
              </div>
              {rest.length > 0 && <details open={here}><summary>{rest.length === 1 ? 'Una copia anterior' : `${rest.length} copias anteriores`}</summary><ul>{rest.map((x) => copy(x, all))}</ul></details>}
            </article>
          );
        })}
        {saves !== null && !list.length && <EmptyState icon="abrir" title="No hay partidas en este navegador" action={<Button kind="primary" onClick={() => navigate('nueva')}>Empezar una carrera</Button>}>Si jugaste en otra compu, exportá la partida allá y traé el archivo acá: se puede soltar en esta misma página.</EmptyState>}
        {cloud !== null && cloud.length > 0 && <section className="crg-nube"><h2>En tu cuenta</h2><p className="u-2">Copias de la nube. Sirven para seguir en otro aparato.</p><ul>{cloud.sort((a, b) => b.savedAt - a.savedAt).map((m) => copy({ ...m, name: m.kind === 'manual' ? m.name : m.teamName }, cloud))}</ul></section>}
        {list.length > 0 && risk && <Notice>Este navegador puede borrar partidas viejas si se queda sin lugar o si limpiás los datos del sitio. Una carrera larga conviene exportarla cada tanto. Hoy ocupan {size(total)}.</Notice>}
      </div>
    </Screen>
  );
}
export default outside(Cargar);
