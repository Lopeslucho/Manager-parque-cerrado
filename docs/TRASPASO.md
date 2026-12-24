# Traspaso: estado del proyecto y cómo seguir

Escrito el 24-12-2026. Para quien retome el trabajo (persona o agente) sin haber visto lo anterior.
Leé primero `AGENTS.md` (reglas) y después esto.

## 1. Qué es y en qué punto está
«Parque Cerrado» es un simulador de jefe de equipo de F1 para navegador: gestión completa (fábrica, plata, gente, política, prensa, academia) y carreras en 3D con mapa táctico, a distancia completa y acelerables. Arranca en 2026 con datos reales.

**Hoy no es un juego jugable todavía.** Están los datos, los motores de gestión y de carrera ya corren por separado y en pruebas, y la base visual está lista. Faltan la mayoría de las pantallas, el sonido, el 3D del circuito, y unir y equilibrar todo.

## 2. Estado por parte
La nota de cada área en `docs/progreso/` tiene el detalle y las decisiones; el encargo completo está en `docs/encargos/`.

| Parte | Carpeta | Estado |
|---|---|---|
| Datos 2026, historia, circuitos, F2/F3 | `src/core/data/json` | **Terminado** y validado |
| Diseño de juego | `docs/DISENO-JUEGO.md` | **Terminado** |
| Núcleo (partida, días, temporada, API) | `src/core/mgmt` | Funciona; faltan rendimiento de pruebas, balance a 10 años y bots tramposos |
| Técnica y fábrica | `src/core/mgmt/tech` | Funciona; en balance |
| Pilotos, staff, mercado, academia | `src/core/mgmt/people` | Funciona; en balance |
| Finanzas, patrocinadores, directorio | `src/core/mgmt/business` | Funciona; en balance |
| Agenda, prensa, política, historias, logros | `src/core/mgmt/world` | Funciona; falta conectar los textos definitivos |
| Motor de carrera: física | `src/core/engine` | Corre carreras completas; falta calibrar |
| Motor de carrera: clima, estrategia, dirección, prácticas y clasificación | `src/core/engine` | Hecho; falta conectar `createPlanner` en `modules.ts` y ajustar sanciones y paradas |
| Textos: historias y personajes | `src/content` | 32 historias; faltan sucesos, correos, cuaderno, compromisos, documental |
| Textos: prensa y radio | `src/content/press`, `news`, `race` | Apenas empezado |
| Interfaz base (kit, armazón, guardado) | `src/ui/kit`, `src/ui/shell`, `src/app` | **Lista**; guía en `docs/UI-GUIA.md` |
| Pantallas | `src/ui/screens` | Ver §4; la mayoría son un cartel provisorio (`index.tsx` corto) |
| Trazados | `public/tracks` | Los 24 circuitos de 2026 con trazado, altura, sectores y boxes; faltan escenas 3D (terreno, edificios, árboles) |
| Auto 3D | `tools/blender`, `public/models/car.glb` | Modelo provisorio usable; falta la pasada de calidad, renders y safety car |
| Render de autos | `src/render/cars` | Carga, decoración por equipo e instancias funcionan; faltan animación fina, cámaras y efectos |
| Render del circuito | `src/render/world` | Sólo contratos; faltan `corridor` y `cameraSpots` (son los 2 únicos errores de `tsc`) |
| Audio (motores, música, ambiente, radio hablada en español) | `src/audio` | Sin empezar en el repo |
| Arte de fábrica y pista (retratos, fondos) | `public/img` | Sin empezar |
| Herramientas y repos | `docs/HERRAMIENTAS.md` | Investigación en curso |

