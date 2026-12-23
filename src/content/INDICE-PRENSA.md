# Índice de prensa, noticias, relato, explicaciones, ayudas y etiquetas

Dueño: `prensa-textos`. Todo se importa desde `src/content/`. Plantillas: `fill(tpl, vars)` de `text.ts` (sintaxis ahí). Si pasás `piloto_g` ('m' | 'f') los textos concuerdan; `actorVars` ya lo pone.

## Variables (mismo significado en todos los bancos)
| Var | Qué es |
|---|---|
| `piloto` | nombre completo · `pilotoApellido` sólo apellido (títulos) |
| `companero` | apellido del compañero · `rivalPiloto` apellido de un piloto rival |
| `equipo` | nombre corto del equipo protagonista · `rival` nombre corto de otro equipo |
| `gp` | «Gran Premio de Bélgica» (sin artículo) |
| `lugar` (alias `circuito`) | nombre del circuito sin artículo, apto para «en {lugar}» y «de {lugar}»: sale de `labels.circuitPlace(id)` |
| `pos`, `parrilla`, `antes` | números de posición, sin «º» ni «P» |
| `n` | cantidad de lo que cuente la clave · `puntos` puntos |
| `monto` | dinero ya formateado con `dinero()` |
| `anio` | año · `fecha` fecha ya escrita en español |
| `staff`, `rol` | persona del plantel y su puesto en minúscula · `jefe` jefe de equipo · `jefeRival` el de otro equipo |
| `motorista`, `patrocinador`, `pieza`, `propuesta`, `causa`, `tiempo` | texto listo para insertar (`pieza` con artículo: «el piso»; `causa`: «una falla hidráulica») |

`src/content/vars.ts` → `actorVars(s, actors)` arma piloto/companero/equipo/rival/gp/lugar/jefe… a partir de `Actors`. Sumá las propias de la clave.

## Noticias (`src/content/news/index.ts`)
```ts
writeNews(key: string, vars: Vars, rnd: () => number, last?: number)
  → { outlet, headline, body, tone, big, variant, reactions }   // reactions: 0-4 comentarios de hinchas
NEWS[key] = { tone, big?, vars: string[], variants: [medio, título, cuerpo][] }   // vars = las que hay que pasar
fanReactions(mood, vars, rnd, n)                                                  // sueltas
pressArticle(headline, tone, vars, rnd)                                           // nota a partir de una respuesta en rueda de prensa
```
Guardá `variant` en `flags['nv.'+key]` y pasalo como `last` para no repetir. **Las claves sirven para cualquier equipo**, no sólo el del jugador. Si falta una variable, se descartan las variantes que la usan. También se aceptan los alias de `mundo` (`raceWin`, `upgradeWorks`…): tabla en `news/alias.ts`.

### Claves y variables
Entre paréntesis, lo que hay que pasar.

**Carrera** — `race.win` (piloto, pilotoApellido, equipo, gp, lugar, segundo, tercero, margen) · `race.win.dominant` (ídem) · `race.win.close` (ídem) · `race.win.fromBack` (ídem + parrilla) · `race.win.first` 1.ª del piloto · `race.win.teamFirst` 1.ª del equipo · `race.win.drought` corta una sequía (+ n carreras) · `race.win.streak` (+ n) · `race.win.wet` · `race.win.strategy` · `race.win.home` · `race.oneTwo` (piloto, pilotoApellido, companero, equipo, gp, lugar) · `race.podium.surprise` (piloto, pilotoApellido, equipo, gp, lugar, pos) · `race.podium.first` · `race.points.first` primeros puntos del equipo (+ pos) · `race.points.both` (piloto, pilotoApellido, companero, equipo, lugar, puntos) · `race.comeback` (+ parrilla, pos) · `race.disaster` favorito sin puntos (equipo, gp, lugar) · `race.pointless` racha sin puntos (equipo, lugar, n) · `race.winless` grande sin ganar (equipo, lugar, n) · `race.doubleDnf` (equipo, gp, lugar) · `race.chaos` (gp, lugar, n abandonos, piloto, pilotoApellido) · `race.dull` (gp, lugar, piloto, pilotoApellido) · `race.redFlag` (gp, lugar) · `race.pitError` (piloto, pilotoApellido, equipo, lugar, tiempo) · `race.penalty` sanción que cambia el resultado (piloto, pilotoApellido, equipo, lugar, n segundos, pos) · `race.teamOrders` / `race.teamOrders.refused` (pilotoApellido, companero, equipo, lugar) · `race.strategy.bad` (pilotoApellido, equipo, lugar, pos) · `race.gamble.good` (piloto, pilotoApellido, equipo, lugar, pos) · `race.mechanical` (piloto, pilotoApellido, equipo, lugar, causa) · `race.dsq` (piloto, pilotoApellido, equipo, gp, causa)

