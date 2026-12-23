# Parque Cerrado — diseño y arquitectura

Simulador de mánager de F1 en navegador (PC y celular). Criterios del usuario: `docs/REGLAS-DEL-JUEGO.md`. Leelo primero.

## 1. Fantasía y bucle

Sos el jefe de equipo. El recurso más escaso es **tu tiempo**: cada semana tenés pocas ranuras de agenda y siempre hay más frentes que horas.

**Bucle semanal (fábrica):** leer el correo → decidir (piezas, plata, gente, política) → planificar la agenda → avanzar días → consecuencias.
**Bucle de fin de semana:** objetivo → prácticas (puesta a punto, tandas, datos) → clasificación → estrategia → carrera en vivo → informe que explica qué pasó → prensa → directorio.
**Bucle anual:** presentación y tests → plan de piezas vs. auto del año próximo → silly season → premios, reglamento nuevo, presupuesto y objetivos nuevos.
**Bucle de carrera profesional:** reputación → ofertas de otros equipos, despidos, títulos, academia que da frutos a los 5-8 años.

Principios: toda decisión tiene costo y alguien queda disconforme; la información es imperfecta (estimaciones con margen, correlación túnel/pista, rumores); las consecuencias llegan semanas después y se explican; la IA cumple las mismas reglas.

### Tensiones que deben existir (para todos los sistemas)
- Pieza ahora ↔ auto del año que viene ↔ tope de gastos ↔ repuestos si chocan.
- Horas de túnel que bajan si te va bien (escala ATR).
- Primer piloto ↔ armonía; juvenil barato ↔ puntos ya; estrella cara ↔ presupuesto.
- Patrocinador que paga mucho ↔ objetivos y eventos que comen agenda y cansan pilotos.
- Motor cliente ↔ de fábrica; sanción de grilla ahora ↔ riesgo de rotura después.
- Interpretar el reglamento al límite ↔ protesta o directiva técnica.
- Decir la verdad a la prensa ↔ mantener unido el garaje ↔ calmar al directorio.
- Retener a tu director técnico ↔ que un rival lo tiente; receso obligatorio («gardening leave») real de 6-12 meses.

## 2. Arquitectura

TypeScript estricto + Vite + React 19 + three.js + Zustand. Sin servidor: todo corre en el navegador. Sale como sitio estático de archivos propios (CSP: scripts, fuentes, imágenes y audio sólo propios; nada de hosts externos).

```
src/core/types/      contratos compartidos (dueño: main; pedir cambios)
src/core/data/       json reales + index.ts (carga tipada)
src/core/engine/     motor de sesión: física, neumáticos, energía, clima, IA de estrategia, dirección de carrera
src/core/mgmt/       simulación de gestión (funciones puras que mutan GameState)
src/core/util/       rng.ts, math.ts, dates.ts, format.ts
src/content/         textos en español: correos, prensa, historias, radio, ayudas
src/render/          escena 3D (pista, autos, cámaras, efectos)
src/audio/           AudioDirector
src/app/             store, guardado, bucle de carrera en vivo, arranque
src/ui/              sistema de diseño (kit/), pantallas (screens/), carrera (race/)
public/              tracks, models, img, audio
tools/               scripts (geo, blender, audio, balance)
tests/               vitest
```

- `GameState` (types/game.ts) es JSON puro. Las funciones de `mgmt` lo **mutan** y devuelven `ActionResult`. La interfaz nunca lo muta directo: usa `src/core/mgmt/api.ts`.
- RNG: `src/core/util/rng.ts` con estado en `state.rng`. El motor usa su propia semilla derivada.
- El motor (`SessionSim`, types/session.ts) corre en el hilo principal con tick fijo de 0,1 s; el render interpola. El mismo motor corre sin dibujar para «simular». 22 autos × carrera completa sin dibujar debe tardar < 1,5 s en PC y < 5 s en celular.
- Guardado: IndexedDB + export/import; `version` + migraciones.
- Textos: el núcleo emite claves + variables; `src/content` las convierte en español. Los correos se generan ya redactados al crearlos.

## 3. Subsistemas de gestión (src/core/mgmt)

| Archivo(s) | Dueño | Qué hace |
|---|---|---|
| `newgame.ts`, `advance.ts`, `season.ts`, `weekend.ts`, `standings.ts`, `regs.ts`, `penalties.ts`, `scenarios.ts`, `records.ts`, `api.ts`, `save.ts` | núcleo | crear partida, avanzar días, armar sesiones, aplicar resultados, cambio de año |
| `tech/` | técnica | piezas, proyectos, ATR, fabricación, instalaciones, motoristas, unidades de potencia, auto del año próximo, IA técnica |
| `people/` | personas | pilotos y staff: contratos, negociación, moral, egos, crecimiento, retiro, mercado IA, academia, F2/F3, ojeadores, plantel de boxes |
| `business/` | negocio | finanzas, tope de gastos, patrocinadores, directorio/dueños, premios, reputación, afición, préstamos, venta del equipo |
| `world/` | mundo | agenda, historias encadenadas, prensa, noticias, rumores, política, protestas, espionaje, logros, efectos declarativos (`effects.ts`) |

Cada carpeta exporta en su `index.ts`: `init(state)`, `onDay(state)`, `onWeek(state)`, `onMonth(state)`, `onSessionDone(state, result)`, `onRoundDone(state)`, `onSeasonEnd(state)`, `onSeasonStart(state)` (las que use) más sus acciones de jugador. `advance.ts` las llama en ese orden: tech, people, business, world.

