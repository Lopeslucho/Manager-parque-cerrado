# nucleo (src/core/mgmt/*.ts, src/core/data/index.ts) — al día 24-12-2026 (lo sigue `gestion`)
**Módulos.** Partida: newgame, scenarios (12), career, save (migrate, compact). Tiempo: advance (`passDay`, `advanceDay`, `advance`), season, regs. Carrera: weekend (`startWeekend`→`buildSession`→`applySession`→`finishWeekend`, `simulateWeekend(s, run, geom)`), stewards (M6/M7), penalties, standings, debrief, records, quickResult. Diseño: decisions (I1), horizon (I6), whatif (I10, M5). Unión: hooks (contrato y quién asienta cada gasto), subsystems, bridge (respaldos), common, defaults, augment (sólo campos de session.ts), api.
**Cómo se corre**
- `npx vitest run tests/mgmt` (147 casos, 46 s). `npx tsx tools/balance/season-report.ts --years 10 --seed 1` (`--engine` usa el motor real: nunca corrido entero).
- `npx tsx tools/balance/quick-report.ts 6 [equipo]`: modelo rápido contra 2026 real, 15 s. `bots.ts --years 5 --seeds 2`: compila, **nunca se ejecutó**.
**Informe de carrera (debrief.ts).** Cada auto se mide contra `expectedOrder`; las causas son enteros que suman `esperado − final` y lo menor se junta en un renglón (`topCauses`, máx. 3). El informe del equipo suma los dos autos y a las causas compartidas les pone «El equipo».
**quickResult, medido (6 temporadas, 125 carreras secas; juego / real):** pole gana 58 / 65 %, abandonos 17,9 / 18,3 %, por accidente 5,3 / 5,4, pases 49 / 47, cambios de líder 2,4 / 3,8, paradas 1,41 / 1,56, SC 50 / 48 %, VSC 62 / 70 %, roja 18 / 17 %, triunfos del campeón 11,7 / 13, brecha P10 1,26 / 1,52 y P22 3,98 / 5,17 %. Flojo: cambios de líder, paradas, y Audi suma 83 puntos contra 29 reales.
**Perillas de quickResult:** `day` y `own` en `prep` (variación por fecha), `CLEAN_AIR`, `pm` (mecánicos), `pc` (accidentes), evolución entre tandas 0,48, probabilidad de pase.
**Dificultad:** `aiQuality` (decisiones de la IA), `reportFog` (0,65 a 1,2: ancho de lo que ve el jugador), `boardMercy` (+24 a −12 de paciencia); 1 y 0 = exigente, que es el nivel de todas las mediciones. Sin prueba propia.
**Falta, en orden**
1. season-report a 10 años con 3 semillas y bots.ts (con «siempre a fondo» en el motor real).
2. Con `--engine`: ver que ninguna plancha de la IA pase de 1 y el desgaste de motor (daba 0,011 por carrera; debería dar cerca de 0,06; pedido a motor-fisica, result.ts `energy / 5200` → `/ 725`).
3. autopsy usa el modelo rápido: pasarla al motor (`Session.fork`) en un Worker. Rearma las tandas con juegos nuevos.
4. Textos en src/content para `hz.*` y `doc.*` (doc.provisional, penalty, gridPenalty, fine, scrutineering, summonsFuel/Plank, dsqFuel/Plank, final).
5. Toque de queda: cupo simplificado a 4 por año; el real es 6, 5 y 4 según el período.
**Decisiones:** `advanceDay` frena en la fecha del GP con `weekend`; sin equipo las carreras corren solas. `subsystems()` es función por los ciclos de importación. Flags propios con prefijo `core:`; el calendario siguiente va en `core:nextCal`. Prácticas vendidas: `biz.fp1Sold.<equipo>` = las que faltan (weekend.ts `planRookies`; sin prueba propia). `consultame` ya no se usa por defecto (salvo `staff`) y no tiene efecto propio.
