/** Después de la carrera, todavía con los auriculares al cuello. */
import { board, conf, D, D2, fab, fans, fat, fia, flag, leak, mates, mor, pit, pres, relT, rep, spon, uni } from '../fx';
import { A, B, C, E, H, p, type Pregunta } from './_kit';

export const CARRERA: Pregunta[] = [
  // ───────────── Ganaron ─────────────
  p('post-gano', 'post', 'd', 'horquilla vespertino', 9, ['Ganó {pilotoApellido} en {ultimoLugar}. ¿En qué momento supo que la tenían?', '{pilotoApellido} ganó el {ultimoGp}. ¿Respiró en algún momento de la última media hora?'], [
    C('Cuando lo vi pasar por la meta. Antes no, porque en este deporte antes no existe.', '{jefe}: «Antes de la meta no existe»', pres(-4), mor(3, D)),
    B('En la primera tanda. Cuidaba gomas y aun así nadie se acercaba.', '{equipo}, con autoridad: «Nadie se acercaba»', fans(2), mor(5, D), pres(3)),
    H('Nunca. En el muro teníamos una alarma de temperatura que no le contamos a nadie.', '{equipo} ganó con una alarma encendida', rep(1), fans(1), leak(1)),
  ], 'gano'),
  p('post-gano-margen', 'post', '', 'tercera previa', 7, 'La diferencia con el segundo fue de {margen}. ¿Ese es el margen real del auto?', [
    C('Es el margen de hoy, con esta temperatura y este asfalto. En la próxima es otro.', '{jefe}: «Es el margen de hoy»', pres(-3)),
    H('No. Los otros se molestaron entre ellos y nosotros corrimos solos.', '{jefe} explica la ventaja: «Corrimos solos»', rep(1)),
    B('Podía ser más grande. Levantamos en las últimas ocho vueltas.', '{equipo} ganó «levantando»', fans(1.5), pres(4), board(1)),
  ], 'ganamos'),
  p('post-primer-triunfo', 'post', 'd', 'vespertino horquilla', 12, 'Primera victoria de {pilotoApellido}, después de {primerTriunfo} carreras. ¿Qué se dijeron en el parque cerrado?', [
    C('Nada. Me abrazó y no soltaba.', 'El abrazo de {pilotoApellido} y {jefe}', mor(6, D), conf(3, D), fans(2)),
    B('Le dije que mañana lo espero a las nueve. Se rio, pero iba en serio.', '{jefe} citó a {pilotoApellido} para mañana a las nueve', mor(4, D), pres(1), fans(1)),
    H('Que hubo días en los que dudé. Se lo debía.', '{jefe} le confesó a {pilotoApellido} que había dudado', rep(1), mor(3, D), conf(4, D)),
  ], 'primerTriunfo'),
  p('post-doblete', 'post', '', 'vespertino previa', 11, 'Uno y dos en {ultimoLugar}. ¿Hubo una instrucción para que terminaran en ese orden?', [
    C('Hubo una instrucción para que terminaran. El orden se lo ganaron.', '{jefe}: «El orden se lo ganaron»', uni(3), board(3), fans(1)),
    H('Les pedimos que no se atacaran después de la última parada. No me gusta, pero me gusta menos perder cuarenta puntos.', '{equipo} admitió que congeló posiciones', rep(0.5), mor(-3), board(3)),
    B('No. Pelearon hasta el final y yo no miré.', '{jefe} dejó pelear a sus pilotos «y no miró»', fans(2.5), mates(2), fat(2, 'manager')),
  ], 'doblete'),
  p('post-primera-anio', 'post', '', 'vespertino row', 7, 'Es la primera victoria del año para {equipo}. ¿Qué quedó atrás esta tarde?', [
    C('Muchas reuniones largas. Las próximas van a ser igual de largas, pero con otra cara.', '{equipo} ganó y promete reuniones «con otra cara»', fab(4), pres(-4)),
    H('La duda de si íbamos por el camino correcto. La tuvimos todos, yo antes que nadie.', '{jefe}, tras ganar: «La duda la tuvimos todos»', rep(1.5), fab(3)),
    B('Una lista de gente que nos daba por terminados. La tengo guardada.', '{jefe} tiene «una lista guardada»', fans(2), pres(2), rep(-0.5)),
  ], 'primeraDelAnio hechas>=4'),
  p('post-gano-lluvia', 'post', '', 'horquilla tercera', 7, 'Ganaron con agua. ¿Fue la mano del piloto o la llamada del muro?', [
    C('La llamada la hicieron entre los dos. {estratega} preguntó tres veces cómo estaba la última curva.', 'Tres preguntas por la última curva: así ganó {equipo} con agua', fab(3), mor(2)),
    B('Del muro. Entramos una vuelta antes que todos y ahí se terminó la carrera.', '{jefe}: «Entramos antes y ahí se terminó»', fab(4), mor(-1), fans(1)),
    H('Un poco de suerte también. La nube podía ir para el otro lado.', '{jefe} le agradeció a una nube', rep(0.5), fans(1)),
  ], 'ganamos lluvia'),
  // ───────────── Podio, puntos, remontada ─────────────
  p('post-podio', 'post', 'd', 'previa horquilla', 7, '{pilotoApellido} terminó {podio}.º. ¿Había algo más o esto era lo máximo?', [
    C('Era lo que había hoy, y lo sacamos entero. Me voy en paz.', '{jefe} se va «en paz» con el podio', mor(3, D), pres(-3)),
    H('Había un puesto más. Lo perdimos en la segunda parada.', '{jefe}: «Había un puesto más»', rep(1), pit(0.5), fab(-1)),
    B('Había una victoria. Va a llegar.', '{equipo} siente que se le escapó una victoria', mor(3, D), fans(1), pres(3)),
  ], 'podio !primerPodio'),
  p('post-primer-podio', 'post', 'd', 'vespertino escalon', 11, 'Primer podio de {pilotoApellido}. Se lo veía mirando el trofeo como si fuera prestado. ¿Se lo esperaban?', [
    C('Lo esperábamos en algún momento. No un domingo con tanta gente adelante.', '{equipo} celebra el primer podio de {pilotoApellido}', mor(5, D), fans(1.5)),
    B('Sí. El viernes a la noche ya habíamos hecho lugar en la vitrina.', '{equipo} ya le había hecho lugar al trofeo', mor(4, D), fans(2), pres(2)),
    H('No. Si alguien de mi equipo te dice que sí, te está mintiendo.', '{jefe}, sobre el podio: «No lo esperábamos»', fans(2), rep(1), mor(3, D)),
  ], 'primerPodio'),
  p('post-remontada', 'post', 'd', 'tercera horquilla', 7, 'De {largo}.º a {carrera}.º. ¿Cuánto fue estrategia y cuánto fue {pilotoApellido}?', [
    C('Mitad y mitad. Le dimos goma fresca en el momento justo y {g:piloto|él|ella} hizo lo que hay que hacer con eso.', '{equipo} y {pilotoApellido}, una remontada a medias', mor(4, D), fab(2)),
    B('Todo suyo. Nosotros mirábamos la pantalla como ustedes.', '{jefe}: «Fue todo de {pilotoApellido}»', mor(7, D), fans(1.5), fab(-1)),
    H('Un par de puestos se los regalaron los que rompieron. El resto lo pasó en la pista, que no es poco.', '{jefe} hizo la cuenta fina de la remontada', rep(0.5), mor(1, D)),
  ], 'remonto'),
  p('post-pasadas', 'post', 'd', 'horquilla goma', 5, 'Contamos {pasadas} adelantamientos de {pilotoApellido}. ¿Cuál le gustó más?', [
    C('El que no hizo. Había uno que terminaba en la grava y levantó a tiempo.', 'El adelantamiento que {pilotoApellido} no hizo', mor(3, D), conf(2, D)),
    B('Todos. Que me los manden en un video y lo miro en el avión.', '{jefe} quiere el video de {pilotoApellido}', mor(4, D), fans(2)),
    H('Ninguno, si te soy franco. Con una clasificación normal no hacía falta pasar a nadie.', '{jefe}: con otra clasificación «no hacía falta pasar a nadie»', mor(-1, D), rep(0.5)),
  ], 'pasadas'),
  p('post-brillo', 'post', 'd', 'vespertino corde', 5, 'Fue una de las mejores carreras de {pilotoApellido} este año. ¿Qué hizo distinto?', [
    C('Pidió menos cambios en el volante. Se sentó, puso lo que habían acordado y corrió.', '{pilotoApellido} tocó menos botones y corrió mejor', mor(4, D), conf(2, D)),
    B('Nada. Así corre cuando lo dejamos en paz.', '{jefe}: {pilotoApellido} corre así «cuando lo dejamos en paz»', mor(5, D), fans(1), fab(-1)),
    H('El auto lo ayudó por primera vez en varias fechas. También hay que decirlo.', '{jefe} repartió el mérito de {pilotoApellido}', fab(3), mor(1, D)),
  ], 'brillante'),
  p('post-mejor-esperado', 'post', '', 'previa vespertino', 6, 'Se llevan {sumaron} puntos, bastante más de lo que venían sumando. ¿Es el auto o es {ultimoLugar}?', [
    C('Es {ultimoLugar} y es el trabajo del último mes. No sabría darles un porcentaje.', '{equipo} no se marea con los puntos', fab(3), pres(-3)),
    B('Es el auto. Van a verlo de nuevo.', '{jefe}: «Van a verlo de nuevo»', fans(1.5), pres(3), board(2)),
    H('Es la pista. Se parece mucho a la que nos gusta en el simulador, y quedan pocas así.', '{jefe} avisa que quedan pocas pistas como {ultimoLugar}', rep(1), board(-1)),
  ], 'sorpresa sumaron>=4'),
  p('post-dos-puntos', 'post', '', 'previa', 4, 'Los dos autos en los puntos, {mejor}.º y {peor}.º. ¿Qué vale más, eso o un podio suelto?', [
    C('Eso. Los campeonatos de constructores se hacen con el segundo auto.', '{jefe}: el campeonato «se hace con el segundo auto»', uni(3), board(2)),
    H('Un podio lo recuerdan todos y esto lo recuerda el que paga los premios. Hoy me quedo con esto.', '{jefe} se queda con los dos autos en puntos', rep(0.5), spon(1)),
    B('Quiero las dos cosas.', '{jefe} quiere podios y también regularidad', fans(1), pres(2)),
  ], 'dosEnPuntos mejor>=4'),
  // ───────────── Salió mal ─────────────
  p('post-doble-abandono', 'post', '', 'vespertino horquilla', 11, 'Dos autos, dos abandonos. ¿Qué les dice a los mecánicos esta noche?', [
    C('Que se vayan a dormir. El auto va a estar igual de roto mañana a las diez.', '{jefe} mandó a dormir a los mecánicos', fab(5), pres(-1)),
    H('Que les fallamos. Trabajaron cuatro días para mirar media carrera desde el garaje.', '{jefe} a los mecánicos: «Les fallamos»', fab(4), rep(1), board(-1)),
    B('Que en la próxima los quiero a los dos en los puntos.', '{equipo} promete revancha con los dos autos', pres(4), fans(0.5), fab(-1)),
    E('Lo que les digo a ellos se lo digo a ellos.', '{jefe}, cortante tras el doble abandono', pres(2)),
  ], 'dobleAbandono'),
  p('post-rotura', 'post', 'd', 'carga previa', 9, 'A {pilotoApellido} lo dejó a pie {rotura} en la vuelta {vuelta}. ¿Hubo algún aviso antes?', [
    C('Un número raro en la telemetría, dos vueltas antes. Todavía no sabemos si tiene que ver.', '{equipo} vio «un número raro» antes de la rotura', fab(1), pres(-1)),
    H('Sí, y decidimos seguir. Fue decisión mía.', '{jefe}: «Hubo un aviso y decidimos seguir»', rep(1.5), mor(-2, D), board(-1)),
    E('Lo vamos a abrir en la fábrica y después hablamos.', '{equipo} abrirá el auto de {pilotoApellido} antes de hablar', pres(1)),
    A('Le vamos a mandar la pieza de vuelta al que la hizo, con una nota.', '{jefe} le devolverá la pieza a quien la hizo, «con una nota»', fans(1), fab(-3), pres(1)),
  ], 'rotura'),
  p('post-despiste', 'post', 'd', 'chicana horquilla', 9, ['{pilotoApellido} se fue por su cuenta en la vuelta {vuelta}. ¿Está bien? ¿Y ustedes con {g:piloto|él|ella}?', 'Abandono de {pilotoApellido} por un error propio. ¿Qué le dijo cuando volvió caminando?'], [
    C('Está bien, y eso es lo primero que le pregunté. El auto se arregla.', '{jefe}, tras el golpe de {pilotoApellido}: «El auto se arregla»', mor(5, D), rep(0.5), fab(-1)),
    H('Le dije que era una vuelta para no arriesgar, y me dijo que ya lo sabía.', '{jefe}: «Era una vuelta para no arriesgar»', mor(-3, D), rep(0.5), conf(1, D)),
    B('Que la próxima frene cinco metros antes.', 'El consejo de {jefe} a {pilotoApellido}: «Cinco metros antes»', mor(-5, D), fans(1)),
  ], 'despiste'),
  p('post-choque-rival', 'post', 'd', 'cordolo row', 8, '{tocado} y {pilotoApellido} se tocaron en la vuelta {tocadoVuelta}. ¿De quién fue la culpa?', [
    C('Un incidente de carrera. Los dos querían la misma curva y entra uno.', '{jefe} no buscó culpables en el toque de {pilotoApellido}', rep(1), fia(1), mor(-1, D)),
    H('Miré la repetición cuatro veces. Un setenta por ciento nuestra.', '{jefe} se hizo cargo del toque: «Setenta por ciento nuestra»', rep(1.5), mor(-4, D)),
    A('Del otro auto. Y el que paga el alerón soy yo.', '{jefe}: la culpa es del otro «y el alerón lo pago yo»', mor(5, D), fans(2), fia(-2), pres(1)),
  ], 'tocado'),
  p('post-toque-interno', 'post', 'd', 'chicana horquilla', 14, ['{pilotoApellido} y {companeroApellido} se tocaron en la vuelta {tocadoVuelta}. ¿Qué pasó adentro del equipo en estas dos horas?', 'Se tocaron sus dos autos. ¿Hay un culpable o prefiere decir que hay dos?'], [
    C('Hay dos pilotos que quieren ganar y un jefe que tendría que haber hablado antes. Eso lo arreglo yo.', '{jefe}, tras el toque entre los suyos: «Tendría que haber hablado antes»', uni(4), mates(3), rep(1)),
    H('Fue {pilotoApellido}. Se tiró desde muy lejos y se lo dije delante del otro.', '{jefe} señaló a {pilotoApellido} por el toque interno', mor(-9, D), mor(4, D2), uni(-4), rep(0.5)),
    B('Va a haber reglas nuevas desde la próxima carrera, y no las van a escribir ellos.', '{equipo} tendrá reglas nuevas entre pilotos', board(3), mor(-3), uni(-1), flag('said.equalStatus', -0.5)),
    E('Lo que se rompió fueron dos alerones, no un equipo.', '{jefe}: «Se rompieron dos alerones, no un equipo»', pres(2), uni(-1)),
  ], 'toqueInterno'),
  p('post-cero-buen-auto', 'post', '', 'tercera vespertino', 8, 'Se van sin puntos con un auto que suma casi siempre. ¿Qué falló primero?', [
    C('La clasificación. De ahí en adelante corrimos la carrera de otros.', '{equipo} «corrió la carrera de otros»', pres(-1)),
    H('Falló el muro. Teníamos la goma equivocada en el momento equivocado.', '{jefe} le apuntó al muro', rep(1), fab(-3), mor(3)),
    B('Todo. Por eso no me preocupa: todo no falla dos veces seguidas.', '{jefe}: «Todo no falla dos veces seguidas»', fans(1), pres(3)),
    E('Necesito ver los datos antes de contestar eso.', '{jefe} pidió tiempo para explicar el cero'),
  ], 'enCero meta<=6'),
  p('post-parada', 'post', 'd', 'previa tercera', 8, 'La parada de {pilotoApellido} duró {parada}. ¿Le costó la carrera?', [
    C('Le costó dos puestos. La gente que estaba en esa rueda ya lo sabe, no hace falta que se lo diga nadie más.', '{jefe} protege al equipo de boxes', pit(0.5), fab(4), mor(-1, D)),
    H('Sí. Hoy el piloto estuvo por encima de nosotros.', '{jefe}: «Hoy {pilotoApellido} estuvo por encima de nosotros»', mor(5, D), fab(-2), rep(1)),
    B('Vamos a hacer cien paradas antes de la próxima, y yo voy a estar ahí contándolas.', '{jefe} promete cien paradas de práctica', pit(1), fab(-3), fat(2, 'pit')),
  ], 'parada'),
  p('post-sancion', 'post', 'd', 'vespertino corde', 7, 'Los {sancion} segundos a {pilotoApellido} le cambiaron la tarde. ¿Van a pedir una revisión?', [
    C('No. La vimos con ellos y la entendimos, aunque no nos guste.', '{equipo} no apelará la sanción', fia(5), mor(-2, D)),
    H('Lo estamos mirando. Para pedir una revisión hay que llevar algo nuevo, no alcanza con la bronca.', '{jefe}: para revisar una sanción «no alcanza con la bronca»', rep(1), mor(1, D)),
    A('Vamos a pedir que nos expliquen la diferencia con la maniobra de la vuelta anterior.', '{equipo} pide explicaciones a los comisarios', fia(-6), mor(4, D), fans(1.5), pres(1)),
  ], 'sancion'),
  p('post-orden', 'post', '', 'chicana row', 9, 'Escuchamos la radio de la vuelta {ordenVuelta}: {ordenCede} tenía que dejar pasar a {ordenPasa}. ¿Era necesario?', [
    C('En ese momento, con esas gomas, sí. Ganamos puntos con eso.', '{equipo} defiende la orden que se escuchó por radio', board(2), uni(-1)),
    H('Visto ahora, no. No sirvió para nada y dejó una herida.', '{jefe}: la orden «no sirvió para nada»', rep(1), mor(2), board(-2)),
    B('Ustedes escucharon una frase. Yo escuché las veinte anteriores.', '{jefe}: «Yo escuché las veinte frases anteriores»', pres(1), uni(1)),
  ], 'ordenPasa'),
  p('post-sc', 'post', '', 'tercera previa', 4, 'El auto de seguridad cambió la carrera. ¿Los ayudó o los perjudicó?', [
    C('A unos les tocó y a otros no. En un año entero se empareja.', '{jefe}: la suerte «se empareja en el año»', pres(-2)),
    H('Salió dos vueltas después de nuestra parada. Quince segundos tirados.', '{equipo} lamenta «quince segundos tirados»', mor(1), rep(0.5)),
    B('Lo estábamos esperando. Paramos cuando los demás todavía preguntaban.', '{jefe}: «Los demás todavía preguntaban»', fab(3), fans(1), pres(1)),
  ], 'neutralizada'),
  p('post-roja', 'post', '', 'corde previa', 5, 'Con la bandera roja todos cambiaron gomas gratis. ¿Hay que cambiar esa regla?', [
    C('Es igual para todos y todos la conocemos.', '{jefe} no tocaría la regla de la bandera roja', fia(2), pres(-1)),
    H('Hoy nos perjudicó. El día que nos ayudó no dije nada, así que mejor me callo.', '{jefe} y la bandera roja: «Mejor me callo»', rep(1.5), fans(1)),
    B('Sí. Que se cambien sólo las gomas rotas.', '{jefe} quiere cambiar la regla de la bandera roja', fia(-1), fans(1), pres(1)),
  ], 'roja'),
  p('post-rival-gano', 'post', 't', 'vespertino cordolo', 5, '{rival} sumó {rivalSumo} puntos y ustedes {sumaron}. ¿Se les está escapando?', [
    C('Un domingo. En el próximo circuito la cuenta puede dar vuelta.', '{equipo} no da por perdida la pelea con {rival}', pres(-1), relT(1)),
    H('Hoy fueron mejores en todo lo que se mide. No tengo una excusa buena.', '{jefe}: {rival} fue mejor «en todo lo que se mide»', rep(1), relT(5), fab(-1)),
    B('Que disfruten. El auto que traemos en la próxima es otro.', '{jefe} le avisa a {rival} que trae otro auto', fans(1), pres(3), relT(-3)),
  ], 'rivalSumo>=8 !ganamos'),
  p('post-enojo', 'post', 'd', 'chicana goma', 5, '{pilotoApellido} se fue del circuito sin hablar con nadie. ¿Es con el equipo?', [
    C('Es con el resultado. Mañana me va a mandar un mensaje larguísimo.', '{jefe} espera «un mensaje larguísimo» de {pilotoApellido}', mor(2, D), pres(-1)),
    H('Conmigo, creo. Y algo de razón tiene.', '{jefe}, sobre el enojo de {pilotoApellido}: «Algo de razón tiene»', mor(4, D), rep(0.5), board(-1)),
    B('Prefiero que se vaya así a que se vaya silbando.', '{jefe} prefiere ver a {pilotoApellido} con bronca', mor(2, D), fans(1)),
  ], 'abandono !lesion'),
  p('post-gomas', 'post', 'd', 'tercera', 4, '{pilotoApellido} hizo {paradas|parada|paradas}. ¿Era el plan o se fue armando sobre la marcha?', [
    C('Teníamos dos planes y usamos el segundo desde la vuelta diez.', 'El plan B de {equipo} arrancó en la vuelta diez', fab(1)),
    H('Se fue armando. El plan duró hasta la primera curva.', '{jefe}: el plan «duró hasta la primera curva»', fans(1), rep(0.5)),
    E('El plan era terminar lo más adelante posible.', '{jefe} no soltó el plan de carrera'),
  ], 'paradas'),
  p('post-costo', 'post', 'd', 'balance', 6, 'El golpe de {pilotoApellido} se calcula en {dano}. ¿Hay repuestos para la próxima?', [
    C('Hay. No del último modelo, pero hay.', '{equipo} correrá con repuestos «que no son del último modelo»', pres(-1), mor(-1, D)),
    H('Nos obliga a frenar una pieza nueva dos semanas. Es así de concreto.', 'El golpe de {pilotoApellido} frena una mejora', rep(0.5), fab(-2), mor(-3, D)),
    B('Lo pagan los puntos que va a sumar.', '{jefe}: el golpe «lo pagan los puntos que va a sumar»', mor(4, D), board(-1), fans(0.5)),
  ], 'dano'),
  p('post-ganaron-otros', 'post', '', 'corde vespertino', 3, 'Ganó {ganador}, de {ganadorEquipo}. ¿Vieron algo ahí que se pueda aprender?', [
    C('Cómo cuidó la goma en el medio. Lo vamos a mirar cuadro por cuadro.', '{equipo} va a estudiar al ganador cuadro por cuadro', fab(1), rep(0.5)),
    H('Que cuando no se equivocan no hay mucho para hacer.', '{jefe}: «Cuando no se equivocan no hay mucho para hacer»', rep(1), mor(-1)),
    B('Que se los puede correr. Los tuvimos a la vista más tiempo que nunca.', '{jefe}: «Se los puede correr»', mor(2), fans(1), pres(2)),
  ], '!ganamos'),
  p('post-muro', 'post', '', 'horquilla goma', 2.5, '¿Qué fue lo peor de la carrera, visto desde el muro?', [
    C('El café. Todo lo demás se puede corregir en la fábrica.', '{jefe}: «Lo peor fue el café»', fans(1.5), pres(-2)),
    H('Las diez vueltas en las que no sabíamos si la goma llegaba. Nadie hablaba.', 'Diez vueltas de silencio en el muro de {equipo}', rep(0.5), fans(0.5)),
    B('Que se terminó. Con cinco vueltas más pasábamos a otro.', '{jefe} quería «cinco vueltas más»', mor(1), pres(1)),
  ], '!ganamos !dobleAbandono'),
];
