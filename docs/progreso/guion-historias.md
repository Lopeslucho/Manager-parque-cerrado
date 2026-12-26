# Progreso: guion-historias (src/content/) — nota de traspaso
Todo lo escrito compila y pasa `npx vitest run tests/content/story.test.ts` (10 pruebas). `mundo` ya lo conectó en `src/core/mgmt/world/wire.ts`: sucesos, historias, variables y voces están activos en la partida.

## Cantidades
| Tipo | Hecho | Meta |
|---|---|---|
| Historias encadenadas | 32 (224 etapas): garaje 5, pilotos 8, tecnica 9, poder 10 | 26-32 ✔ |
| Sucesos sueltos | 182: fabrica 27, pilotos 27, gente 25, caminos 17, dinero 26, fia 23, aficion 20, academia 17 | 130+ ✔ |
| Frases de las ocho voces (M1) | 174 + 25 de ayuda | ✔ |
| Agenda, logros, documental | hecho | ✔ |
| Correos de negocio (`inbox/negocio.ts`) | 62 claves × 3, más el original | `mailText` elige una sola variante para asunto y cuerpo y no repite la última |
| Correos de técnica y personas, cuaderno, escenarios, dueños | 0 | ver «Falta» |

## Archivos
`text.ts` (`fill`, `t`, `pickVariant`) · `types.ts` (formas) · `fx.ts` (efectos y `op`/`az`) · `cast.ts` (elenco y firmas) · `vars.ts` (variables) · `cond.ts` (condiciones y elección de actores) · `voices.ts` · `storylines/{garaje,pilotos,tecnica,poder,index}.ts` · `events/{_kit,fabrica,pilotos,gente,caminos,dinero,fia,aficion,academia,index}.ts`.

## Formato de un suceso (`events/*.ts`)
```ts
ev('casco', s => si(temporada(s) && diasGp(s) >= 8, 0.7), COMER, 'decision',   // id, peso (0 = no sale), firma, tipo
  'El casco de {pilotoApellido} para {proximoLugar}',                          // asunto: texto o lista de variantes
  'Primer párrafo con un hecho de la partida.\n\nSegundo párrafo.',            // cuerpo: ídem
  { actors: titular(), cd: 400, choices: [                                      // cd = días sin repetirse (mínimo real 45)
    op('usar', 'Que lo use', 'Pista honesta, sin número.', [mor(5, D), spon(-5)]),
    con(op('no', 'Casco de siempre', 'Otra pista.', [relD(-4)]), 'Respuesta que llega al día siguiente.') ] })
```
Después: sumarlo al arreglo de `events/index.ts` y subir el mínimo de la prueba (hoy 175).

**Consecuencia a largo plazo** (`events/_kit.ts`): una opción deja `deja('voto', 1, '$team')` (nombre, número de la opción y, si hace falta, quién) y otro suceso vuelve con el peso `si(tras(s, 'voto', 1, 90, 600), 3.5)` (entre 90 y 600 días después), `actors: aquel('voto', 'team')` y `cierra('voto', '$team')` en todas sus opciones. El nombre se une solo al suceso que lo dejó (`ORIGEN`); la prueba «consecuencias a largo plazo» avisa si nadie lo deja o nadie lo cierra. En `{dueno}` sale una frase en singular («la gente de Renault»).

Las propuestas turbias las trae Rex Halloran, ficticio, y nunca un jefe real; con juveniles reales, sólo temas deportivos.
- Tipos de correo: info, decision, report, offer, board, fia, press, staff, driver, sponsor, academy, result. Extras: `urgent`, `expiresDays` (7), `defaultChoice` (la primera), `effects`/`action` al llegar, `news`, `vars: (s,a) => ({n: 3})`, `max` por año (1).
- Peso: normal 1, frecuente 2-3, raro 0,2-0,5. Siempre atado a una condición de `cond.ts`.
- Regla dura del motor: asunto o cuerpo con al menos una `{variable}`; si falta el valor de una, el correo no se manda. Cada opción lleva pista; nunca una sola opción. Ninguna frase repetida entre textos.
- Historias: `StorylineDef` con `first` y `stages`; cada etapa lleva `delayDays`, y `next` o `choices` con destino; `end: true` + `outcome` (frase corta, minúscula, sin punto: sale en el documental). `az('a', 6, 'b', 4)` = ramas con peso. `historia(def, sigue)` cierra la historia si el piloto se fue. Las `reply` no ven las `vars()` propias.
- Efectos (`fx.ts`): `mor conf relD mates cash(M USD, categoría) board rep fans relT fia pol fab spon dev legal pit fat flag pres uni leak inst atr`. Destinos `D D2 S T P` = piloto, compañero, persona, equipo, patrocinador. Escalas máximas en la prueba («los efectos respetan las escalas»).
- Acciones (`action`, varias con coma): lista en `HOOKS` de `src/core/mgmt/world/hooks.ts`.

## Formato de un correo de plantilla (`inbox/*.ts`)
Banco `Record<clave, { subject: string[]; body: string[] }>`, 4+ variantes por clave, y un `composeMail(s, clave, vars, rnd)` que devuelva `{from, fromRole, kind, subject, body}` con `mailVars(s)` + las variables de quien llama. Ejemplo:
```ts
'tech.upgradeDone': { subject: ['{^pieza} salió del horno'], body: ['Está lista {pieza} para {proximoLugar}. Pesa {n} gramos menos que la anterior.'] }
```