**Choques y lesiones** — `crash.teammates` (pilotoApellido, companero, equipo, lugar) · `crash.big` (piloto, pilotoApellido, equipo, lugar) · `crash.start` (lugar, gp, n autos) · `crash.rivals` (pilotoApellido, rivalPiloto, equipo, rival, lugar) · `crash.practice` (piloto, pilotoApellido, equipo, lugar) · `crash.cost` (equipo, monto) · `injury.out` (piloto, pilotoApellido, equipo, reemplazo, n carreras) · `injury.back` (piloto, pilotoApellido, equipo, lugar)

**Clasificación, sprint, prácticas, tests** — `quali.pole` (piloto, pilotoApellido, equipo, lugar, tiempo, segundo) · `quali.pole.first` · `quali.pole.surprise` · `quali.shock` favorito afuera (piloto, pilotoApellido, equipo, lugar, pos) · `quali.bothOut` (equipo, lugar) · `quali.gridPenalty` (piloto, pilotoApellido, equipo, lugar, n puestos) · `quali.mateGap` (pilotoApellido, companero, equipo, tiempo) · `quali.wet` (piloto, pilotoApellido, equipo, lugar) · `sprint.win` (piloto, pilotoApellido, equipo, lugar) · `practice.fast` (piloto, pilotoApellido, equipo, lugar) · `practice.rookie` (piloto, pilotoApellido, equipo, lugar) · `testing.top` / `testing.trouble` / `testing.sandbag` / `testing.form` (equipo; top: + piloto, pilotoApellido, tiempo)

**Campeonato y temporada** — `title.drivers` (piloto, pilotoApellido, equipo, anio, lugar) · `title.drivers.first` · `title.constructors` (equipo, anio, lugar) · `title.leadChange` (piloto, pilotoApellido, equipo, rivalPiloto, puntos) · `title.fight` (pilotoApellido, rivalPiloto, equipo, rival, puntos, n fechas) · `title.matchPoint` (piloto, pilotoApellido, equipo, lugar) · `standings.climb` / `standings.fall` (equipo, pos, antes) · `standings.last` (equipo) · `season.opener` (gp, lugar, anio) · `season.summer` (equipo líder, piloto, pilotoApellido, puntos) · `season.review` (equipo, pos, puntos, anio) · `season.awards` (premio, piloto, pilotoApellido, equipo, anio) · `season.regs` (anio) · `season.newTeam` (equipo, anio) · `season.newTeamInterest` (tema) · `season.calendar` (tema) · `season.buenosAires` (anio)

**Técnica** — `tech.upgrade.announce` (equipo, pieza, lugar) · `tech.upgrade.works` / `tech.upgrade.fails` (equipo, pieza, lugar) · `tech.analysis` (equipo, pieza) · `tech.copy` (equipo, rival, pieza) · `tech.launch` (equipo, anio, chasis) · `tech.nextYear` abandona el auto actual (equipo, anio) · `tech.facility` (equipo, instalacion) · `tech.directive` (pieza, equipo) · `tech.pu.upgrade` (motorista) · `tech.pu.deal` (equipo, motorista, anio) · `tech.pu.failures` (motorista, n) · `tech.pu.own` (equipo, anio) · `tech.weight` (equipo, n kilos) · `tech.spares` (equipo, pieza)

**Mercado** — `market.signing` (piloto, pilotoApellido, equipo, anio) · `market.signing.star` (+ rival equipo que deja) · `market.renewal` (piloto, pilotoApellido, equipo, anio) · `market.departure` (piloto, pilotoApellido, equipo) · `market.sacked` · `market.swap` a mitad de año (piloto, pilotoApellido, saliente, equipo) · `market.rookie` (piloto, pilotoApellido, equipo, anio) · `market.debut` (piloto, pilotoApellido, equipo, lugar) · `market.retirement` (piloto, pilotoApellido, equipo, n carreras) · `market.comeback` (piloto, pilotoApellido, equipo) · `market.broken` (piloto, pilotoApellido, equipo) · `market.clause` (piloto, pilotoApellido, equipo) · `rumor.driverOut` (piloto, pilotoApellido, equipo) · `rumor.seat` butaca en duda (piloto, pilotoApellido, equipo) · `rumor.driverIn` (piloto, pilotoApellido, equipo) · `rumor.driverTwoTeams` (+ rival) · `rumor.staffOut` (staff, rol, equipo, rival) · `rumor.boss` (jefe, equipo) · `rumor.sale` (equipo) · `rumor.pu` (equipo, motorista) · `rumor.tension` (pilotoApellido, companero, equipo) · `rumor.tech` (equipo, pieza) · `rumor.denied` (equipo, pilotoApellido) · `staff.signing` (staff, rol, equipo) · `staff.poached` (staff, rol, equipo, rival) · `staff.sacked` (staff, rol, equipo) · `boss.sacked` / `boss.signed` / `boss.pressure` / `boss.praised` / `boss.resigned` (jefe, equipo)

