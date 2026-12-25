# Traspaso: estado del proyecto y cómo seguir

Escrito el 24-12-2026. Para quien retome el trabajo (persona o agente) sin haber visto lo anterior.
Leé primero `AGENTS.md` (reglas) y después esto.

## 1. Qué es y en qué punto está
«Parque Cerrado» es un simulador de jefe de equipo de F1 para navegador: gestión completa (fábrica, plata, gente, política, prensa, academia) y carreras en 3D con mapa táctico, a distancia completa y acelerables. Arranca en 2026 con datos reales.

**Ya se juega un fin de semana entero en PC con el motor real:** nueva partida → firmar → escritorio y correo → decidir → avanzar días → práctica, clasificación y carrera en vivo con mapa 2D (o que la corra tu gente) → informe con causas → siguiente fecha. Se guarda y se sigue, también a mitad de carrera. La carrera también se ve en 3D y tiene sonido y radio hablada. **Faltan** probar el 3D con una placa de video, terminar las imágenes, una prueba general de una temporada entera y pulir.

## 2. Estado por parte
La nota de cada área en `docs/progreso/` tiene el detalle y las decisiones; el encargo completo está en `docs/encargos/`.

| Parte | Carpeta | Estado |
|---|---|---|
| Datos 2026, historia, circuitos, F2/F3 | `src/core/data/json` | **Terminado** y validado |
| Diseño de juego | `docs/DISENO-JUEGO.md` | **Terminado** |
| Núcleo (partida, días, temporada, API) | `src/core/mgmt` | Completo; `tests/mgmt` pasa 168 de 168. A 10 años: 4 a 6 pilotos campeones, sin trucos que ganen siempre (`gestion.md`) |
| Técnica y fábrica | `src/core/mgmt/tech` | Completo, 30 pruebas pasan. Falta: Mercedes sale campeón 8 de 8 en 2026, concepto audaz algo favorecido, unas 75 claves sin texto |
| Pilotos, staff, mercado, academia | `src/core/mgmt/people` | Completo; ya firma dentro del presupuesto. Falta: F2 y F3 crecen de más hasta 2029 |
| Finanzas, patrocinadores, directorio | `src/core/mgmt/business` | Completo. Haas bien llevado pasa de 8,7.º a 6,3.º en 6 años y descuidado cae a 10,7.º. Falta: Haas en manos de la IA se hunde en 2 de 4 partidas largas (`gestion.md`) |
| Agenda, prensa, política, historias, logros | `src/core/mgmt/world` | **Terminado**, 43 pruebas pasan. Los textos que falten se activan solos al crear el archivo (ver `wire.ts` y su nota) |
| Motor de carrera completo (física, clima, estrategia, dirección, prácticas, clasificación) | `src/core/engine` | Calibrado contra 2026, 35 pruebas. Falta: 5.º en clasificación lejos (nivel de equipos en `teams.json`) y pocos pases en Mónaco, Madring y Las Vegas (`motor.md`) |
| Textos: historias y personajes | `src/content` | 32 historias y 182 sucesos, 26 con consecuencias a largo plazo. Faltan correos de plantilla, escenarios y dueños (`guion-historias.md`) |
| Textos: prensa, noticias, radio y ayuda | `src/content/{press,news,race,help}` | **Completo:** 190 preguntas, 187 claves de noticias, unas 800 frases de radio y relato, 150 términos de ayuda. 152 frases esperan conectarse a su voz (`audio-frases.md`) |
| Interfaz base (kit, armazón, guardado) | `src/ui/kit`, `src/ui/shell`, `src/app` | **Lista**; guía en `docs/UI-GUIA.md` |
| Pantallas | `src/ui/screens` | **Completas,** con segunda pasada, ayudas, logros y documental. Faltan algunos clics sin probar (`pantallas.md`) |
| Trazados y escenas | `public/tracks` | **Terminado:** 24 circuitos de 2026 más Imola con trazado, terreno, edificios, agua y árboles reales (29 MB). En 7 la calle de boxes se encima con la pista (`geodatos.md`) |
| Auto 3D | `tools/blender`, `public/models` | Modelo, decoraciones de los 11 equipos y Safety Car hechos; falta poner `safetycar.glb` en la pista (`PENDIENTES.md`) |
| Render de autos | `src/render/cars` | Funciona en carrera, con cámaras y efectos. Falta animación fina |
| Render del circuito | `src/render/{core,world}` | Funciona y está montado en la carrera: día, noche, lluvia, cuatro calidades, siete cámaras. Falta medir fluidez con placa de video, explanadas vacías en los callejeros, Safety Car y mecánicos de cerca (`pista3d.md`) |
| Audio (motores, música, ambiente, radio hablada en español) | `src/audio`, `public/audio`, `tools/audio` | Funciona en carrera: motores, ocho músicas, efectos y radio con nueve voces. Está medido, pero nadie lo escuchó. Falta probar en carrera las cinco voces nuevas y revisar la mezcla (`audio.md`) |
| Arte (autos, ambientes, cascos, trofeos, portada) | `public/img`, `tools/blender` | Guiones listos y conectados; una cola de 107 renders los va generando sola (`arte.md`). Falta mirar los finales. Campus en 3D sin empezar |
| Herramientas y repos | `docs/HERRAMIENTAS.md` | Sólo gráficos, y a medias. Sonido y voces sin investigar |

## 3. Números para saber si anda bien
Motor de carrera contra lo real: gana la pole 52 % (56 % en 2019-25, 65 % en 2026), lidera la vuelta 1 el 69 % (72 y 60 %), paradas 1,53 (1,54), abandonos 3,9 (4,1), vuelta con VSC 1,35 (1,345), pases 38-40 (47), 5.º en clasificación a 0,80 % de la pole (0,54). El pronóstico de llegada erra 1,09 puestos. Se mide con `tools/balance/engine-*.ts`.
`quickResult` (simulación rápida) ya está calibrada: pole gana 52 %, paradas 1,54, adelantamientos 44, SC 51 %.
La fuente de comparación es `src/core/data/json/calib2026.json`.

## 4. Orden recomendado para seguir
1. **Arte:** revisar los renders que hizo la cola y rehacer los flojos (`arte.md`).
2. **Motor:** batería que casi no cambia el tiempo, ruido de clasificación, pases bajo Safety Car, plancha de 8 mm (`PENDIENTES.md`).
3. **Carrera en 3D:** lo que quedó sin mirar de la «Vista 3D» en `pantallas-carrera.md` y lo que falta en `pista3d.md`.
4. **Audio:** conectar el campo `dice`, grabar `audio-frases.md`, probar las voces nuevas y escuchar todo (`audio.md`).
5. **Prueba general:** una temporada entera jugada con clics, en PC y celular.
6. **Gestión:** lo que sigue en `gestion.md`.
7. **Campus** de la fábrica en 3D (`docs/encargos/arte-fabrica.md`, punto 1).
8. **Pruebas** en PC y celular, créditos en pantalla y publicación. Es un sitio estático: `npm run build` deja todo en `dist/`.

Conviene trabajar **con 2 agentes como mucho y sin pausas**: cada uno que retoma relee todo y gasta mucho. Con una tarea por área y leyendo su nota de progreso alcanza.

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
