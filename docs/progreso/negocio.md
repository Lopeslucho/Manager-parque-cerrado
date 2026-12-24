# negocio (src/core/mgmt/business) — CERRADO con un objetivo de balance SIN cumplir
Hecho: `BusinessApi`, enganches, IA con las mismas reglas. tsc sin errores propios; `tests/mgmt/business.test.ts` 33/33. Fuentes en docs/creditos/negocio.md. Estado en `s.biz` (state.ts, ampliación de tipos).
Informe: `npx tsx tools/balance/business-report.ts --years 10 --seed 11 --team mclaren --detail haas` (~6 min; imprime al final). `--bot` = jefe prolijo; `--newteam solid`.
**Medido, 10 años, semillas 11 y 21 (McLaren del jugador, todo delegado):**
- Tope usado en 2035: grandes 87-96 %, medianos 82-93 %; en la 21, audi 56, racingbulls 60 y haas 72 %. Jefes de la IA que cambian: 1,5 por año. Echado el jugador: 1 y 1. Avisos 15 y 22, plazos 9 y 15, ventas 1 y 5.
- Pagos atrasados: 0 y 4 (haas 2029-30, racingbulls 2032-33). Administraciones: 0. Tope: ferrari 2030 menor 1,21 % y 2031 material 2,58 %; 2 faltas de forma.
- Último crónico (sem. 11): Haas 11.º casi siempre, 205→103 ingenieros, 38 % del tope. En la 21 lo compró un magnate y llegó a 107 M de caja.
**Medido, 5 años con `--bot`:** Haas 7-8-11-11-11 (1 administración, 2030); en la versión anterior 7-11-11-11-11 y despido. Pampa (equipo nuevo, bot anterior) 12.º los cinco años, atrasos 2030-31. **NO se cumple «un chico bien manejado crece en 3-5 años».**
Causas vistas: (1) personas firma el 1-1 pilotos sobre `salaryBudget`: 20 M y 26 M con techo de 17 y 14; (2) el presupuesto técnico del jugador no subía solo aunque sobrara caja; (3) queda en 55-68 % del tope contra 80-95 % de los demás.
Agregado al final y **sin medir a 10 años**: `drained` (sale.ts: gastar <55 % del tope 2 de 3 años empuja la venta) y `spareMail` (plan.ts: abril, junio y agosto, Finanzas ofrece usar lo que sobra). `spareMail` no tiene prueba propia.
**Perillas:**
- config.ts: INFLATION .03, PRIZE_GROWTH .035, PRIZE_TOP_BOTTOM 14/6, SPONSOR_GROWTH .03, CAP_SHARE, supportPerEngineer .35+.27·nivel, RESERVE_SHARE .16, OVERDRAFT_SHARE .035.
- board.ts `mood`: aviso 47−.12·paciencia, plazo 37−.14·paciencia. Meta = 75 % ritmo del auto + 25 % último puesto, ±1.
- plan.ts: `ownerShock` (recorte del dueño), `salaryBudget`, recorte de apoyo .95 (bajo .94 se van ingenieros), `spareTechM`. index.ts `bossMoves` (renuncias). owners.ts `KINDS` (aporte, paciencia, venta).
**Próximo paso, en orden:** arreglar (1) en personas → repetir `--bot` con 3 semillas → si sigue 11.º, subir el premio por posición media o el aporte de dueños chicos (`KINDS.family`), nunca plata sólo para el jugador → 10 años con 3 semillas.
Pendiente: leer `politics.concorde.shares` en prizes.ts; la pasada de mejora (regla 18) quedó a medias: contrastados sólo ingresos 2025 y cambios de jefe 2026; el multiplicador de ingresos no se retocó.
Desvío del encargo: en 2026 no hay límite de inversión aparte (el reglamento no lo tiene); la amortización va dentro del tope.
Decisiones: despido sólo tras aviso y plazo. Precios de espacios, aportes y reparto de premios son estimados.
Corridas: /tmp/claude-0/s/446207330628/scratchpad/negocio/ (m10_11, m10_21, bot_haas, bot_haas2, bot_new, probe.mts); se pueden perder.