## Sintaxis y variables
`{var}` · `{^var}` con mayúscula · `{g:piloto|o|a}` · `{k#punto|puntos}` sólo palabra · `{k|punto|puntos}` número y palabra · `{?k|sí|no}`; «de el/a el» se contraen solos.
- Siempre: equipo jefe anio anioProx pos puntos objetivo ronda gp proximoGp ultimoGp circuito lugar proximoLugar ultimoLugar ultimosPuntos mejorPos abandonos diasGp faltan motorista dueno sede chasis reserva · dt jefeAero disenador jefeRendimiento estratega directorDeportivo jefeBoxes comercial directorAcademia ojeador · piloto1 piloto1Apellido piloto1_g (y piloto2) · rival jefeRival · voces: gabinete jefaPrensa mecanico camionero compuestos telemetrista cocinero tunelera.
- Con `driver`: piloto pilotoApellido pilotoPos pilotoPuntos pilotoUltima pilotoEdad, y lo mismo con companero. Con `staff`: staff rol area edad. Con `team`: además sedeRival. Con `sponsor`: patrocinador. Con `vars: enCurso`: pieza (con artículo) y avance.

## Voces (firmar con `voz('rol')`, nombrar con la variable, nunca con el nombre escrito)
- cabinet, jefa de gabinete: hora exacta, «Tres líneas. Uno… Dos… Tres…», seca y leal.
- pressChief, jefa de prensa: piensa en títulos, ironía rápida, chicle de nicotina.
- chiefMechanic, jefe de mecánicos: frases cortas, habla de «los muchachos», afecto escondido.
- truckDriver, chofer: mide en kilómetros, aduanas y rutas, humor llano.
- composites, encargada de compuestos: horno, turnos, su gente primero; no tolera «urgente».
- telemetry, telemetrista joven: empieza con «Dato:», se disculpa, dice verdades incómodas.
- cook, cocinero: lee el ánimo en los platos, sabe todo y dice que no.
- tunnel, ingeniera del túnel: precisa, siempre con margen de error.
- Reparto en `cast.ts` (`de('finanzas')` Graciela, cuentas; `legales` Ifeoma, exacta; `calidad` Sunniva, sin humor; `edificio` Colin; `logistica` Tobías; `medica` Pilar; `tester` Mirko; FIA, burocrática).
- Tono general: voseo, dato concreto (pieza, hora, cifra creíble), sin moraleja ni opción obvia. Dilema personal: la pista dice quién gana y quién pierde. No inventar familia, salud ni vida privada de personas reales. Jugador y personal real sin género ({jefe}, nombre o área). No cerrar siempre con un remate: alternar.

## Qué pide cada módulo
- **mundo** (se activa solo al existir el archivo): `agenda.ts` → `AGENDA: Partial<Record<AgendaActivity, {name, hint, good[], ok[], bad[]}>>`, 23 claves en `AgendaActivity` (game.ts); `achievements.ts` → `ACHIEVEMENTS: Record<id, {title, desc}>`, ids en `world/achievements.ts` (68, ya con texto propio: esto los mejora); `documentary.ts` → `MOMENTS: Record<clave, string[]>`, claves en `TEXT` de `world/documentary.ts`.
- **mundo** además: huecos del fin de semana (M8) trackWalk, fridayTalk, f2Garage, rivalBoss, partnersNight, driverTime, wallHour: hoy textos dentro de `world/weekend.ts`.
- **negocio**: 53 correos con UNA variante dentro de `business/texts.ts` (`MAIL`; `mailKeys()` da la lista). Es el banco que más gana con 4 variantes. Dueños: 7 tipos (`KINDS` de `business/owners.ts`) para `boards.ts`.
- **tecnica** (`tech/mails.ts`, `facilities.ts`, `nextcar.ts`), **personas** (`people/*.ts`, 20 llamadas a `addInbox`) y **nucleo** (`weekend.ts`, `stewards.ts`, `season.ts`, `penalties.ts`): escriben sus correos en el código. Para usar bancos hay que acordar claves; ninguno los espera hoy.
- **nucleo**: 12 desafíos con texto propio en `core/mgmt/scenarios.ts`.
- **Cuaderno (I1)**: `summaryKey` = dec.academy boardGoal concept facility focus houseRules jobAccepted loan ownPu ownerMoney part promise pu saleAsk signing sponsorSigned staffSigning story. **Compromisos (I9)**: com.beatTeam constructorsPos finishRate ownerCut ownerSeat ownerStaff sponsorEvent ultimatum vote press.result press.seat press.title, y las promesas a personas de `people/commitments.ts`.

## Falta, en orden
1. `inbox/`: negocio está hecho; faltan técnica, personas y núcleo.
2. `notebook.ts` (I1: previsto, real, causa), `commitments.ts` (I9), `houseRules.ts` (M3), `wall.ts` (I3).
3. `boards.ts`, `scenarios.ts`.
4. Pasada de mejora: muchos mensajes cierran con un remate de una línea; variar.

## Pendiente de otros
- guion-prensa: las voces cambiaron de género y nombre: jefa de prensa Bruna Salvatierra, compuestos Deirdre Pryce, túnel Kaja Nyholm. Usar variables.
