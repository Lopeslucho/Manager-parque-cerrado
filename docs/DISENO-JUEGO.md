# Parque Cerrado: qué lo hace un juegazo

Guía de diseño para quienes hacen sistemas, textos y pantallas. Lo enlazado viene de una fuente; **los números sin enlace son decisiones de diseño para calibrar en la tanda E**. Las funciones nuevas llevan código (I1, M3…) y se detallan en §4.

**La promesa en una frase:** sos responsable de 900 personas y dos autos, nunca sabés todo, y siempre podés entender por qué salió como salió.

## 1. Los principios y dónde se aplican

1. **Una decisión vale si tiene costo, depende del momento, dura y se entiende.** Son los rasgos que marca [Sid Meier](https://www.gamedeveloper.com/design/gdc-2012-sid-meier-on-how-to-see-games-as-sets-of-interesting-decisions). *Acá:* cada opción muestra qué se gana, qué se pierde y a quién le molesta. Si en las pruebas una opción se elige más del 70 % de las veces en cualquier contexto, se rehace. Así balanceó [Slay the Spire](https://www.gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder): cuánto se elige una carta y cuánto gana.
2. **El porqué a la vista.** «If I can't see the reason I just assume there isn't one and it's random», escribió [un jugador de F1 Manager 23](https://steamcommunity.com/app/2287220/negativereviews/). Lo que más elogia PC Gamer de FM27 es que por fin da [una pista de por qué perdés](https://www.pcgamer.com/games/sports/football-manager-27-review/). *Acá:* toda pantalla de resultado abre con tres causas como máximo, en segundos o puestos, y cada una lleva a la pantalla donde se arregla.
3. **El jefe pregunta, respalda y a veces desautoriza.** Vowles no toma el mando porque ganaría una vez pero [«you undermine your team»](https://www.autosport.com/f1/news/how-an-f1-team-boss-spends-a-grand-prix-weekend/10746856/). En Red Bull el jefe [puede anular a la estratega, pero casi nunca lo hace](https://www.topgear.com/car-news/formula-one/f1-strategy-people-dont-understand-how-much-going-behind-scenes). *Acá:* ir contra la recomendación del muro es una acción con nombre y memoria (I3).
4. **Se prepara antes, se decide en el momento.** «You should never be making a decision in 10 seconds, you should already have a plan», dice [Hannah Schmitz](https://www.topgear.com/car-news/formula-one/f1-strategy-people-dont-understand-how-much-going-behind-scenes). Pero cuando Motorsport Manager dejó fijar toda la estrategia antes, la gente [apretó «correr» y no tocó nada más](https://www.gamedeveloper.com/design/making-formula-1-accessible-with-i-motorsport-manager-i-). *Acá:* el plan del domingo prepara respuestas, nunca las ejecuta solo (I2).
5. **Mismas reglas para todos, y que se pueda comprobar.** La transparencia es [el antídoto contra la sospecha](https://www.gamedeveloper.com/game-platforms/analysis-game-ai-our-cheatin-hearts). *Acá:* la pantalla Rivales muestra piezas estrenadas, tope estimado y túnel de los 11 equipos (I5).
6. **Ninguna receta gana siempre.** «Players will optimize the fun out of a game» ([Soren Johnson](https://www.designer-notes.com/game-developer-column-17-water-finds-a-crack/)). En F1 Manager la receta era [desarrollar al principio y después volcar todo al auto siguiente](https://www.the-race.com/gaming/doomed-from-the-start-or-missed-potential-f1-managers-demise). *Acá:* bots tramposos en las pruebas (I8).
7. **Equivocarse de verdad.** A F1 Manager le faltó [riesgo de elegir una mala filosofía de auto](https://www.the-race.com/gaming/doomed-from-the-start-or-missed-potential-f1-managers-demise). *Acá:* el concepto del auto próximo se elige con datos incompletos y se revela en los tests (I7).
8. **Metas que se pisan.** Varios proyectos con [finales escalonados](https://gametek.substack.com/p/staggered-goal-engagement-theory) sostienen el «un turno más». *Acá:* siempre hay algo que madura en 7 días, algo en 3 carreras y algo en el año (I6).
9. **Personas, no planillas.** En Motorsport Manager los pilotos eran [«containers for stats»](https://steamcommunity.com/app/415200/negativereviews/). Frostpunk descubrió que [no se puede empatizar con 500 personas](https://www.pcgamesinsider.biz/news/67933/11bits-marta-fijak-empathising-with-500-people-is-hard-in-frostpunk/). *Acá:* ocho voces fijas de la fábrica (M1), con nombre, manías y memoria.
10. **Dilemas sin botón bueno.** Lo correcto [no puede ser ni muy caro ni muy barato](https://www.gamedeveloper.com/design/ethically-designing-unethical-worlds). *Acá:* las decisiones personales no muestran signo verde o rojo; muestran quién gana y quién pierde.
11. **El mundo se mueve sin vos.** F1 Manager 23 era [una foto congelada](https://racinggames.gg/article/f1-manager-2023-is-a-victim-of-its-own-ambition): nadie te robaba gente. *Acá:* al menos una noticia ajena relevante por semana y un tablero de asientos vivo (M2).
12. **Densidad con dos niveles.** Uno para aprender y [otro de consulta](https://www.gamedeveloper.com/game-platforms/opinion-7-deadly-sins-for-strategy-games). FM26 cayó por [3 a 5 veces más clics](https://steamcommunity.com/app/3551340/negativereviews/), mosaicos y datos enterrados. *Acá:* las 20 tareas frecuentes a dos clics o menos desde cualquier lado, y ficha al pasar el mouse sobre todo nombre propio.
13. **Contexto o silencio.** Tras ganar el sprint y hacer 1.º y 3.º, la directiva de F1 Manager 23 [mandó una queja](https://www.pcgamer.com/f1-manager-2023-review/). *Acá:* todo correo, pregunta o radio cita un hecho de la partida. Si no hay hecho, no sale.
14. **Cada acción contesta.** Lo peor es decidir y que [«the game just kind of goes on»](https://www.gamedeveloper.com/design/gdc-2012-sid-meier-on-how-to-see-games-as-sets-of-interesting-decisions). *Acá:* respuesta visual y sonora en menos de 100 ms, y el precinto reservado para lo irreversible.
15. **El azar rinde cuentas.** Cuando pasa algo aleatorio, [«paranoia sets in»](https://www.gamedeveloper.com/game-platforms/gdc-sid-meier-s-lessons-on-gamer-psychology). No tocamos los dados: los mostramos (M4).

## 2. Lo que critican del género y cómo lo evitamos

| Queja | Qué hacemos |
|---|---|
| «Day 5: Nothing you do actually matters» ([F1M22, 64 h](https://steamcommunity.com/app/1708520/negativereviews/)) | Cuaderno del jefe (I1): toda decisión grande vuelve con su resultado, semanas después |
| La IA desarrolla el doble que vos ([F1M24, 85 h](https://steamcommunity.com/app/2591280/negativereviews/)) | Auditoría de la parrilla (I5) y prueba automática: ningún equipo pasa tope, túnel ni plazos |
| Goma lineal y calculable: «more of a maths game» ([MM](https://steamcommunity.com/app/415200/negativereviews/)) | La caída se muestra como rango de vueltas; depende de temperatura, tráfico y piloto, y se afina con las tandas largas del viernes |
| Tope de gastos decorativo, [sólo una multa](https://www.the-race.com/gaming/doomed-from-the-start-or-missed-potential-f1-managers-demise) | Pasarse cuesta túnel y puntos; la proyección de cierre está siempre en la barra superior |
| Se ve todo en 2 o 3 temporadas ([MM, 113 h](https://steamcommunity.com/app/415200/negativereviews/)); [faltan cambios de reglas fuertes](https://www.the-race.com/gaming/f1-manager-2024-game-review-discussion/) | Reglamento que muta por votación, dueños y motoristas que entran o se van, camadas nuevas; una regla importante cada 2 o 3 años |
| Entre carreras [abruma y pide delegar](https://www.the-race.com/gaming/f1-manager-2024-game-review-discussion/) | Delegar con condiciones (I4) |
| Prensa que [repite el mismo banco](https://www.fmscout.com/a-football-manager-2026-press-previews.html) | Conferencia FIA una de cada 2 o 3 fechas, como [en la realidad](https://www.autosport.com/f1/news/how-an-f1-team-boss-spends-a-grand-prix-weekend/10746856/); máx. 3 preguntas; ninguna se repite en la temporada; siempre se puede mandar a la jefa de prensa |
| Promesas rotas que en realidad [se habían cumplido](https://steamcommunity.com/app/2252570/negativereviews/) | Libro de compromisos (I9): condición medible, plazo y avance a la vista de las dos partes |
| Radio repetida [pese a 70.000 mensajes](https://www.the-race.com/gaming/doomed-from-the-start-or-missed-potential-f1-managers-demise); mensajes que no corresponden | Una frase no vuelve en 5 carreras; antes de hablar se valida contra el estado real; ante la duda, silencio |
| Equipo propio con [objetivo imposible en el año uno](https://steamcommunity.com/app/2591280/negativereviews/) | Objetivo = puesto esperado por el auto ±1; el equipo nuevo empieza por terminar carreras y batir a un rival elegido |
| No simular prácticas porque te castiga; temporadas eternas | Delegar rinde lo que rinde tu ingeniero, con el rango a la vista antes. Fin de semana exprés (§3) |
| Moral en espiral que [hunde la temporada](https://www.videogamer.com/?p=1084722) | La moral vuelve sola a su base; efecto máx. ±0,15 s por vuelta; siempre hay una acción que la frena |
| Correos obligatorios [que no se distinguen](https://www.fmscout.com/a-football-manager-2026-press-previews.html) | Lo que exige respuesta va arriba, con vencimiento y qué pasa si no contestás |

Reclamos que casi nadie atendió: [silly season con efecto dominó, robo de personal y contratos para el año siguiente](https://racinggames.gg/article/f1-manager-2023-is-a-victim-of-its-own-ambition); [comparar vueltas en un gráfico durante la carrera](https://steamcommunity.com/app/415200/positivereviews/) (lo pide un ingeniero de F1); quiebras y motoristas que se van, que [ya estaban en los 90](https://www.the-race.com/formula-1/when-f1-management-games-had-their-surreal-golden-era/).

## 3. Ritmo

| Bloque | Duración objetivo | Decisiones |
|---|---|---|
| Semana sin carrera | 4 a 6 min | 2 a 4 |
| Fin de semana completo | 45 a 55 min: prácticas 12, clasificación 9, plan 3, carrera 20-22, después 6 | 12 a 18 |
| Fin de semana exprés (delegás hasta la clasificación, carrera a base 16×) | 18 a 20 min | 5 a 8 |
| Simulado con informe | 2 a 3 min | 1 a 2 |
| Temporada | ~24 h completa, ~14 h mezclando, ~12 h exprés | |

- **Primeros 5 minutos:** elegís equipo y vas directo al **simulacro de muro** (I10): últimas 12 vueltas, un Safety Car, una decisión, tu primera explicación. Meier pide que [los primeros 15 minutos premien sin tacañería](https://www.gamedeveloper.com/game-platforms/gdc-sid-meier-s-lessons-on-gamer-psychology).
- **Primeros 30:** llama el dueño y negociás el objetivo (riesgo contra plata); conocés a tres de las ocho voces; elegís foco de desarrollo; primer test con una sorpresa buena y una mala. Entre el 5 de enero y la primera práctica, **no más de 6 decisiones** con la ayuda activada.
- **Primeros 120:** dos carreras corridas, la primera consecuencia de una decisión de enero, un rumor que te toca y una pieza nueva por llegar. Al cerrar, el jugador tiene que poder nombrar a un rival y a un empleado.

**Picos.** Con la [curva de interés de Schell](https://gamefroot-developer.gitbooks.io/jesse-schell-the-art-of-game-design-lenses-1-to-1/content/061.html) (gancho, subidas con descansos, final arriba de todo): Q3, largada, ventana de paradas, últimas 5 vueltas y resultado definitivo. Los valles también se diseñan: el lunes en la fábrica es tranquilo, sin urgencias salvo crisis. En el año: tests, primera carrera, paquete de mayo, cierre del mercado en verano, definición del auto siguiente, final. Nunca tres picos seguidos sin una semana de aire.

**Una carrera más.** El informe del domingo termina con «Lo que viene»: tres cosas con fecha (I6), una de ellas sembrada en esta carrera. El botón dice el próximo hito («Avanzar hasta que llegue el piso nuevo, jueves»), no «Continuar». Y siempre se puede cortar ahí sin perder nada: enganchar con ganas, no con trampas.

## 4. Lo que falta (respecto de DESIGN, tipos y encargos)

**Imprescindible**

| | Qué | Dueño |
|---|---|---|
| **I1** | **Cuaderno del jefe.** Cada decisión de peso (fichaje, pieza, foco, voto, promesa, desautorización) guarda fecha, alternativas, resultado previsto y día de revisión. Ese día llega «Lo que decidiste el 14/3»: previsto, real, causa principal. Tipo: `decisions: {id,date,kind,summaryKey,vars,expected,reviewOn,actual?,verdict?}[]`; ayudante `logDecision()` en `common.ts`. Resuelve los principios 2 y 8 a la vez | nucleo; lo llaman todos |
| **I2** | **Plan del domingo.** Antes de la carrera, 3 o 4 tarjetas «si pasa… hacemos…»: SC entre vueltas X e Y, lluvia, rival que para antes, compañero más rápido. En vivo, la decisión aparece con tu respuesta previa marcada y se confirma con una tecla. Tipo: `StrategyPlan.triggers?: {when,fromLap,toLap,optionId}[]` | motor-estrategia, pantallas |
| **I3** | **Desautorizar al muro.** Si elegís distinto de `recommended`, queda registrado. Si acertás, sube tu autoridad con el estratega; si errás, baja, y tras 3 fallos en 6 sus consejos llegan más tarde y con rangos más anchos. Respaldar un error ajeno en público suma unidad. Los modos de ritmo y batería son libres: esto vale sólo para las decisiones | motor-estrategia, personas |
| **I4** | **Delegar con condiciones.** `delegate` deja de ser sí/no: `{mode:'yo'\|'consultame'\|'resolvé', maxM?, notIf?:('armonia'\|'legalidad'\|'tope')[]}`. Ejemplo: «Fabricación: resolvé, salvo que pase de 2 M». Lo resuelto llega en un solo parte semanal | nucleo, ui-base |
| **I5** | **Auditoría de la parrilla.** Tabla de los 11 equipos: piezas estrenadas, túnel asignado, gasto estimado con margen, sanciones. Se alimenta de los **documentos de novedades** del viernes, como los [reales de la FIA](https://www.fia.com/system/files/decision-document/2026_british_grand_prix_-_car_presentation_submissions.pdf): componente, motivo («carga local», «específica del circuito», «confiabilidad») o «sin novedades». Leerlos da pistas de qué copiar o protestar | tecnica, pantallas |
| **I6** | **Horizonte.** `api.horizon(s)` devuelve lo que madura en 7 días, en 3 carreras y en el año (piezas, contratos, votos, revisiones, ultimátums, obras). Lo usan el Escritorio, el botón Avanzar y el informe. Regla: si algún tramo queda vacío, `mundo` siembra algo | nucleo, mundo, ui-base |
| **I7** | **Concepto del auto.** Entre julio y octubre se elige una de 3 filosofías del auto siguiente: techo alto y ventana angosta, equilibrada, o conservadora y barata. Fija el techo por área, sesga la correlación y se confirma recién en los tests. Cambiarla a mitad de año se puede: cuesta 6 a 8 semanas y tope. Los rivales también aciertan y fallan | tecnica |
| **I8** | **Bots tramposos.** En `tools/balance/`: «todo al año próximo», «sólo piso», «siempre a fondo», «siempre dos paradas», «nunca reparar», «aceptar todo patrocinador». Ninguno puede superar a un bot equilibrado por más de un puesto en 5 temporadas | nucleo, motor-estrategia |
| **I9** | **Libro de compromisos.** Promesas a pilotos, staff, dueños, patrocinadores y prensa: `{to,textKey,metric,target,due,progress,status}`. Aviso 3 semanas antes de vencer. Ninguna condición oculta; si la causa fue ajena (lesión, sanción), se renegocia | personas, negocio, mundo |
| **I10** | **Simulacro de muro.** Configuración de carrera de 12 vueltas, goma usada y SC garantizado, con tus autos; 4 a 5 minutos; se puede saltear y repetir como entrenamiento | nucleo, motor-estrategia, ui-base |

**Muy bueno**

| | Qué | Dueño |
|---|---|---|
| **M1** | **Ocho voces fijas** por equipo, ficticias: jefa de gabinete (filtra el correo y es la ayuda del juego), jefa de prensa, jefe de mecánicos, chofer del camión, encargada de compuestos, telemetrista joven, cocinero, ingeniera del túnel. Reaccionan a lo que hiciste y pueden irse. Son el termómetro de `climate` | guion-historias, mundo |
| **M2** | **Tablero de asientos** del año próximo: 22 butacas con confirmado, opción, rumor (con quién lo dice y qué crédito tiene) y vacante. Al firmar uno, se ve caer el dominó | personas, pantallas |
| **M3** | **Reglas internas entre compañeros**, firmadas en pretemporada: quién para primero, si se devuelve el puesto por una parada mala, hasta dónde pelean, quién estrena piezas. El caso real son las [reglas papaya](https://www.the-race.com/formula-1/mclaren-defence-of-controversial-lando-norris-oscar-piastri-team-order) y Monza 2025. Romperlas cuesta más que no tenerlas. Tipo: `Team.houseRules` | personas, motor-estrategia, guion-historias |
| **M4** | **¿Fue mala suerte?** Las chances se dicen «3 de cada 4», y en Historia hay una cuenta: «de 40 veces que te dijimos 75 %, salió 29». Honestidad demostrada, sin tocar un dado | nucleo, pantallas |
| **M5** | **Autopsia del lunes.** ¿Y si parábamos en la 22? Se rehace la carrera desde ese punto con 12 semillas y rivales que reaccionan; responde un rango («P5 a P8, lo más probable P6»). Corre en un Worker | motor-estrategia, nucleo |
| **M6** | **Resultado provisorio.** Entre la bandera y el definitivo pasan horas: peso, combustible, desgaste de la plancha. En Las Vegas 2025 los dos McLaren cayeron [tres horas después, por décimas de milímetro](https://www.autosport.com/f1/news/the-plank-wear-rules-mclaren-broke-in-las-vegas-gp/10779216/). Auto muy bajo + rebote + bordillos = riesgo real, avisado al armar la puesta a punto. Documentos FIA numerados y con hora | nucleo, motor-fisica |
| **M7** | **Reglas finas como recurso** ([Reglamento 2026, sección B](https://api.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_b_sporting_-_iss_07_-_2026-06-25.pdf)): excepciones al toque de queda, 6, 5 y 4 por año según el período; sin cupo, los dos autos largan de boxes (B9.5.3). Riesgo de calor: sobre 31 °C de índice va el sistema de refrigeración; el piloto puede rechazarlo y lleva 0,5 kg de lastre (B1.5.10). Riesgo de lluvia: sobre 40 % se abre trabajo extra en parque cerrado (B1.5.11). Protestar cuesta [20.000 € de depósito](https://www.planetf1.com/news/fia-20000-protest-fees-after-red-bull-mercedes-mclaren-clashes) | nucleo, mundo |
| **M8** | **Agenda del fin de semana:** 4 huecos reales a repartir entre caminar la pista, charla del viernes con todo el equipo, garaje del juvenil en F2, jefes rivales, socios a la noche y media hora a solas con un piloto. Salen de la [jornada de Vowles](https://www.autosport.com/f1/news/how-an-f1-team-boss-spends-a-grand-prix-weekend/10746856/) | mundo, pantallas |
| **M9** | **El último cambio de goma.** Ves qué monta cada rival cuando se desconectan las mantas. A los 5 minutos las ruedas tienen que estar puestas (B5.5.3): si llovizna a los 4, es tarde | motor-estrategia, render-autos |
| **M10** | **Quién sube al podio.** Si vas a ganar, en la última vuelta [elegís quién recibe el trofeo del equipo](https://www.topgear.com/car-news/formula-one/day-life-merc-f1s-motorsport-boss-toto-wolff). Esa persona no lo olvida: moral, lealtad y foto en la sala de trofeos | motor-estrategia, personas |
| **M11** | **Engaño por radio.** Los rivales escuchan. «Box, contrario a Red Bull» existió: [Ferrari, Abu Dabi 2021](https://www.motorsport.com/f1/news/ferrari-dummy-radio-message-abu-dhabi/10403173/). Orden `oppose` (hacé lo contrario que X) y un amague por carrera; el muro rival lo cree según su calidad y tu historial | motor-estrategia, audio |
| **M12** | **Documental del año.** Al cerrar la temporada o tras un despido, 6 a 8 escenas con tus momentos de más peso, los costos y la gente que quedó en el camino. En Frostpunk el peso llegó con [la reflexión final](https://www.pcgamesinsider.biz/news/67933/11bits-marta-fijak-empathising-with-500-people-is-hard-in-frostpunk/). Tipo: `moments: {date,weight,key,vars}[]` | mundo, guion-historias, pantallas |

**Si sobra tiempo**

- **S1. Prueba espalda con espalda** en FP1: un auto con piso nuevo y otro con el viejo, parafina en los alerones y sensores a la vista; decide si la pieza queda. (tecnica, render-autos)
- **S2. Rarezas 2026:** turbo que tarda en cargar en la largada, tope de recarga en la vuelta de formación que deja gomas frías, sobrepaso «accidental» que vacía la batería. Todas [documentadas](https://www.the-race.com/formula-1/the-10-weirdest-quirks-of-f1-2026-cars/). (motor-fisica)
- **S3. Parada por rueda:** cuál tardó, quién la hizo y su racha. (motor-estrategia, render-autos)
- **S4. Jefes rivales con memoria:** lista de favores y agravios con fecha, visible como relación razonada. (mundo)
- **S5. Lunes de estratega:** el muro manda el martes su idea para la próxima; si pedís otra cosa, cambia el programa del viernes. (motor-estrategia, guion-prensa)
- **S6. Tomar la radio:** hasta 2 mensajes propios por carrera al piloto; en la realidad el jefe habla [casi sólo por una orden desobedecida](https://www.autosport.com/f1/news/the-juggling-act-that-makes-up-an-f1-team-principals-weekend/10369782/). Efecto según carácter. (personas, audio)
- **S7. Sala de trofeos** con cascos, piezas famosas y autos por año. (pantallas, render-autos)
- **S8. Copa entre compañeros:** duelo de clasificación y carrera, con contexto (piezas distintas, órdenes). (pantallas)

## 5. La carrera en vivo

**Pregunta que manda:** ¿qué va a pasar en las próximas cinco vueltas y qué puedo hacer yo?

- **Siempre visible, por auto propio (7 datos):** puesto; diferencia adelante y atrás con tendencia; compuesto, edad y rango de caída; batería; plan en curso («Plan B, para entre 31 y 34»); si está en aire limpio o tráfico; una sola alerta, la más grave.
- **A un clic:** gráfico de diferencias de toda la carrera, comparación de vueltas con cualquier auto, mapa de «si parás ahora salís acá», temperaturas, radar, parada esperada de cada rival con probabilidad.
- **Botones con nombre, no deslizadores.** Playsport comprobó que [los botones claros cambiaron la accesibilidad](https://www.gamedeveloper.com/design/making-formula-1-accessible-with-i-motorsport-manager-i-).

**Dirección automática** (activada de fábrica, con velocidad base 8×, ajustable). Parte del modo dinámico de FM26, que [muestra más cuanto más se juega](https://www.footballmanager.com/features/where-storytelling-evolves-fm26s-match-day-experience):

| Momento | Velocidad | Vista |
|---|---|---|
| Largada, vueltas 1 y 2, última vuelta | 1× | TV; a bordo en la largada |
| Parada propia, de la entrada a la salida | 1× | boxes, con cronómetro |
| Pelea de un auto propio a menos de 1 s, SC, primeras gotas, relanzamiento | 2× | TV sobre la pelea |
| Decisión abierta | pausa o 1× (§6) | mapa y tarjeta |
| Seis segundos sin sucesos de peso 3 o más | vuelve a la base en 1 s | táctica |

Con 60 vueltas da 20 a 22 minutos. El jugador puede tomar el control en cualquier momento, y la dirección no se lo pelea hasta que la reactive.

**Que las 70 vueltas digan algo.** La carrera se parte en actos, cada uno con su pregunta en pantalla: *Largada* (¿quién ganó puestos?), *Primer tramo* (¿la goma da para el plan A?), *Ventana* (¿ataco, cubro o espero?), *Segundo tramo* (¿llego o invento?), *Final* (¿arriesgo el auto?). En los tramos quietos hay un botón **¿Y si…?** para preguntarle al muro («¿y si paramos ahora?», «¿y si lo dejo pasar?»): contesta puesto esperado, rango y riesgo. **Tiene que calcular con otra semilla y con el pronóstico, nunca con el clima ni los incidentes reales: si no, es ver el futuro.**

**Decisiones: 4 a 7 en seco, hasta 10 con lluvia.** El vencimiento es físico, no un reloj inventado: «quedan 14 s hasta la entrada de boxes». Cada tarjeta trae la situación en una línea, 2 o 3 opciones con puesto esperado y riesgo, la recomendación con nombre y grado de seguridad, y tu respuesta del plan (I2). Nunca dos tarjetas juntas; si se pisan, manda la del auto mejor ubicado. Si vence, resuelve el ingeniero y queda anotado.

**Pausa inteligente:** se detiene por decisión, bandera roja, abandono propio o sanción propia. Nada más, salvo que el jugador lo pida.

**Después de la bandera:** tres causas con segundos, la decisión que más pesó, lo que hizo mejor el rival, y «Lo que viene». Recién después, tablas.

## 6. Primera partida y dificultad

**Enseñar jugando.** De [George Fan](https://www.gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan): hacer antes que leer, repartir lo nuevo, mensajes sólo para quien se traba.

- Con `rookieHelp`, arranca delegado todo menos auto, pilotos y carrera. Cada área se ofrece cuando importa: patrocinio con la primera oferta, política en la primera votación (fecha 3 o 4), motor cuando falte un elemento, academia en el verano. No se esconde nada: el que quiere entra desde el primer día.
- La ayuda habla por la jefa de gabinete, en una frase, y aparece si pasan 40 segundos sin acción útil o tras el mismo error dos veces. Se apaga para siempre con un toque.
- Todo término tiene ficha; toda ficha tiene un «ver los números».

**Exigente y justa.** La dificultad se separa en tres perillas: calidad de decisión rival, ancho de los rangos de información y paciencia del directorio. La pantalla lo dice así: «Nunca cambia el ritmo, el dinero ni las chances».

- *Accesible y realista:* las decisiones pausan. *Exigente (de fábrica) y leyenda:* corren a 1× hasta el límite físico; la primera carrera de toda partida pausa igual.
- **Perder enseña:** después de un domingo malo, siempre una causa, una acción posible y una noticia buena de otro frente.
- **El despido nunca sorprende:** aviso con motivo, ultimátum con meta y fecha, y recién ahí la puerta. Después el juego sigue: 2 a 6 semanas sin equipo, ofertas acordes a tu historia, y quizá un equipo peor con un proyecto mejor.
- **Festejar en relativo:** un décimo con el peor auto suena y se ve como victoria. Rendimiento = puesto logrado contra puesto esperado, y lo usan directorio, prensa, patrocinadores y moral por igual.
- Una sola ranura «de hierro» opcional; el azar guardado en la partida ya desalienta recargar por suerte.

## 7. Veinte preguntas para saber si es bueno

1. ¿A los 5 minutos ya tomaste una decisión de carrera y viste su efecto?
2. ¿La primera carrera termina antes de los 80 minutos de juego?
3. ¿Un novato explica, sin ayuda, por qué terminó donde terminó?
4. ¿Las tres causas del informe coinciden con los datos de la sesión en 20 carreras al azar?
5. ¿Hubo al menos una decisión que te hizo dudar más de 10 segundos en cada carrera?
6. ¿Alguna opción se elige más del 70 % de las veces? ¿Cuál?
7. ¿Ganaste alguna vez yendo contra el muro? ¿Y te arrepentiste otra?
8. ¿Algún bot tramposo le gana al equilibrado?
9. ¿La IA respeta tope, túnel, plazos y compuestos en 10 temporadas?
10. ¿Una carrera de 60 vueltas dura entre 18 y 24 minutos con la dirección automática?
11. ¿Hay más de 3 minutos reales seguidos sin nada que mirar o preguntar?
12. ¿Cuántas veces leíste la misma frase de radio o prensa en una temporada? (meta: 0)
13. ¿Algún mensaje contradijo lo que acababa de pasar? (meta: 0)
14. ¿Podés nombrar a tres empleados y qué les debés?
15. ¿Las 20 tareas frecuentes se hacen en dos clics o menos?
16. ¿Pasó algo importante en el mundo sin que lo provocaras?
17. ¿Un mal resultado te dio ganas de correr la próxima o de cerrar el juego?
18. ¿El segundo año se siente distinto del primero? ¿Y el quinto?
19. ¿Un fanático encontró tres detalles que no vio en otro juego y ningún error de reglamento?
20. Al cerrar, ¿qué estabas esperando? Si nadie contesta algo con fecha, falla el horizonte.

**Límites de esta investigación:** Reddit, Nexus Mods, Overtake y el foro de Frontier no dejaron entrar, así que las voces de jugadores salen de reseñas de Steam y no hay un ranking confiable de mods de F1 Manager. El principio de Schell se tomó de un resumen de sus «lentes», no del libro.
