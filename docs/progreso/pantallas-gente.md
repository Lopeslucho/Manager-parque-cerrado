# pantallas-gente (src/ui/screens/{mercado,pilotos,personal,academia,boxes})

**Estado:** `mercado` hecha, compila y se ve. `pilotos`, `personal`, `academia` y `boxes` siguen siendo el cartel «se está armando» (sólo existe `pilotos/gente.ts`, que es la base de las cinco). Encargo: `docs/encargos/pantallas-gente.md` + `pantallas-comun.md`. Este archivo pasa de 25 líneas a pedido de `main`: es el traspaso.

## Hecho
- `pilotos/gente.ts`: ayudas para las cinco pantallas. Puerta `ask(nombre, respaldo, …args)` a la API; textos `texto(key,vars)` (primero el banco de contenido, después un diccionario propio porque faltan `neg.*`, `mkt.*`, `src.*`, `rum.*`, `sco.*`, `people.*` de guion-prensa); palabras para escalas (`animo`, `vinculo`, `quimica`, `credito`, `cansancio`, `ganas`); `ROL`, `APORTE` (qué aporta cada puesto), `PESA`, `ATR`, `RASGO`; lecturas `contractFor`, `seatOf`, `engineerOf`, `donde`, `openNegs`, `negFor`, `bidFor`, `retiring`, `fechas(s,id)` (cada carrera), `duelo(s,id,mate)`, `plantel(s,t,puesto)`, `staffRange`, `clausulas`, `promesa`, `promesaCon`, `promesaRiesgo`.
- `mercado/`: `index` (título = la respuesta, solapas), `Butacas` (asientos del año que viene con rumores y credibilidad), `Mesa` (negociación: etapas, contrato pide/ofrecés, promesas, lectura de la oferta, clima, paciencia, rivales, firma con precinto), `Listas` (pilotos y técnicos contra el tuyo), `Ojeadores` (destinos e informes), `Ficha` (`FichaPiloto`, `FichaStaff`: **reusalas** en `pilotos/<id>` y `personal/<id>` cuando la persona no es tuya; ya importa su CSS).
- `mercado/<x>`: x = `butacas|mesa|pilotos|personal|personal:<puesto>|ojeadores`, id de persona o id de negociación.
- Consultas: `marketDrivers`, `marketStaff(rol)`, `seatBoard`, `visibleAttrs`, `offerReading`, `agendaOptions`, `staffBuyout`, `superPoints`, `superLicenceOk`, `academyCost`. Acciones: `openNegotiation`, `offer`, `closeNegotiation(id, true|false)`, `planAgenda('recruit')`, `assignScout`.

## Verificado
- Con navegador y partida real: abrir charla con Lindblad → mandar oferta → 2 días → trato → firmar arrastrando el precinto → `nextContract` con Alpine 2027-28. Con un jefe de aerodinámica libre en Cadillac, hasta «hay trato» (no la firma).
- `tsc` limpio en mis carpetas. Sin desborde a 1440, 390 (mesa) y 360 (butacas, pilotos, ojeadores).
- Miré capturas de Alpine y Mercedes. De Ferrari, Cadillac, Alpine enero y octubre sólo miré la medida de desborde, no la imagen; el servidor recargaba por cambios ajenos y alguna pudo salir sobre la partida de muestra.

## Flojo o sin probar en `mercado`
- Sin mirar: 1920×1080, contraoferta con rechazo, «Echarme atrás», mandar un ojeador, listas vacías, `Mesa` con dos o más charlas, renovar a uno propio.
- `VIAJE` en `Ojeadores.tsx` copia costo y duración de `people/scouting.ts` a mano: pedir a personas que los exponga.
- Falta la segunda vuelta (tres defectos más grandes). Candidatos: la tabla de pilotos muestra todos los niveles muy juntos; el rumor «sigue» no explica quién lo dice sin abrir la ficha; la mesa en celular es larga y «Mandar la oferta» queda abajo de todo.

