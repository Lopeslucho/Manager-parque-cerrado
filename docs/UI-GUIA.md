# Guía de interfaz

Para quien hace una pantalla. Todo sale de `@ui/kit`; si falta algo, pedíselo a `interfaz` antes de inventarlo.

**Verlo andando:** ya hay un servidor compartido en **http://localhost:5317** (lo mantiene `interfaz`; no levantes otro, Vite no deja correr dos del mismo proyecto, y no lo cierres). Abrí `/?muestra#muestrario` (todas las piezas con datos). `/?muestra#finanzas` abre tu pantalla con una partida de muestra; `/?muestra=ferrari` cambia de equipo. La muestra no se guarda y es sólo de desarrollo; los números deportivos son inventados.

## Tu pantalla en 5 minutos

1. Vive en `src/ui/screens/<id>/index.tsx` y exporta un componente por defecto. **No toques `registry.ts`**: ya está registrada (título, ícono, área, contador). Tus partes van en la misma carpeta. Tu CSS, en `src/ui/screens/<id>/<id>.css` dentro de `@layer screens { … }`, con clases que empiecen con tu id (`.fin-libro`).
2. `param` es lo que sigue en la dirección: `#mercado/franco-colapinto` da `param = 'franco-colapinto'`. Usalo para la selección, así el botón «atrás» y los enlaces de otras pantallas funcionan.

```tsx
import { api, query } from '@app/api';
import { navigate } from '@app/router';
import { run, useGame } from '@app/store';
import { Button, Columns, Panel, Screen, Table, toast } from '@ui/kit';

export default function Boxes({ param }: { param?: string }) {
  const s = useGame(), t = s.teams[s.playerTeam]!;          // se redibuja con cada cambio de la partida
  const cap = query('capProjection', (a) => a.capProjection(s), null); // null si el motor todavía no la tiene
  return (
    <Screen title="Boxes" lead="Una frase con el estado de hoy, no una descripción de la pantalla.">
      <Columns cols="1.6fr 1fr" gap={40}>
        <Panel strong title="Lo principal">…</Panel>
        <Panel title="Lo de apoyo">…</Panel>
      </Columns>
    </Screen>
  );
}
```

**Leer:** `useGame()` da la partida entera; `useSel(s => …)` si sólo te importa un dato. Nunca mutes `s`.
**Actuar:** siempre con `run((a, s) => a.accion(s, …), { ok: 'Piso montado' })`. Hace la acción, redibuja, guarda, suena y, si el motor dice que no, muestra el motivo. Devuelve el `ActionResult`. `quiet: true` si el error lo mostrás vos.
**Consultas del motor:** `query('nombre', a => a.nombre(s), valorSiNoExiste)`. No llames `api.x` sin eso mientras el núcleo esté incompleto.
**Textos:** `label('partType', 'floor')` para enumerados, `say(clave, vars)` para claves (`reason`, `messageKey`, `Explanation.key`). No muestres nunca un id ni una clave.

## Las piezas

| Para | Usá |
|---|---|
| Armar | `Screen` (title, lead, actions, tabs, `flush` a sangre) · `Columns cols="2fr 1fr" rule` · `Stack` · `Row` · `Panel` (`strong` = lo más importante, uno por pantalla; `tone="hondo"`) |
| Accionar | `Button` (`kind="primary"` uno por vista; `why` explica por qué está apagado; `busy`) · `IconButton label` · `Seal` sólo para lo irreversible |
| Elegir | `Tabs` (partes de la pantalla) · `Segmented` (2 a 4) · `Select` (más de 4; busca solo) · `Slider` con `ghost` = rango conocido · `Stepper` · `Switch` · `Field` + `TextInput` |
| Decidir | `ChoiceList` (cada opción con lo que se gana y se pierde, sin verde ni rojo) · `ask({title, body, options})` para confirmar en una línea · `Modal` |
| Explicar | `Causes items={Explanation[]}`: abre toda pantalla de resultado, tres como máximo · `Ayuda termino="atr"` · `Tip text` · `Notice` |
| Datos | `Table` · `Facts` (nombre y valor) · `Figure` (un número grande; **no hagas filas de cuatro**) · `LineChart` · `Sparkline` · `Meter` · `RangeBar` (lo que no se sabe exacto) · `FieldStrip` (tu lugar entre los once) · `Money` · `LapTime` · `DeltaValue` |
| F1 | `EntityLink kind id` · `DriverCell` · `TeamCell` · `LinkRow` · `TeamMark` · `HelmetAvatar` · `PersonAvatar` · `CarImage` · `TrackOutline` · `TyreBadge` · `PosBadge` · `Flag` |
| Papel | `DocPaper kind` (fia, contrato, informe, carta): comisarios, contratos, directorio. Lo que pongas adentro pasa solo a tinta sobre papel. No lo uses de adorno |
| Vacío | `EmptyState` con una acción: qué hacer para que deje de estar vacío |
| Íconos | `<Icono n="tunel" />`. Lista en `#muestrario`, solapa Íconos |
| Sonar | `Button`, `Tabs`, `run` y `Seal` ya suenan. A mano: `sfx('paper')` |

**Tabla.** Es la pieza que más vas a usar. Con `slot` decidís cómo se ve en celular: `lead` (posición), `title`, `sub`, `value`; el resto se despliega al tocar.

