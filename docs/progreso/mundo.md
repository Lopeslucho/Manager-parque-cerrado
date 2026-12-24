# Progreso: mundo (src/core/mgmt/world/) · CERRADO el 24-dic-2026
Qué es: todo lo que pasa alrededor de las carreras. Entrada: `index.ts` (`subsystem` con los ganchos diarios, semanales y de sesión + `worldApi`). Archivos: agenda (23 actividades), weekend (4 huecos del finde), events y storylines (motor), mail (elegir y vencer correos), hooks (acciones que llaman los textos), effects, press, news, politics + proposals (31), legal, intel, climate, manager (rasgos y oficio), rivals + rivalMoves (jefes con memoria), commitments, voices (8 voces), horizon, documentary, achievements, late (hoja contra ciclos), vars, ctx, content + wire (textos).
Textos: `wire.ts` ya usa EVENTS, STORYLINES, actorVars y voiceLine. El resto SE ACTIVA SOLO al existir el archivo con ese nombre exportado: content/press/index.ts (pickPress, pressHeadline), content/news/index.ts (pressArticle, writeNews), content/agenda.ts (AGENDA), achievements.ts (ACHIEVEMENTS), documentary.ts (MOMENTS). Formas exactas en `content.ts`. Sólo con Vite/vitest; con tsx quedan los de repuesto.
HOY SIN TEXTOS DE PRENSA NO HAY RUEDAS DE PRENSA NI NOTAS LARGAS: es lo más importante que falta y es de guion-prensa.
Pruebas: `npx vitest run tests/mgmt/world` (world, world-season, world-texts; este último revisa los textos reales a medida que llegan). Informe: `npx tsx tools/balance/world-report.ts [años] [equipos] [semilla]`.
Medido (2 años, 3 equipos, 54 sucesos y 32 historias reales): 1,2-1,3 decisiones por semana (máx. 6, una semana de 312 con más de 5), 30 sucesos por año sin repetir, 21-23 historias, 5-8 propuestas aprobadas de 16-18. Con el banco de prueba había 10 ruedas de prensa por año sin preguntas repetidas.
Falta o es de otros:
- UI: mostrar lo que exporta index.ts y no está en WorldApi (`proposalCatalog`, `readings`, `suggest`, `documentary`, `bossMemory`, `commitText`, `memoryText`, `INTEL`, `PERKS`); pantallas enlazadas: documentary, voices, commitments, achievements, politics, agenda. El texto de los huecos del finde viene en `slots[].outcomeKey`.
- Resuelto por `gestion` el 24-12: premios leen `politics.concorde.shares` y `world:concorde.bonusM` (más `world:concorde.bonusTeam`); personas respeta `world:pact.<equipo>`; `checkPacts` miraba los pases viejos y no veía la ruptura; el patrocinador principal lo anuncia sólo negocio.
- tecnica: el parte semanal dice «proyecto de el alerón»; falta contraer.
- guion: textos de motivos `mor.backed/notBacked/promiseKept/promiseBroken`, `press.*`, `agenda.*`, `board.promise*/scandal`, `led.*`.
- Sin disparador todavía: frases `teamOrder` de las voces (falta saber en el resultado si hubo orden de equipo).
Decisiones:
- `applyPassedProposals(s, regs)` la llama núcleo en cada nextRegs nuevo; lo aprobado para el nextRegs vigente lo aplica mundo. Sedes se cierran el 15-sep. 12.ª escudería no se aprueba.
- `climateMods(s,team)` → {pace,pit,reliability,dev}; `raceBoosts(s)` → {strategy,setup} 0-10. Volver legal una pieza: `tech.legalise` (nunca multiplicar `stats`, es el aporte total).
- Correos: `biz:*` → business.handleBusinessAction, `people:*` → people.peopleAction, `w:*` interno, sin prefijo → hooks. Acción nueva `promise:<tipo>[:años]`.
- Memoria de las voces: `signo|hecho|disparador|variables`; leer siempre con `memoryText`.
- Comisión 2026 real: normal 4 de 11 equipos + FIA + FOM; súper 6. Protesta: depósito 20.000 €; apelación + 5.000 €.
