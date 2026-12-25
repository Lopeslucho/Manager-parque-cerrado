# Traspaso: estado del proyecto y cómo seguir

Escrito el 24-12-2026 y puesto al día el 25-12 a las 16:30 (hora argentina). Para quien retome el trabajo (persona o agente) sin haber visto lo anterior.
Leé primero `AGENTS.md` (reglas) y después esto.

## 1. Qué es y en qué punto está
«Parque Cerrado» es un simulador de jefe de equipo de F1 para navegador: gestión completa (fábrica, plata, gente, política, prensa, academia) y carreras en 3D con mapa táctico, a distancia completa y acelerables. Arranca en 2026 con datos reales.

**Ya se juega un fin de semana entero en PC con el motor real:** nueva partida → firmar → escritorio y correo → decidir → avanzar días → práctica, clasificación y carrera en vivo con mapa 2D (o que la corra tu gente) → informe con causas → siguiente fecha. Se guarda y se sigue, también a mitad de carrera. La carrera también se ve en 3D y tiene sonido y radio hablada. **Faltan** ver el 3D en movimiento con una placa de video, escuchar el sonido, el celular de punta a punta y pulir.

## 2. Estado por parte
La nota de cada área en `docs/progreso/` tiene el detalle y las decisiones; el encargo completo está en `docs/encargos/`.

| Parte | Carpeta | Estado |
|---|---|---|
| Datos 2026, historia, circuitos, F2/F3 | `src/core/data/json` | **Terminado** y validado |
| Diseño de juego | `docs/DISENO-JUEGO.md` | **Terminado** |
| Núcleo (partida, días, temporada, API) | `src/core/mgmt` | Completo; `tests/mgmt` pasa 175 de 175. 18 partidas de 3 años y 3 de 7 sin trabas ni valores imposibles (`tools/balance/fuzz.ts`) |
| Técnica y fábrica | `src/core/mgmt/tech` | Completo, 30 pruebas pasan. Falta: Mercedes sale campeón 8 de 8 en 2026, concepto audaz algo favorecido, unas 75 claves sin texto |
| Pilotos, staff, mercado, academia | `src/core/mgmt/people` | Completo; ya firma dentro del presupuesto. Falta: F2 y F3 crecen de más hasta 2029 |
| Finanzas, patrocinadores, directorio | `src/core/mgmt/business` | Completo. Un equipo hundido puede conseguir un socio. Falta: un Haas bien llevado no sube de 8.º-9.º, y los equipos cambian 5 puestos o más en un año demasiado seguido (5-7 % contra 1,2 % real) (`gestion.md`) |
| Agenda, prensa, política, historias, logros | `src/core/mgmt/world` | **Terminado**, 43 pruebas pasan. Los textos que falten se activan solos al crear el archivo (ver `wire.ts` y su nota) |
| Motor de carrera completo (física, clima, estrategia, dirección, prácticas, clasificación) | `src/core/engine` | Calibrado contra 2026, 35 pruebas. Lluvia, batería, clasificación y rectas largas corregidas el 25/12. Falta: afinar pases en Monza y Spa (de más), Barcelona, Zandvoort y Madring (de menos), y el VSC con lluvia (`motor.md`) |
| Textos: historias y personajes | `src/content` | 32 historias y 182 sucesos, 26 con consecuencias a largo plazo. Faltan correos de plantilla, escenarios y dueños (`guion-historias.md`) |
| Textos: prensa, noticias, radio y ayuda | `src/content/{press,news,race,help}` | **Completo:** 190 preguntas, 187 claves de noticias, unas 800 frases de radio y relato, 150 términos de ayuda. 152 frases esperan conectarse a su voz (`audio-frases.md`) |
| Interfaz base (kit, armazón, guardado) | `src/ui/kit`, `src/ui/shell`, `src/app` | **Lista**; guía en `docs/UI-GUIA.md` |
| Pantallas | `src/ui/screens` | **Completas** y jugadas con clics en PC (`prueba.md`). Falta el celular de punta a punta |
| Trazados y escenas | `public/tracks` | **Terminado:** 24 circuitos de 2026 más Imola con trazado, terreno, edificios, agua y árboles reales (29 MB) |
| Auto 3D | `tools/blender`, `public/models` | **Terminado:** modelo, decoraciones de los 11 equipos y del propio, Safety Car |
| Render de autos | `src/render/cars` | Funciona en carrera, con cámaras y efectos. Falta animación fina |
| Render del circuito | `src/render/{core,world}` | Funciona en la carrera: día, noche, lluvia, cuatro calidades, siete cámaras, callejeros con calles y parques. Falta medir fluidez y ver la calidad ultra con placa de video (`pista3d.md`) |
| Audio (motores, música, ambiente, radio hablada en español) | `src/audio`, `public/audio`, `tools/audio` | Funciona en carrera, con nueve voces y el muro. Está medido, pero nadie lo escuchó: falta revisar la mezcla y grabar `audio-frases.md` (`audio.md`) |
| Arte (autos, ambientes, cascos, trofeos, portada) y sede en 3D | `public/img`, `tools/blender`, `src/render/campus` | **Terminado:** 107 renders y la sede con sus ocho instalaciones, montada en la fábrica (`arte.md`) |
| Herramientas y repos | `docs/HERRAMIENTAS.md` | Sólo gráficos, y a medias. Sonido y voces sin investigar |

## 3. Números para saber si anda bien
Motor de carrera contra lo real (88 carreras secas): gana la pole 57 % (56 % en 2019-25, 65 % en 2026), pases 41 (39 comparables), Safety Car 44 % (48), VSC 61 % (70), abandonos 4,1 (4,1), paradas 1,55 (1,54), 5.º en clasificación a 0,66 % de la pole (0,54). El detalle y cómo se mide, en `motor.md`.
`quickResult` (simulación rápida) coincide con el motor en pases, pole y paradas; en cambios de líder da 2,6 contra 3,5.
La fuente de comparación es `src/core/data/json/calib2026.json`.

## 4. Orden recomendado para seguir
1. **Lo que cuente el usuario** después de jugar el link privado (`publicar.md`): fluidez del 3D, sonido y mezcla, lo que no entienda.
2. **Celular** de punta a punta y lo que falta en `prueba.md`.
3. **Gestión:** que llevar bien un equipo chico rinda más y menos saltos de puesto de un año a otro (`gestion.md`).
4. **Audio:** grabar `audio-frases.md` y corregir la mezcla (`audio.md`).
5. **Motor:** pases en Monza, Spa, Barcelona, Zandvoort y Madring; VSC con lluvia; prácticas 2 y 3 (`motor.md`).
6. **Antes de compartirlo con alguien más:** licencias de los trazados (`PENDIENTES.md`).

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