### Economía de referencia (2026, M USD)
Tope de gastos ~215; presupuestos operativos 220-450; premios por posición ~70-165 más bonos; piloto top 30-70; director técnico 3-8; unidad de potencia cliente ~17-20; alerón delantero ~0,15-0,3 por unidad; piso ~0,2-0,4; choque fuerte 1-3. Los datos finos salen de `regs.json`.

### Rendimiento
`CarRatings` por área en escala abierta 0-100. El motor las traduce a física. Mejora típica por paquete mayor: 0,10-0,25 s/vuelta; menor: 0,03-0,08. Desarrollo de temporada de un equipo grande: ~0,8-1,2 s. Rendimientos decrecientes; ~20-25 % de las piezas no correlacionan del todo.

## 4. Traits de pilotos {#traits}
`rainMaster, qualyBeast, tyreWhisperer, lateBraker, streetFighter, crasher, iceCold, hothead, teamPlayer, egoist, fanFavourite, techSavvy, slowStarter, rocketStart, comebackKid, moneyDriven, loyal, partyLife, workaholic, politician, mediaShy, mentor, injuryProne, sundaySpecialist, consistentPoints, homeHero`

## 5. Identidad visual

**Idea:** el muro de boxes de noche y los papeles del comisario. Sobrio, técnico, nada de neón ni degradados violetas.
- **Tipografía:** una sola familia variable, **Archivo** (fundición Omnibus-Type, Buenos Aires; npm `@fontsource-variable/archivo` con eje de ancho). Títulos en Archivo Expanded 700-800; interfaz en ancho normal; tablas de tiempos en Archivo Condensed con cifras tabulares.
- **Base oscura asfalto** (neutra, apenas cálida): `--asf-0 #0f1011`, `--asf-1 #17191b`, `--asf-2 #1f2224`, `--asf-3 #2a2e31`, línea `#363b3f`, texto `#f1f2ef`, texto-2 `#abb1b3`, texto-3 `#7c8488`.
- **Acento = color del equipo del jugador** (`--equipo`, `--equipo-2`, con variante de contraste calculada). Es el único color decorativo: cambia toda la interfaz según a quién dirigís.
- **Colores funcionales reservados** (nunca decorativos): violeta `#b86bff` mejor absoluto, verde `#38d27a` mejor personal, amarillo `#ffd12e` sin mejora/precaución, rojo `#ff4a3d` peligro/pérdida, azul `#4aa8ff` info/bandera azul. Compuestos: blando rojo, medio amarillo, duro blanco, intermedio verde, lluvia azul.
- **Documentos** (contratos, decisiones de la FIA, informes del directorio) en papel claro `#efece4` con tinta `#17191b`, como los PDF de los comisarios.
- **Firma: el precinto.** Las decisiones irreversibles (firmar, homologar, cerrar puesta a punto, votar) se confirman con un precinto de parque cerrado que se cierra, con sonido. Es el único gesto teatral de la interfaz.
- Esquinas casi rectas (2-4 px), líneas finas, tablas densas pero legibles, poca tarjeta. Números grandes sólo donde se decide algo. Sin emojis: íconos SVG propios de trazo 1,75.
- Celular: barra inferior de 5, contenido en una columna, blancos táctiles ≥ 44 px, texto ≥ 13 px. PC: riel izquierdo + barra superior (fecha, caja, tope de gastos, próximo GP, botón **Avanzar**).
- Movimiento sobrio (150-250 ms), respeta `prefers-reduced-motion`.
- Voz de la interfaz: voseo, directa, sin mayúsculas gritadas ni relleno; los botones dicen lo que pasa («Fabricar 2 alerones»), el aviso confirma con las mismas palabras.

## 6. Rendimiento y calidad
- Celular gama media: ≥ 30 fps en carrera con calidad automática (LOD, sombras, resolución dinámica). Descarga inicial < 4 MB; circuitos, música y modelos se cargan al necesitarlos.
- Toda pantalla usable a 360×640 y a 1440×900.
- Pruebas: temporada completa sin errores, 10 temporadas seguidas sin deriva económica ni deportiva, resultados 2026 estadísticamente creíbles.

## 7. Librerías aprobadas
three 0.187 (la última que admite postprocessing), `postprocessing` (Zlib; bloom, SMAA, corrección de color, viñeta), `n8ao` (CC0; oclusión ambiental, sólo PC), `three/examples/jsm` (GLTFLoader, MeshoptDecoder, Sky, etc.), react, zustand, `uplot` (MIT; telemetría y evolución), `idb` (ISC; guardado), `fflate` (MIT; comprimir partidas y binarios), `lucide-react` (ISC; íconos de base, trazo 1.75; los propios de F1 se dibujan aparte), `@fontsource-variable/archivo` (OFL). TUMFTM/race-simulation y laptime-simulation (LGPL-3.0) sólo como referencia de física y parámetros publicados: no copiar código. No sumar otras sin pedirlo.

## 8. Diseño de juego
`docs/DISENO-JUEGO.md` es parte del diseño y **se implementa completo**: I1-I10 y M1-M12 obligatorios, S1-S6 si alcanza. Los tipos ya incluyen todo. Pantallas nuevas: `cuaderno` (decisiones y compromisos), `documental`.