**Juveniles** — `f2.win` / `f3.win` (piloto, pilotoApellido, escuderia, lugar) · `f2.title` / `f3.title` (piloto, pilotoApellido, escuderia, anio) · `junior.star` (piloto, pilotoApellido, serie, n victorias) · `junior.signing` (piloto, pilotoApellido, equipo, serie) · `junior.drop` (piloto, pilotoApellido, equipo) · `junior.promotion` F3→F2 (piloto, pilotoApellido, escuderia, anio) · `junior.superlicence` (piloto, pilotoApellido, n puntos)

**Política** — `pol.proposal` (propuesta, equipo proponente) · `pol.passed` (propuesta, anio) · `pol.rejected` (propuesta) · `pol.protest` (equipo que protesta, rival, pieza) · `pol.guilty` (equipo sancionado, pieza, causa = sanción) · `pol.cleared` (equipo, pieza) · `pol.cap.minor` / `pol.cap.material` (equipo, monto) · `pol.cap.clean` (anio) · `pol.espionage` (equipo, rival) · `pol.concorde` (anio) · `pol.ban` (piloto, pilotoApellido, equipo, lugar) · `pol.penaltyPoints` (piloto, pilotoApellido, n)

**Finanzas** — `fin.sponsor.new` / `fin.sponsor.title` / `fin.sponsor.left` (equipo, patrocinador) · `fin.loan` (equipo, monto) · `fin.trouble` (equipo) · `fin.sale` (equipo) · `fin.prize` (equipo, monto, pos) · `fin.owner` (equipo, monto) · `fin.fine` (equipo, monto, causa) · `fin.layoffs` (equipo, n)

**Récords** — `rec.wins` / `rec.poles` / `rec.starts` (piloto, pilotoApellido, n) · `rec.youngest` / `rec.oldest` (piloto, pilotoApellido, n años, logro «ganar una carrera») · `rec.pitstop` (equipo, tiempo, lugar) · `rec.lap` (piloto, pilotoApellido, tiempo, lugar) · `rec.teamWins` (equipo, n) · `rec.stat` dato de la semana (piloto, pilotoApellido, equipo, tema)

**Previa y circuitos** — `circ.preview` (gp, lugar) · `circ.sprint` · `circ.rain` · `circ.heat` · `circ.street` · `circ.power` · `circ.downforce` · `circ.tyres` · `circ.new` · `circ.final` (gp, lugar) · `circ.home` (piloto, pilotoApellido, equipo, lugar)

**Afición y prensa** — `fans.euphoria` / `fans.anger` (equipo) · `fans.poll` (equipo, piloto, pilotoApellido, n %) · `press.quote` (jefe, equipo, frase) · `press.contradiction` (jefe, equipo, frase) · `press.skip` el jefe faltó a la rueda (jefe, equipo) · `press.war` cruce entre jefes (jefe, equipo, rival)

## Ruedas de prensa (`src/content/press/index.ts`)
```ts
PRESS_QUESTIONS: PressQ[]                                       // PressQuestionDef + outlet?
pressActors(s): Actors[]                                       // candidatos: cada piloto del jugador + rival directo
pickPress(s, context, n, rnd, avoid?: string[]): PressPick[]   // {def, actors, vars, outlet, text, options} con el texto ya resuelto
pressHeadline(def, optionId, vars, rnd): string | null         // título que sale de lo que dijo el jugador
```
`weight` mira hechos de la partida (`press/facts.ts`): 0 si la situación no lo justifica. `avoid` = ids ya preguntados hace poco. Efectos con los rangos de `mundo`: `target` `$driver`, `$driver2`, `both`, `mates`, `$team`, `manager`, `team`, `climate.pressure|unity|leaks` y memoria `said.<tema>` (title, driverSafe, equalStatus, legal, nextYear, staff, pu, promiseResult, sprints, costCap).