## 3. Números para saber si anda bien
Motor de carrera, última medición (muestra chica) contra 2026 real: sobrepasos 65 contra 47 (Mónaco 37 contra 4), abandonos 2,6 contra 4,0, paradas 1,86 contra 1,56, gana la pole 25 % contra 65 %, contactos 15 contra unos 3, ritmo limpio +6,1 % contra +6,25 %. **Lo que más falta:** que en Mónaco no se pase, que la pole valga más y menos contactos.
`quickResult` (simulación rápida) ya está calibrada: pole gana 52 %, paradas 1,54, adelantamientos 44, SC 51 %.
La fuente de comparación es `src/core/data/json/calib2026.json`.

## 4. Orden recomendado para seguir
1. **Cerrar un ciclo jugable mínimo:** título → nueva partida → escritorio → avanzar días → fin de semana → carrera con mapa 2D → informe → siguiente fecha. Todo con el motor real. Es lo que más valor da: a partir de ahí se puede probar.
2. **Calibrar el motor** con §3 y conectar prácticas y clasificación.
3. **Completar las pantallas** por área: `docs/encargos/pantallas-{auto,gente,negocio,temporada,carrera}.md` y `pantallas-comun.md`.
4. **Textos:** sucesos, correos, prensa y radio (`docs/encargos/guion-*.md`).
5. **3D:** `corridor` y `cameraSpots`, circuito, cámaras, clima; escenas de cada pista.
6. **Audio:** motores, ambiente, música y voces (`docs/encargos/audio.md`).
7. **Arte:** retratos ficticios de staff, fondos, renders por equipo.
8. **Balance:** 10 temporadas seguidas sin que nadie domine siempre ni se rompa la economía; bots tramposos (I8 en el diseño).
9. **Pruebas** en PC y celular, créditos en pantalla y publicación. Es un sitio estático: `npm run build` deja todo en `dist/`.

Conviene trabajar **de a pocos agentes y sin pausas**: cada uno que retoma relee todo y gasta mucho. Con una tarea por área y leyendo su nota de progreso alcanza.

## 5. Cosas que conviene saber
- **Rutas `/tmp/claude-0/...` en las notas:** eran carpetas de trabajo temporales y **no existen fuera de aquel equipo**. Los guiones propios que había ahí quedaron copiados en `tools/borradores/<área>/` tal cual, sin ordenar. Lo descargado (telemetría, mapas, fotos de referencia) no se guardó; los guiones de `tools/history`, `tools/geo` y `tools/season` indican de dónde se baja.
- **Los datos se generan:** no edites a mano los JSON si existe su generador en `tools/season`, `tools/history` o `tools/borradores/datos-circuitos` y `datos-juveniles`. Algunos generadores tienen rutas fijas de aquel equipo: hay que ajustarlas.
- **Ids de agentes** en `docs/progreso/README.md`: sólo sirven dentro de la sesión original de Claude.
- **Calendario:** el juego usa el de 24 fechas planificado para 2026, porque la carrera empieza en enero de 2026.
- **Estimado, no real:** atributos, sueldos, varios cargos de staff, reglamento 2027-2030. Está anotado en `src/core/data/json/research/`.
- **Licencias:** revisá `docs/creditos/` antes de publicar. Algunos datos de OpenF1 son de uso no comercial.
- **El repositorio es público.** No subas claves ni datos personales.
- **Guardado en la nube** (`src/app/cloud.ts`): pensado para publicar en claude.ai. En otro sitio no hace nada y el juego guarda en el navegador.

## 6. Para empezar en otra herramienta
1. Cloná el repositorio y corré `npm install`, `npm run typecheck` y `npm run dev`.
2. Abrí `/?muestra#muestrario` y `/?muestra#auto` para ver el estilo ya aprobado.
3. Primer pedido sugerido:

> Leé AGENTS.md, docs/TRASPASO.md, docs/REGLAS-DEL-JUEGO.md, docs/DISENO-JUEGO.md y docs/UI-GUIA.md. Contame en diez líneas qué entendiste y qué está roto hoy, corriendo `npm run typecheck` y `npm test`. Después empezá por el punto 1 de la sección 4: el ciclo jugable mínimo de punta a punta con el motor real. Mostrame capturas antes de seguir con lo demás.
