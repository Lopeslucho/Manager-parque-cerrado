/** Los que todavía no tienen academia: cuánto prometen, qué piden y firmarlos acá mismo. */
import type { Driver, GameState } from '@core/types';
import { dinero } from '@core/util/format';
import { navigate } from '@app/router';
import { run } from '@app/store';
import { Button, DriverCell, EmptyState, Panel, RangeBar, Table } from '@ui/kit';
import { ask, cooling, edad, juniorTeam } from '../pilotos/gente';
import { mitad, visto } from '../mercado/Ficha';
import { campania } from './datos';

interface F { d: Driver; pos: number | null; hoy: [number, number]; techo: [number, number]; cost: number }
export function Busca({ s, libres }: { s: GameState; libres: number }) {
  const caja = s.teams[s.playerTeam]!.finance.cashM, rows: F[] = Object.values(s.drivers).filter((d) => (d.series === 'F2' || d.series === 'F3') && !d.academy && !d.contract && !d.nextContract && !d.career.starts && edad(s, d) <= 22).map((d) => { const v = visto(s, d.id); return { d, pos: campania(s, d)?.pos ?? null, hoy: v.overall, techo: v.potential, cost: ask<number>('academyCost', 0, s, d) }; }).sort((a, b) => mitad(b.techo) - mitad(a.techo)).slice(0, 12);
  return (
    <Panel title="Sin academia" note={libres > 0 ? `Tenés ${libres === 1 ? 'un lugar libre' : `${libres} lugares libres`}. La prima es una estimación de lo que promete: puede salir mejor o peor.` : 'Está completa: para fichar hay que soltar a alguien o ampliar la academia.'} actions={<Button size="s" icon="ojeador" onClick={() => navigate('mercado', 'ojeadores')}>Mandar un ojeador</Button>}>
      {rows.length ? <Table label="Juveniles sin academia" rows={rows} rowKey={(r) => r.d.id} initialSort={{ key: 'techo', dir: -1 }} cols={[
        { key: 'd', head: 'Piloto', cell: (r) => <DriverCell id={r.d.id} sub={`${edad(s, r.d)} años`} />, sort: (r) => r.d.last }, { key: 'donde', head: 'Corre en', cell: (r) => `${r.d.series}, ${juniorTeam(r.d.seriesTeam)}`, sort: (r) => r.d.series }, { key: 'pos', head: 'Va', align: 'r', cell: (r) => (r.pos ? `${r.pos}.º` : '–'), sort: (r) => r.pos ?? 99 },
        { key: 'hoy', head: 'Nivel hoy', cell: (r) => <RangeBar range={r.hoy} compact />, sort: (r) => mitad(r.hoy) }, { key: 'techo', head: 'Techo', cell: (r) => <RangeBar range={r.techo} compact />, sort: (r) => mitad(r.techo) }, { key: 'cost', head: 'Prima', align: 'r', cell: (r) => dinero(r.cost), sort: (r) => r.cost },
        { key: 'x', head: '', align: 'r', cell: (r) => { const hold = cooling(s, r.d.id); return <Button size="s" disabled={libres <= 0 || r.cost > caja || !!hold} why={hold ? 'La familia ya dijo que no por ahora' : libres <= 0 ? 'La academia está completa' : 'No alcanza la caja'} onClick={() => { if (run((a, g) => a.signAcademy(g, r.d.id), { ok: `${r.d.last} entra a la academia` }).ok) navigate('academia', r.d.id); }}>Fichar</Button>; } }]} /> : <EmptyState icon="academia" title="No queda nadie libre">Todos los juveniles de F2 y F3 tienen academia o contrato.</EmptyState>}
    </Panel>
  );
}