```tsx
const cols: Column<StandingRow>[] = [
  { key: 'pos', head: 'Pos.', w: 52, slot: 'lead', cell: r => <PosBadge pos={r.pos} />, sort: r => r.pos },
  { key: 'who', head: 'Piloto', slot: 'title', cell: r => <DriverCell id={r.id} />, sort: r => s.drivers[r.id]!.last },
  { key: 'pts', head: 'Puntos', align: 'r', slot: 'value', cell: r => r.points, sort: r => r.points, desc: true },
];
<Table label="Campeonato de pilotos" rows={rows} cols={cols} rowKey={r => r.id} mine={esMio} onRow={r => navigate('pilotos', r.id)} />
```
Definí `cols` con `useMemo` o fuera del componente. Más de 20 filas: `dense`. Encabezado que no se entiende solo: `tip`.

**Gráfico.** `x`, y `series` con 2 a 4 líneas como mucho; una protagonista en `var(--equipo-texto)` y el resto `quiet`. Un solo eje. Posiciones y tiempos: `invertY`. Pasale `x` y `series` memorizados.

**Precinto.** `<Seal id={clave} label="Mantené para firmar" note="Hasta 2028, 6,5 M por año." onSeal={() => run(…).ok} />`. Firmar, rescindir, homologar, cerrar la puesta a punto. Si se puede deshacer, va `Button`.

## Patrones

- **Cada pantalla contesta una pregunta** y la respuesta es lo más grande. Finanzas: ¿llego a fin de año? El auto: ¿dónde pierdo? Mercado: ¿quién está libre?
- **Lista y detalle:** `Columns cols="minmax(300px,380px) 1fr" rule`, selección en `param`. En celular se apilan solas; mostrá el detalle con `Modal` si la lista es larga (`useMobile()`).
- **Resultado:** titular, `Causes`, y recién ahí la tabla.
- **Decisión:** qué pasa, opciones con quién gana y quién pierde, qué pasa si no hacés nada y cuándo.
- **Dos clics o menos** para lo frecuente. Si para hacer algo hay que ir a otra pantalla, poné el botón que lleva ahí con la selección hecha: `navigate('desarrollo', id)`.
- **Todo nombre propio** lleva `EntityLink` o una celda con ficha.
- **Lo que no se sabe se dice:** rangos con `RangeBar`, nunca un número exacto de un rival ni de un piloto ajeno.
- **Nunca `if` por dificultad** para cambiar números: la dificultad no toca ritmo, dinero ni chances.

## Aspecto

El muro de boxes de noche y los papeles de los comisarios.

- **Color:** sólo tokens. `--equipo` y `--equipo-texto` son del equipo del jugador y cambian con la partida: probá con `?muestra=ferrari`, `mercedes`, `cadillac` y `redbull`. Violeta = mejor de todos, verde = mejora, amarillo = ojo, rojo = problema, azul = información; para nada más. Color de otro equipo: `TeamDot` o `TeamMark`, no fondos.
- **Superficies:** el contenido va sobre el asfalto (`--asf-1`) separado por aire y filetes. `--asf-2` para lo que flota o está elegido. Esquinas de 2 px.
- **Letra:** Archivo. Títulos anchos (ya vienen en `h1`…`h3`), datos angostos y tabulares con `.u-dato`. Tamaños `--t-1`…`--t-10`; nada por debajo de 12 px. Espacios `--e-1`…`--e-8`.
- **Texto:** rioplatense con voseo, frases cortas, sin mayúsculas en cada palabra. Los botones dicen lo que hacen («Montar el piso», no «Aceptar») y el aviso repite el verbo («Piso montado»). Números con `dinero`, `num`, `tiempo` de `@core/util/format`.
- **Movimiento:** 120 a 240 ms, para mostrar qué cambió. Se apaga solo con «menos movimiento» si usás transiciones de CSS.

**No hagas:** grillas de tarjetas iguales con sombra, filas de cuatro números grandes, rótulos en mayúsculas con espaciado sobre los títulos, brillos de neón, degradados de adorno, emojis, íconos al lado de cada título, medidores circulares, textos que explican la pantalla.

## Tamaños

PC primero: diseñá a 1440×900 y revisá 1920×1080. Entre 760 y 1179 el riel pasa a íconos y aparecen solapas. Celular (≤759): barra abajo, una columna, objetivos de 44 px. No se recorta ninguna función; se reordena. `useMobile()` y `useCompact()` si el CSS no alcanza. A 360 px no puede haber desplazamiento horizontal, salvo dentro de `.u-scroll`.

## Teclado y accesibilidad

`useHotkeys([{ k: 'n', label: 'Nuevo proyecto', group: 'Pantalla', run }])`: se anuncian solos en «?». Reservadas: espacio, d, 1 a 6, c, f, /, ?, ctrl+k, ctrl+s. Todo se puede hacer con teclado, el foco se ve, y ningún dato depende sólo del color.

## Antes de entregar

`npx tsc --noEmit` limpio en tu carpeta · capturas a 1440×900, 1920×1080 y 390×844 miradas con Read · con equipo claro y oscuro · con la lista vacía y con 30 filas · nombres largos · sin errores en consola · la acción principal probada de punta a punta.