## Plan de las que faltan (una por vez, completa)
**pilotos** (`/<id>` ajeno → `FichaPiloto`). Título: lo que más urge («Colapinto quiere saber si sigue»). Comparación espejo entre los dos (`duelo`: clasificación, carrera, puntos, diferencia). Del elegido: contra lo esperado (`evalOf` −100..100, `expectedPos`, `LineChart` con `invertY`), ánimo con causas (`moraleLog`), vínculo con vos, compañero e ingeniero (`chemistry`, `duelHeat`), contrato en papel (`clausulas`, `releaseCost`), promesas (`promesaCon`, `renegotiate`). Reglas internas con `setHouseRules` y `Seal` (prioridad en boxes, devolver posición, pelear en pista, piezas nuevas; cambiarlas a mitad de año cuesta ánimo; no se puede en fin de semana). Decisiones: `planAgenda` `driverOneOnOne`/`driverDinner`, `setDriverStatus`, `swapDrivers`, `releaseDriver` (Seal), renovar → `mercado`.
**personal** (`/<id>` ajeno → `FichaStaff`). Organigrama: vos → técnica (dirección técnica → aero, diseño, rendimiento, motor), pista (deportivo → estrategia, un ingeniero por auto con su piloto, jefe de boxes), negocio (comercial, academia, ojeadores). Cada uno con la frase de `APORTE` y su puesto en la parrilla (`staffEffect` en todos los equipos, `FieldStrip`). Panel: contrato, ofertas de rivales (correo `staff`, opciones `people:matchStaff|letStaff`), renovar, `releaseStaff` + `staffReleaseCost`. Vacantes (`people:vac:<equipo>:<puesto>`) → `mercado/personal:<puesto>` o `promoteStaff`. Los que llegan (`next.team` = el tuyo, con receso).
**academia**. Escalera F3 → F2 → FP1/TPC → F1. Por juvenil: resultados, superlicencia x/40 (`superPoints`, `superLicenceOk`), techo como rango, promesas. Decisiones: `placeJunior(id, serie, equipo)` con `seatPrice` y `juniorTeamLevel`, `tpcTest` (20 días al año, `people:tpcDays:<equipo>`), `setRookieFP1` (`rookieEligible`, `rookieFP1Pending`), `signAcademy`, `releaseAcademy`; `academySlots`, `academyCost`; subirlo → `mercado`.
**boxes**. Distribución de paradas reales: `season.rounds[].results.RACE.classification[].pitTimes` (segundos detenido; normal 1,9-2,9, con error 3,6-13), comparada con la parrilla. `crewFor` → `{stopMean, stopSigma, errorProb}`. Dos cuadrillas con nombre, puesto, cansancio y errores (`pitCrews`, 21 puestos) dibujadas alrededor de un auto visto de arriba. `setPitTraining('speed'|'consistency'|'rest')`: cansancio +2,2 / +1,8 / −9 por semana. `planAgenda('pitStopPractice')`.

## Lo que encontré investigando (búsquedas web; no guardé los enlaces)
- F1 Manager: se critica que el contrato no explique el rechazo y sólo dé pistas rojo/ámbar/verde. Por eso la mesa dice qué pesa en contra y con cuánta seguridad lo leés.
- FM26: se critican exigencias que vuelven a cero y cláusulas innegociables ocultas. Por eso se ve todo lo que pide y queda el registro de lo dicho.
- Los tableros reales de fichajes abren con cuántas butacas quedan y separan confirmado de rumor.
- Una cuadrilla real son 20-22: tres por rueda, dos gatos, dos que sostienen, alerones, el que da la salida y gatos de repuesto.

## Cómo probar
- Servidor compartido en 5317 (no lo levanté yo). Playwright contra `/?muestra`, e inyectar una partida con `openGame(g, {dev:true, go:'escritorio'})` de `src/app/store.ts`. Ya armado en `/tmp/claude-0/s/446207330628/scratchpad/pantallas-gente/`: `shot.mjs` (capturas y acciones), `seal.mjs` (arrastra el precinto), `fix.ts` (genera partidas), `fx/*.json`. Es temporal: puede no estar.
- Si `window.T` da undefined, la página se recargó porque otro agente guardó un archivo: repetir.