## Explicaciones (`src/content/explain.ts`)
`explain(e: Explanation): string` y `explainKey(key, vars)`. Claves con prefijo: `res.*` resultado, `mor.*` moral de piloto o plantel, `board.*` directorio, `spo.*` patrocinio, `dev.*` desarrollo, `press.*` lo que dijiste, `fan.*` afición, `led.*` asientos contables, `fac.*` instalaciones, `warn.*` avisos. **Si necesitás una que no está, usala igual y avisame**: el test busca en `src/core` las claves sin texto.

| Grupo | Claves (vars) |
|---|---|
| res | `pace.fast` `pace.slow` (delta) · `quali.good` `quali.bad` (pos) · `start.good` `start.bad` (n) · `strategy.good` `strategy.bad` (n) · `undercut.good` `undercut.lost` (rivalPiloto) · `tyres.good` `tyres.bad` · `pit.fast` (tiempo) `pit.slow` (tiempo) `pit.error` (tiempo) · `traffic` (tiempo) · `errors` (n) · `crash` · `collision` · `mechanical` (causa) · `puncture` · `retired` · `sc.good` `sc.bad` · `rain.good` `rain.bad` · `setup.good` `setup.bad` · `penalty` (n) · `gridPenalty` (n) · `energy.good` `energy.bad` · `power.good` `power.bad` · `circuit.good` `circuit.bad` · `upgrade.good` `upgrade.bad` (pieza) · `driver.good` `driver.bad` (piloto) · `overtakes` (n) · `teamOrder` · `reliability` · `damage` (tiempo) · `rivals.out` (n) · `heat` · `brakes` · `redFlag.good` `redFlag.bad` |
| mor | `win` `podium` `points` `noPoints` `badRace` `beatMate` `lostToMate` `crash` `mateCrash` `carBroke` `strategyError` `pitError` `teamOrderAgainst` `teamOrderFavour` `upgradeFirst` `upgradeSecond` `carFast` `carSlow` `promiseKept` `promiseBroken` `contractSigned` `contractStalled` `contractRejected` `statusFirst` `statusSecond` `statusEqual` `talkGood` `talkBad` `dinner` `publicPraise` `publicCriticism` `rumorReplace` `teammateSigned` `injury` `fatigue` `rest` `sponsorDuty` `title` `homeRace` `salaryGap` `benched` `engineerChange` `staffLeft` `factoryVisit` `allHands` `layoffs` `overtime` `bonusPaid` `decay` |
| board | `resultAbove` `resultBelow` `win` `podium` `noPoints` `dnf` `standingsAbove` `standingsBelow` `profit` `loss` `capRisk` `capBreach` `sponsorSigned` `sponsorLost` `scandal` `pressGood` `pressBad` `skipped` `meeting` `promiseKept` `promiseBroken` `title` `starSigned` `starLost` `youth` `infrastructure` `crashCosts` `fine` `ultimatum` `patience` |
| spo | `resultGood` `resultBad` `podium` `objectiveMet` `objectiveMissed` `eventDone` `eventSkipped` `scandal` `media` `dnf` `rivalBrand` `renewal` `decay` |
| dev | `correlated` `notCorrelated` `rushed` `fewHours` `manyHours` `tunnel` `cfd` `simulator` `moreEngineers` `lessEngineers` `driverFeedback` `diminishing` `directive` `copied` `td` `overBudget` `delayed` `moraleHigh` `moraleLow` `breakthrough` `reset` |

## Relato y textos de carrera (`src/content/race/index.ts`)
`commentary(ev, ctx, rnd)` relato largo · `ticker(ev, ctx)` línea corta para la tabla · `decisionText(ev.decision, ctx)` título, cuerpo y opciones · `setupText(fb, rnd)` devolución de puesta a punto · `radioFor(ev, ctx)` en `radioMap.ts`.

## Ayudas (`src/content/help/index.ts`)
`GLOSSARY` · `ONBOARDING` (12 pasos) · `SCREEN_TIPS[pantalla]` · `ATTR_HELP` · `TRAIT_INFO` · `PART_HELP` · `FACILITY_HELP` · `MODE_HELP` · `COMPOUND_HELP` · `AREA_HELP`.

## Etiquetas (`src/content/labels.ts`)
`L.<enum>[valor]` para todos los enums de tipos; `label(enum, valor)` con respaldo; `circuitPlace(id)`.
