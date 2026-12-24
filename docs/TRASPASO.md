# Traspaso: estado del proyecto y cómo seguir

Escrito el 24-12-2026. Para quien retome el trabajo (persona o agente) sin haber visto lo anterior.
Leé primero `AGENTS.md` (reglas) y después esto.

## 1. Qué es y en qué punto está
«Parque Cerrado» es un simulador de jefe de equipo de F1 para navegador: gestión completa (fábrica, plata, gente, política, prensa, academia) y carreras en 3D con mapa táctico, a distancia completa y acelerables. Arranca en 2026 con datos reales.

**Ya anda un ciclo completo en PC con el motor real:** nueva partida → firmar → escritorio → decidir → avanzar días → fin de semana corrido por tu gente → informe con causas → siguiente fecha. **Todavía no se puede dirigir una carrera en vivo:** esa pantalla es un cartel, aunque el motor corre y el mapa 2D está escrito. Faltan pantallas, todo el sonido, el circuito en 3D, textos de prensa y equilibrar.

## 2. Estado por parte
La nota de cada área en `docs/progreso/` tiene el detalle y las decisiones; el encargo completo está en `docs/encargos/`.

| Parte | Carpeta | Estado |
|---|---|---|
| Datos 2026, historia, circuitos, F2/F3 | `src/core/data/json` | **Terminado** y validado |
| Diseño de juego | `docs/DISENO-JUEGO.md` | **Terminado** |
| Núcleo (partida, días, temporada, API) | `src/core/mgmt` | Completo y conectado; 7 temporadas seguidas sin errores. Falta correr todas las pruebas tras el último cambio, el balance a 10 años y `bots.ts` |
| Técnica y fábrica | `src/core/mgmt/tech` | Completo, 30 pruebas pasan. Falta: Mercedes sale campeón 8 de 8 en 2026, concepto audaz algo favorecido, unas 75 claves sin texto |
| Pilotos, staff, mercado, academia | `src/core/mgmt/people` | Completo, 25 pruebas pasan; 20 años sin butacas vacías. Falta: firmas del 1/1 por encima de `salaryBudget`, juveniles reales que crecen de más, repetir los 20 años tras el último cambio |
| Finanzas, patrocinadores, directorio | `src/core/mgmt/business` | Completo, 33 pruebas pasan. **Balance sin cumplir:** un equipo chico bien manejado no crece (Haas quiebra en 2030); primero arreglar en `people` que el 1/1 firma pilotos por encima de `salaryBudget` |
| Agenda, prensa, política, historias, logros | `src/core/mgmt/world` | **Terminado**, 43 pruebas pasan. Los textos que falten se activan solos al crear el archivo (ver `wire.ts` y su nota) |
| Motor de carrera: física | `src/core/engine` | Corre carrera y clasificación completas; guardar y restaurar da idéntico (Monza, 14 vueltas). Falta calibrar y no tiene tests. Sin probar: sprint, lluvia completa, simulacro, `whatIf` |
| Motor de carrera: clima, estrategia, dirección, prácticas y clasificación | `src/core/engine` | Escrito y conectado. Paradas altas; varias funciones para el jugador nunca probadas (ver `PENDIENTES.md`) |
| Textos: historias y personajes | `src/content` | 32 historias, 54 de 130 sucesos, ocho voces. Faltan sucesos, correos, cuaderno, compromisos, documental |
| Textos: prensa y radio | `src/content/press`, `news`, `race` | **Sin empezar:** hoy el juego no tiene conferencias |
| Interfaz base (kit, armazón, guardado) | `src/ui/kit`, `src/ui/shell`, `src/app` | **Lista**; guía en `docs/UI-GUIA.md` |
| Pantallas | `src/ui/screens` | Hechas: `titulo`, `nueva`, `escritorio`, `correo`, `cargar`, `opciones`, `calendario`, `desafios`, `creditos`; primera versión: `auto`, `desarrollo`, `mercado`. En curso: `carrera` y `finde` (ver su nota). El resto es un cartel |
| Trazados | `public/tracks` | Los 24 circuitos de 2026 más Imola, con trazado, altura, sectores y boxes. Faltan escenas 3D (terreno, edificios, árboles) y los circuitos extra. En 7 la calle de boxes se encima con la pista (ver su nota) |
| Auto 3D | `tools/blender`, `public/models/car.glb` | Modelo provisorio usable; falta la pasada de calidad, renders y safety car |
| Render de autos | `src/render/cars` | Carga, decoración por equipo e instancias funcionan; faltan animación fina, cámaras y efectos |
| Render del circuito | `src/render/world` | Sólo contratos; faltan `corridor` y `cameraSpots` (son los 2 únicos errores de `tsc`) |
| Audio (motores, música, ambiente, radio hablada en español) | `src/audio` | Sin empezar en el repo |
| Arte de fábrica y pista (retratos, fondos) | `public/img` | Sin empezar |
| Herramientas y repos | `docs/HERRAMIENTAS.md` | Sólo gráficos, y a medias. Sonido y voces sin investigar |

## 3. Números para saber si anda bien
Motor de carrera, última medición (sólo 12 carreras, mucho ruido) contra 2026 real: sobrepasos 69 contra 47 (Mónaco 34 contra 4), abandonos 3,1 contra 4,0, paradas 2,0 contra 1,56, victorias desde la pole 42 % contra 65 %, contactos unos 12 contra unos 3 (estimado). Cerca del real: accidentes 1,1 contra 1,2 y ritmo limpio. Se mide con `tools/balance/engine-*.ts`.
`quickResult` (simulación rápida) ya está calibrada: pole gana 52 %, paradas 1,54, adelantamientos 44, SC 51 %.
La fuente de comparación es `src/core/data/json/calib2026.json`.

## 4. Orden recomendado para seguir
1. **Completar el ciclo jugable:** `correo`, `opciones` y `cargar`; después `finde` y `carrera` en vivo con mapa 2D (`docs/progreso/pantallas-carrera.md` tiene el plan). Es lo que más valor da.
2. **Calibrar el motor** con §3 y resolver `docs/progreso/PENDIENTES.md`, que junta lo que cada parte le pide a las otras.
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
- **Calendario:** el juego usa el de 24 fechas planificado para 2026, porque la carrera empieza en enero de 2026.
- **Estimado, no real:** atributos, sueldos, varios cargos de staff, reglamento 2027-2030. Está anotado en `src/core/data/json/research/`.
- **Licencias, por decidir:** los trazados de `public/tracks` salen de OpenF1 (CC BY-NC-SA, no comercial) y la numeración de curvas de MultiViewer (sin licencia conocida), y el repo es público. Revisá `docs/creditos/` antes de publicar.
- **El repositorio es público.** No subas claves ni datos personales.
- **Guardado en la nube** (`src/app/cloud.ts`): pensado para publicar en claude.ai. En otro sitio no hace nada y el juego guarda en el navegador.

## 6. Para empezar en otra herramienta
1. Cloná el repositorio y corré `npm install`, `npm run typecheck` y `npm run dev`.
2. Abrí `/?muestra#muestrario` y `/?muestra#auto` para ver el estilo ya aprobado.
3. Primer pedido sugerido:

> Leé AGENTS.md, docs/TRASPASO.md, docs/REGLAS-DEL-JUEGO.md, docs/DISENO-JUEGO.md y docs/UI-GUIA.md. Contame en diez líneas qué entendiste y qué está roto hoy, corriendo `npm run typecheck` y `npm test`. Después empezá por el punto 1 de la sección 4. Mostrame capturas antes de seguir con lo demás.
