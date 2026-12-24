/** Muestrario del kit, sólo en desarrollo: http://localhost:5173/?muestra#muestrario. Copiá de acá. */
import { useState } from 'react';
import { useGame } from '@app/store';
import {
  ask, Ayuda, Button, CarDrawing, CarImage, ColorInput, Columns, DeltaValue, DocPaper, DriverCell, EmptyState, EntityLink, Facts, Field, FieldStrip, Figure, Flag, HelmetAvatar, Icono, ICON_NAMES, IconButton, LapTime, LineChart, Meter,
  Modal, Money, Notice, Panel, PersonAvatar, PosBadge, Prose, RangeBar, Row, Screen, Seal, SealTag, Segmented, Select, Slider, Sparkline, Stack, Stepper, Switch, Table, Tabs, Tag, TeamCell, TeamDot, TeamMark, TextInput, toast, TrackOutline, TyreBadge, type Column,
} from '@ui/kit';
import type { StandingRow } from '@core/types';

export default function Muestrario() {
  const s = useGame(), [tab, setTab] = useState('controles'), [seg, setSeg] = useState('a'), [v, setV] = useState(42), [n, setN] = useState(3), [on, setOn] = useState(true), [pick, setPick] = useState<string | null>(null), [text, setText] = useState(''), [color, setColor] = useState('#1868DB'), [open, setOpen] = useState(false), [hover, setHover] = useState<string | null>(null);
  const t = s.teams[s.playerTeam]!, x = Array.from({ length: 24 }, (_, i) => i + 1), teams = Object.values(s.teams);
  const cols: Column<StandingRow>[] = [
    { key: 'pos', head: 'Pos.', w: 52, slot: 'lead', cell: (r) => <PosBadge pos={r.pos} mine={r.id === s.playerTeam} />, sort: (r) => r.pos },
    { key: 'team', head: 'Equipo', slot: 'title', cell: (r) => <TeamCell id={r.id} />, sort: (r) => s.teams[r.id]!.name },
    { key: 'form', head: 'Últimas', slot: 'detail', cell: (r) => <Sparkline values={r.perRound} w={70} /> },
    { key: 'pts', head: 'Puntos', align: 'r', slot: 'value', cell: (r) => r.points, sort: (r) => r.points, desc: true },
  ];
  return (
    <Screen title="Muestrario" lead="Cada pieza del kit con datos de verdad. Si algo te falta, pedíselo a interfaz antes de inventarlo." actions={<Button icon="cerrar" kind="ghost" onClick={() => toast('Avisos cortos, con acción si se puede deshacer', { action: { label: 'Deshacer', run: () => undefined } })}>Probar aviso</Button>}
      tabs={<Tabs label="Grupos" value={tab} onChange={setTab} options={[{ value: 'controles', label: 'Controles' }, { value: 'datos', label: 'Datos' }, { value: 'f1', label: 'F1' }, { value: 'papel', label: 'Papel y precinto' }, { value: 'iconos', label: 'Íconos' }]} />}>
      {tab === 'controles' && (
        <Columns cols="1fr 1fr" gap={40}>
          <Stack gap={24}>
            <Panel title="Botones"><Row wrap><Button kind="primary">Montar el piso</Button><Button>Comparar</Button><Button kind="ghost" icon="sumar">Agregar</Button><Button kind="danger">Rescindir</Button><Button busy>Guardando</Button><Button disabled why="Falta un repuesto">Montar</Button><IconButton icon="correo" label="Correo" badge={3} /></Row></Panel>
            <Panel title="Elegir"><Stack><Segmented label="Ritmo" value={seg} onChange={setSeg} options={[{ value: 'a', label: 'Cuidar' }, { value: 'b', label: 'Ritmo' }, { value: 'c', label: 'Atacar' }]} /><Select label="Piloto" value={pick} onChange={setPick} options={Object.values(s.drivers).slice(0, 30).map((d) => ({ value: d.id, label: `${d.first} ${d.last}`, sub: d.contract ? s.teams[d.contract.team]?.name : 'libre' }))} /><Stepper label="Mecánicos" value={n} onChange={setN} /><Switch checked={on} onChange={setOn} label="Consultarme antes de gastar" hint="El área resuelve sola hasta el monto que pongas." /></Stack></Panel>
            <Panel title="Escribir"><Stack><Field label="Nombre del equipo" hint="Hasta 24 letras" error={text.length > 24 ? 'Tiene que entrar en el alerón: 24 letras' : undefined}>{(id) => <TextInput id={id} value={text} onChange={setText} placeholder="Escudería Pampa" />}</Field><ColorInput label="Color principal" value={color} onChange={setColor} /></Stack></Panel>
          </Stack>
          <Stack gap={24}>
            <Panel title="Perillas" note="La franja clara es lo que se sabe"><Slider label="Alerón delantero" value={v} onChange={setV} ghost={[35, 58]} marks={[{ at: 50, label: 'base' }]} /><Slider label="Enfriamiento" value={70} onChange={() => undefined} disabled /></Panel>
            <Panel title="Avisos"><Stack gap={10}><Notice>El simulador vuelve el jueves.</Notice><Notice tone="warn" action={<Button size="s">Ver plan</Button>}>Vas a quedar 2,1 M arriba del tope.</Notice><Notice tone="bad">Sin repuesto de piso para Sakhir.</Notice><Row wrap><Tag>Reserva</Tag><Tag tone="ok">Legal</Tag><Tag tone="warn">Justo</Tag><Tag tone="bad">Vencido</Tag><Tag tone="team" icon="estrella">Titular</Tag></Row></Stack></Panel>
            <Panel title="Ventanas"><Row wrap><Button onClick={() => setOpen(true)}>Abrir ventana</Button><Button onClick={() => void ask({ title: '¿Mandar el piso a rehacer?', body: 'Pierde cuatro días y vuelve para Yeda.', options: [{ id: 'no', label: 'Dejarlo' }, { id: 'si', label: 'Rehacerlo', kind: 'primary' }] })}>Preguntar</Button></Row><p style={{ marginTop: 12 }}>Texto con <Ayuda termino="undercut" /> explicado y con la ficha de <EntityLink kind="driver" id={t.drivers[0]!} />.</p></Panel>
            <EmptyState icon="tunel" title="No hay proyectos en marcha" action={<Button kind="primary">Empezar uno</Button>}>El túnel tiene 210 corridas libres hasta fin de mes.</EmptyState>
          </Stack>
        </Columns>
      )}
      {tab === 'datos' && (
        <Columns cols="1.15fr 1fr" gap={40}>
          <Stack gap={28}>
            <Panel title="Tabla" note="Se ordena desde el encabezado; en celular pasa a filas"><Table label="Constructores" rows={s.season.teams} cols={cols} rowKey={(r) => r.id} mine={(r) => r.id === s.playerTeam} initialSort={{ key: 'pos', dir: 1 }} onRow={() => undefined} /></Panel>
          </Stack>
          <Stack gap={28}>
            <Panel title="Líneas"><LineChart label="Ritmo por vuelta" x={x} height={230} invertY endLabels fmtY={(k) => `${k.toFixed(1)} s`} series={[{ label: 'Vos', color: 'var(--equipo-texto)', values: x.map((i) => 92 + Math.sin(i / 3) * 0.4 + i * 0.03) }, { label: 'Haas', color: 'var(--txt-3)', values: x.map((i) => 92.6 + Math.cos(i / 4) * 0.3 + i * 0.015), quiet: true }]} /></Panel>
            <Panel title="Medidores"><Stack gap={14}><Meter label="Armonía" value={62} right="62" /><Meter label="Goma" value={82} tone="warn" right="82 %" /><RangeBar label="Clasificación" range={[74, 86]} compare={79} /><FieldStrip label="Carga en curva lenta" points={teams.map((q, i) => ({ id: q.id, v: 40 + i * 5, color: q.colors.timing ?? q.colors.primary, name: q.name, mine: q.isPlayer }))} right="6.º" /></Stack></Panel>
            <Row gap={36} wrap><Figure label="Caja" value={<Money m={45} />} note="alcanza hasta octubre" /><Figure label="Moral" value="64" note={<DeltaValue v={3} />} tone="ok" /><Figure label="Mejor vuelta" value={<LapTime t={91.483} tone="best" />} /></Row>
            <Facts items={[['Contrato', 'hasta 2027', 'opción del equipo'], ['Sueldo', <Money key="m" m={6.5} />, 'por año'], ['Diferencia', <DeltaValue key="d" v={-0.12} d={2} unit=" s" upIsGood={false} />]]} />
          </Stack>
        </Columns>
      )}
      {tab === 'f1' && (
        <Stack gap={32}>
          <Columns cols="1fr 1fr" gap={40}><Panel title="Auto"><CarImage team={t} /><CarDrawing colors={s.teams.ferrari!.colors} livery="franjas" /><CarDrawing colors={{ primary: color, secondary: '#111', accent: '#fff', text: '#fff' }} livery="corte" /></Panel>
            <Panel title="Circuitos"><Row wrap gap={24}>{['spa', 'monza', 'interlagos', 'bahrain'].map((c) => <Stack key={c} gap={6}><TrackOutline id={c} size={170} sectors={c === 'spa'} corners={c === 'monza'} draw /><EntityLink kind="circuit" id={c} /></Stack>)}</Row></Panel></Columns>
          <Panel title="Gomas"><Row wrap gap={18}>{(['soft', 'medium', 'hard', 'inter', 'wet'] as const).map((k, i) => <TyreBadge key={k} kind={k} wear={i * 0.2} age={i * 6} size={34} label />)}</Row></Panel>
          <Panel title="Gente y equipos"><Row wrap gap={14}>{teams.map((q) => <TeamMark key={q.id} team={q} size={44} />)}</Row><Row wrap gap={12} className="u-arriba">{teams.flatMap((q) => q.drivers).slice(0, 22).map((d) => d && <HelmetAvatar key={d} colors={s.drivers[d]!.helmet} seed={d} size={46} />)}</Row><Row wrap gap={10} className="u-arriba">{Object.values(s.staff).slice(0, 14).map((p) => <PersonAvatar key={p.id} name={p.name} colors={p.team ? s.teams[p.team]?.colors : undefined} size={46} />)}</Row><Row wrap gap={10} className="u-arriba">{['AR', 'BR', 'GB', 'IT', 'MC', 'NL', 'ES', 'AU', 'JP', 'US', 'SA', 'BH', 'QA', 'AE', 'MX', 'CA'].map((c) => <Flag key={c} c={c} w={34} />)}{teams.map((q) => <TeamDot key={q.id} colors={q.colors} />)}</Row></Panel>
          <Row wrap gap={12}>{[1, 2, 3, 8, 14].map((p) => <PosBadge key={p} pos={p} mine={p === 8} />)}<PosBadge pos={null} dnf /><DriverCell id={t.drivers[1]!} sub="nº 43" /></Row>
        </Stack>
      )}
      {tab === 'papel' && (
        <Columns cols="1fr 1fr" gap={40}>
          <DocPaper kind="fia" number={27} from="Los comisarios deportivos" to="El responsable del equipo" date="2026-04-06" title="Decisión: salida insegura de boxes"><Prose text={'Los comisarios revisaron el video y la telemetría y escucharon al representante del equipo.\n\nMulta de 5.000 euros para el competidor.'} /></DocPaper>
          <Stack gap={24}><DocPaper kind="contrato" title="Contrato de piloto" date="2026-04-07" foot={<Seal id="demo" label="Mantené para firmar" note="Hasta 2028, 6,5 M por año. No se puede deshacer." onSeal={() => new Promise((r) => { setTimeout(() => r(true), 300); })} />}><Facts items={[['Rol', 'primer piloto'], ['Sueldo', <Money key="m" m={6.5} />]]} /></DocPaper><Row><SealTag id="demo2" date="2026-03-01" /></Row></Stack>
        </Columns>
      )}
      {tab === 'iconos' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(112px,1fr))', gap: '18px 8px' }}>{ICON_NAMES.map((i) => <button key={i} type="button" onPointerEnter={() => setHover(i)} style={{ display: 'grid', justifyItems: 'center', gap: 6, fontSize: 12, color: hover === i ? 'var(--txt)' : 'var(--txt-2)' }}><Icono n={i} size={24} />{i}</button>)}</div>}
      <Modal open={open} onClose={() => setOpen(false)} title="Montar el piso nuevo" footer={<><Button onClick={() => setOpen(false)}>Dejarlo</Button><Button kind="primary" onClick={() => { setOpen(false); toast('Piso montado', { tone: 'ok' }); }}>Montar</Button></>}><Prose text="Se monta en el auto 43 y queda precintado cuando empiece la clasificación." /></Modal>
    </Screen>
  );
}
