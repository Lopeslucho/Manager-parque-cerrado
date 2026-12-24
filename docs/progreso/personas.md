# personas (src/core/mgmt/people/) — cerrado el 24-12-2026
**Estado:** completo y compila; 25 pruebas en verde (`tests/mgmt/people.test.ts`, `people-season.test.ts`). Fuentes en `docs/creditos/personas.md`.
**Archivos:** model (sueldos, interés), gen (altas), seats (butacas, despidos), drivers (moral, forma, crecimiento, retiro), market (IA), negotiation, commitments (I9), staff, scouting, pit, crews, juniors (F2/F3), academy, dynamics (I3, M2, M3, M10), actions, augment (tipos), index (ganchos y `peopleApi`).

## Consultas en `peopleApi` (nombres exactos)
- Tipos oficiales: `visibleAttrs, overall, marketDrivers, marketStaff, seatBoard`.
- Tipadas en `people/augment.ts` (main puede pasarlas a `types/api.ts` y borrar ese archivo): `releaseCost, staffReleaseCost, staffBuyout, staffInterest, expectedPos, evalOf, duelHeat, chemistry, engineerRating, staffEffect, personEffect, crewFor, superLicenceOk, superPoints, academySlots, academyCost, seatPrice, juniorTeamName, juniorTeamLevel, rookieEligible, rookieFP1Pending, promiseText, offerReading(s,negId,terms)→{band,sure,missing}, pitCrews(s,team)→[{car,people}]`.
## Acciones
- `openNegotiation, offer, closeNegotiation, releaseDriver, releaseStaff, swapDrivers, setDriverStatus, signAcademy, releaseAcademy, placeJunior, assignScout, setHouseRules, setPitTraining, tpcTest, promoteStaff(s,role)→{staffId}`.
- Correos: `people:<acción>:<args>` → `peopleAction(s,action,item)`. Acciones: `renegotiate, promoteInternal, matchStaff, letStaff, pitSub, sell, refuse, renew, letGo, lend, noLend, farewell, oneMore, academyPlan, rule, backCrew, ownCrew`.

## Convenciones
- Estado extra en `s.flags` con prefijo `people:`; pilotos que pagan en `biz.payDriver.<id>`. `team.drivers` = titular contratado; `cars[].driverId` = quién corre hoy.
- I3: el motor emite al resolver una decisión un evento `type:'decision'`, data `{choice, recommended, right?, by?}` (`by:'engineer'` se ignora). M10: `data.podiumGuest = staffId`; sin elección sube el ingeniero del ganador.
- `sessionDriver` ya aplica rasgos, moral (máx. ±0,15 s/vuelta) y confianza: el motor no debe sumarlos otra vez.
- No importar `subsystems.ts`, `advance.ts`, `newgame.ts` ni `mgmt/api.ts` desde acá: arma un ciclo al cargar.

## Perillas
- Crecimiento de juveniles: `push` en drivers.ts (−0,24 de sesgo). Caída por edad: `peakAge + 3.8`, dos lugares. Retiro forzado desde los 42: `old` en drivers.ts.
- Sueldos: `salaryCurve` y `people:levelShift` en model.ts. Potencial de camadas: `rollPotential` en gen.ts. Cambios a mitad de año: `reconsider` en market.ts (umbral `8 + paciencia·15`, 0,11 semanal).
- Los cinco nacidos en 2010 entran en 2027: `BORN_2010` en academy.ts (nombre, fecha y academia reales; el potencial es estimación nuestra).

## Medido con `npx tsx tools/balance/people-report.ts --years 20 --seed 1`
- 20 años, semillas 1 y 2, **antes** del último ajuste de cambios a mitad de año: 0 butacas vacías, 0 titulares sin contrato; nivel de grilla 85,7 → pico 87,6 → 84,9 y 82,9; sueldos 350-493 M (252 en 2046, semilla 2); debut a los 21,4; 45 y 52 retiros; 1,1-1,4 lesiones y 2,4-2,7 cambios de jefe por año; 0-3 argentinos en F1.
- 8 años, semillas 1 y 2, **con** ese ajuste: 0 butacas vacías; 0,5 y 0,8 cambios de titular a mitad de año (antes 0,0-0,1); nivel de grilla 87,9 y 88,1 en 2034.

## Pendiente
- F2 sube de 66,7 a ~74 en 2028-29 y F3 de 55,5 a ~62 en 2028, y después vuelven: la primera camada real crece de más. No quedó corregido.
- Repetir los 20 años con el último ajuste. Con la semilla 1 no hay argentinos en F1 en 2040-46 y Alpine termina sin academia.
- La pasada de mejora (regla 18) quedó a medias: se corrigieron cambios a mitad de año y retiros tardíos; no se hizo la comparación formal de las tres diferencias.
- Respetar `pactUntil` (world/rivalMoves.ts) al ir a buscar staff; exponer costo y duración de los viajes de ojeadores; `logDecision` en `swapDrivers` (en despidos ya está, clave `dec.release`).
