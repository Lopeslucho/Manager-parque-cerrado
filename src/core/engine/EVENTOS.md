# Eventos del motor (`SimEvent`): qué trae `data`
`weight` 1 rutina … 5 imperdible. `car` es el protagonista, `other` el otro auto. Todo es determinista y queda en `SessionResult.events` (menos `lapDone`).

| Tipo | `data` |
|---|---|
| lightsOut, lastLap, spin, lockup, offTrack, puncture, pitIn, overtakeModeUsed, runDone, rainStop | — |
| jumpStart | `metres` (sólo si dirección de carrera lo mide) |
| overtake | `pos` ganado; `other` = pasado |
| teamOrderObeyed / teamOrderRefused | `car` = el que cede, `other` = el que pasa; refused: `order, owed, reason: 'pace' \| 'badStop'` |
| lapDone, bestTime, personalBest, fastestLap, sectorPurple | `time` (+ `pos`, `sector` 1-3) |
| pitStop / pitOut / pitError | `lost` (s de más) / `pos` (práctica: `program`) / `lost` |
| contact, crash / damage / mechanical, retire | `severity` 0-1 / `wing, floor` 0-1 / `cause` (engine, gearbox, hydraulics, brakes, fuel…), `kind` |
| yellow, vscStart, scStart, redFlag | `cause`, `sector` 1-3, `double`; scStart `n`; redFlag `minutes` |
| green, vscEnd, scIn, restart | `sector` / `duration` / `laps, left` / `from: 'sc' \| 'red'`, `standing`, `laps` |
| rainStart, rainHeavy / crossover | `mm` / `to: 'S' \| 'I' \| 'W'`, `water` |
| trackLimits, blackWhite | `n`, `deleted`, `sector` |
| investigation, noAction, penalty | `offence`; `afterRace, lap` / `why` / `kind` (5s, 10s, driveThrough, stopGo, grid, fine), `seconds, places, euros, points` |
| segmentEnd / eliminated | `seg, time, last` / `seg, pos, by` (s que faltaron), `surprise` |
| setupFeedback | `feedback: SetupFeedback[]`, `textKey: fb.*`, `laps`, `known` 0-100 |
| planChange | `textKey: plan.change \| plan.player`, `label`, `endLap` |
| finish | `pos` |

**`decision` tiene dos usos.** Con `decision` (pregunta en vivo): `kind, lap, pos, left` y los datos del caso. Sin `decision` (balance, al terminar o abandonar): `choice, recommended, by: 'player' | 'engineer', kind, id, right?` — `right` falta si no se puede saber; `lap` es la vuelta en que se decidió. Lo lee `mgmt/people` (confianza del muro).
Tipos de pregunta: sc, vsc, rain, dry, cover, undercut, extend, tyres, wing, heat, swap, swapBack, penalty, red, grid. Respuesta: `message` con `textKey: dec.<tipo>.<opción>`.

**`message`** lleva `textKey`: `radio.*` (box `why, kind, by, laps`; box.thisLap; heard.box = radio ajena, puede ser amague; sc.stay; order.refused/obeyed/hold/free; oppose, oppose.box, oppose.stay; dummy; quali.goNow `left, margin, noTime`), `dec.gone`, `dec.outcome` (`expected, final, good`), `rc.*` (vscEnding, lappedMayOvertake, suspended `minutes`, resumeDelayed, notResumed, timeLimit, overtakeEnabled, lowGrip, normalGrip), `quali.*` (start, danger, stayIn, 107), `grid.tyres` (cuántos con cada goma), `start.turboLag`, `podium.guest.ask`, `podium.guest` (`podiumGuest` = id de la persona elegida; vale la última).
