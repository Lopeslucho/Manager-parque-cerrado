/** Conferencia antes de la carrera, segunda parte: pilotos, política, plata, gente y lo que dijiste antes. */
import { board, conf, D, D2, fab, fans, fat, fia, flag, leak, mates, mor, pol, pres, relT, rep, spon, uni } from '../fx';
import { A, B, C, E, H, p, type Pregunta } from './_kit';

export const PREVIA2: Pregunta[] = [
  // ───────────── Pilotos ─────────────
  p('piloto-gano', 'pre', 'd', 'vespertino cordolo', 7, '{pilotoApellido} llega de ganar en {ultimoLugar}. ¿Cómo se maneja a un piloto que acaba de ganar?', [
    C('Se lo deja dormir. Y el jueves se le muestra la vuelta en la que casi la pierde.', '{jefe}: a {pilotoApellido} «le mostramos la vuelta en la que casi la pierde»', mor(3, D), pres(-1)),
    B('Se le da un auto para que gane otra.', '{equipo} quiere otra victoria de {pilotoApellido}', mor(5, D), fans(1), pres(3)),
    H('Es más fácil que manejar al otro, te lo aseguro.', '{jefe} y el otro lado de la victoria', rep(0.5), mor(-3, D2), mor(1, D)),
  ], 'gano'),
  p('piloto-podio', 'pre', 'd', 'previa horquilla', 5, '{pilotoApellido} fue {podio}.º en {ultimoLugar}. ¿Se lo ve con ganas de más o con miedo de perderlo?', [
    C('Con sueño. Estuvo hasta las dos de la mañana mirando la telemetría.', '{pilotoApellido}, del podio a la telemetría', mor(3, D)),
    B('Con ganas de más. Yo también.', '{equipo} y {pilotoApellido} quieren más', mor(3, D), fans(0.5), pres(2)),
    H('Se enojó por no haber terminado un puesto más arriba. Me gustó verlo así.', '{pilotoApellido} se enojó con su propio podio', mor(2, D), rep(0.5)),
  ], 'podio !primerPodio'),
  p('remonto', 'pre', 'd', 'tercera horquilla', 6, '{pilotoApellido} largó {largo}.º en {ultimoLugar} y terminó {carrera}.º. ¿Por qué no larga más adelante?', [
    C('Los domingos lee la carrera como pocos. El sábado estamos trabajando juntos, y hay cosas nuestras también.', '{jefe}: {pilotoApellido} «lee la carrera como pocos»', mor(5, D)),
    H('Porque en clasificación todavía le sobra una curva por vuelta. Lo sabe.', 'La curva que le sobra a {pilotoApellido}', rep(0.5), conf(1, D), mor(-1, D)),
    B('Si larga adelante, gana. Es así de simple.', '«Si larga adelante, gana»', mor(4, D), pres(3), fans(1)),
  ], 'remonto'),
  p('cayo', 'pre', 'd', 'tercera previa', 5, '{pilotoApellido} perdió {cayo|puesto|puestos} en {ultimoLugar} respecto de la largada. ¿Qué pasó en ese auto?', [
    H('Nos quedamos sin goma quince vueltas antes de lo que habíamos calculado. Eso es del muro, no de {g:piloto|él|ella}.', '{jefe} liberó a {pilotoApellido}: «Eso es del muro»', mor(4, D), rep(1), fab(-1)),
    C('Hubo tráfico y una parada que no salió. Nada que se arregle gritando.', '{equipo} le quita dramatismo a la caída de {pilotoApellido}', pres(-1), mor(1, D)),
    B('Pasó que se defendió poco. Se lo dije.', '{jefe} le reprochó a {pilotoApellido} que se defendió poco', mor(-6, D), pres(1)),
  ], 'cayo'),
  p('rotura', 'pre', 'd', 'carga previa', 7, 'A {pilotoApellido} lo dejó a pie {rotura} en la vuelta {vuelta} de {ultimoLugar}. ¿Está encontrada la causa?', [
    C('Sí. Abrimos todo el miércoles y era una pieza de cuarenta gramos.', 'Una pieza de cuarenta gramos dejó a pie a {pilotoApellido}', fab(1), mor(2, D), pres(-1)),
    H('Tenemos dos sospechas y corremos con la peor de las dos en la cabeza.', '{jefe} no encontró todavía la causa de la rotura', rep(1), mor(-2, D)),
    E('Está en estudio.', '{equipo} mantiene la rotura «en estudio»', pres(1), mor(-1, D)),
    B('No va a volver a pasar.', '«No va a volver a pasar»', flag('said.reliability', 1), mor(3, D), pres(3)),
  ], 'rotura'),
  p('despiste', 'pre', 'd', 'chicana vespertino', 7, ['{pilotoApellido} terminó contra las defensas en la vuelta {vuelta} de {ultimoLugar}. ¿Fue error suyo?', 'Le pregunto por {pilotoApellido} y el golpe de {ultimoLugar}. ¿Hubo charla?'], [
    C('Fue error suyo y me lo dijo {g:piloto|él|ella} antes de sacarse los guantes. No hubo mucho más que hablar.', '{pilotoApellido} se hizo cargo «antes de sacarse los guantes»', mor(3, D), pres(-1)),
    H('Sí, y ya son demasiados. Los mecánicos no duermen desde el domingo.', '{jefe}: los golpes de {pilotoApellido} «son demasiados»', mor(-6, D), fab(3), rep(0.5)),
    B('El que no choca nunca es porque no está buscando el límite. Que siga buscando.', '{jefe} le dio vía libre a {pilotoApellido}', mor(6, D), fab(-3), fans(1)),
    E('El auto venía mal de atrás desde el viernes. Hay que mirar todo.', '{equipo} mira el auto después del golpe de {pilotoApellido}', mor(1, D), fab(-1)),
  ], 'despiste'),
  p('choques-varios', 'pre', 'd', 'balance chicana', 7, 'Van {choques} golpes fuertes de {pilotoApellido} en el año. ¿Cuándo deja de ser mala suerte?', [
    C('Nunca lo llamamos mala suerte. Estamos trabajando con {g:piloto|él|ella} y con su ingeniero en cómo encara los viernes.', '{equipo} cambia la rutina de {pilotoApellido}', conf(3, D), pres(-1)),
    H('Dejó de serlo hace dos golpes.', '{jefe}: lo de {pilotoApellido} «no es mala suerte»', mor(-7, D), board(1), rep(0.5)),
    B('Es rapidísimo. Es mucho más fácil enseñarle a no chocar que enseñarle eso a otro.', '«Es rapidísimo»: {jefe} respalda a {pilotoApellido}', mor(6, D), fans(1), board(-1)),
  ], 'choques>=3'),
  p('tocado', 'pre', 'd', 'cordolo row', 6, '{pilotoApellido} y {tocado} se tocaron en la vuelta {tocadoVuelta} de {ultimoLugar}. ¿Hablaron entre equipos?', [
    C('Hablaron ellos dos, en la fila del aeropuerto. Para nosotros está cerrado.', '{pilotoApellido} hizo las paces en la fila de un aeropuerto', pres(-2), mor(1, D)),
    B('No tengo nada que hablar. {pilotoApellido} estaba adentro de la curva.', '{jefe}: {pilotoApellido} «estaba adentro de la curva»', mor(4, D), pres(1)),
    A('Me gustaría que alguien les explique a algunos que en la pista hay más autos.', '{jefe} pidió que «alguien les explique» a los rivales', mor(3, D), fans(1.5), fia(-2)),
  ], 'tocado'),
  p('sancion', 'pre', 'd', 'previa vespertino', 5, 'A {pilotoApellido} le dieron {sancion} segundos en {ultimoLugar}. ¿Están de acuerdo con el fallo?', [
    C('Los comisarios tienen imágenes que nosotros no. Lo aceptamos.', '{equipo} aceptó la sanción a {pilotoApellido}', fia(4), mor(-1, D)),
    H('No, pero entiendo por qué lo hicieron. Hay una línea que se fue moviendo durante el año.', '{jefe} pide una línea más clara a los comisarios', rep(1), fia(-1), mor(2, D)),
    A('No. La misma maniobra, con otro color de auto, se fue sin nada.', '{jefe}: «Con otro color de auto no pasaba nada»', fia(-7), fans(2), mor(4, D), pres(1)),
  ], 'sancion'),
  p('carnet', 'pre', 'd', 'previa', 6, '{pilotoApellido} acumula {puntosCarnet} puntos en la superlicencia y a los 12 se pierde una carrera. ¿Le pidieron que afloje?', [
    C('Le pedimos que elija. Hay maniobras que valen el riesgo y otras que no.', '{equipo} le pidió a {pilotoApellido} que elija las peleas', conf(1, D), fia(1)),
    B('No. Si afloja no sirve.', '«Si afloja no sirve»', mor(4, D), fia(-2), fans(1), pres(2)),
    H('Sí. Y tenemos a {reserva} con el traje a medida, por las dudas.', '{equipo} ya le probó el traje al reserva', rep(0.5), mor(-4, D)),
  ], 'puntosCarnet'),
  p('debutante', 'pre', 'd', 'escalon vespertino', 7, 'Va a ser la carrera número {debutante} de {pilotoApellido} en la Fórmula 1. ¿Qué le falta aprender?', [
    C('Los nombres de los periodistas. En el auto va más rápido que el plan.', '{pilotoApellido}, «más rápido que el plan»', mor(4, D), pres(-1)),
    H('A administrar la batería peleando con otro al lado. Eso no se entrena, se choca un poco y se aprende.', 'La lección que le falta a {pilotoApellido}', rep(0.5), conf(1, D)),
    B('Poco. En tres meses me van a preguntar cuánto quiere cobrar.', '{jefe} le augura un gran futuro a {pilotoApellido}', mor(4, D), pres(3), fans(1)),
  ], 'debutante>=2'),
  p('hito', 'pre', 'd', 'vespertino', 6, '{pilotoApellido} llega a su carrera número {hito}. ¿Qué tiene hoy que no tenía al empezar?', [
    C('Paciencia. Antes discutía la estrategia en la vuelta cinco, ahora espera a la diez.', '{pilotoApellido}, ahora con paciencia', mor(4, D)),
    B('Lo mismo que tenía: ganas de pasar al de adelante. Por eso sigue acá.', '{jefe}, sobre {pilotoApellido}: «Por eso sigue acá»', mor(5, D), fans(1)),
    H('Tiene más años, que en este deporte es un problema y una ventaja según la semana.', 'Los años de {pilotoApellido}, según {jefe}', mor(-1, D), rep(0.5)),
  ], 'hito'),
  p('en-casa', 'pre', 'd', 'vespertino horquilla', 6, '{pilotoApellido} corre en su país. Entradas, familia, entrevistas. ¿Le ponen un límite?', [
    C('Tiene libre hasta el jueves a la noche. Desde ahí, es un fin de semana más.', '{equipo} le puso horario a la fiesta de {pilotoApellido}', mor(2, D), fat(-2, '$driver')),
    B('Que lo disfrute. La gente empuja y {g:piloto|él|ella} lo siente.', '{jefe}: con su gente, {pilotoApellido} «empuja más»', mor(5, D), fans(2), pres(2), fat(3, '$driver')),
    H('Se lo pusimos y no lo cumplió. Ayer firmó autógrafos hasta que apagaron las luces.', '{pilotoApellido} firmó hasta que apagaron las luces', fans(2), fat(3, '$driver'), mor(1, D)),
  ], 'enCasa'),
  p('sin-ganar', 'pre', 'd', 'vespertino row', 4, '{pilotoApellido} lleva {sinGanar} carreras sin una victoria y ya fue segundo. ¿Le pesa?', [
    C('Le pesa a los que escriben la estadística. {g:piloto|Él|Ella} piensa en la salida de la última curva.', '{jefe}: a {pilotoApellido} no le pesa la estadística', mor(2, D)),
    B('Va a ganar este año.', '«Va a ganar este año»: la promesa de {jefe} para {pilotoApellido}', mor(4, D), fans(1), pres(4)),
    H('Sí. El día que gane una va a ganar tres.', '{jefe}: el día que {pilotoApellido} gane una, «va a ganar tres»', mor(1, D), rep(0.5)),
  ], 'sinGanar>=15'),
  p('sin-sumar', 'pre', 'd', 'previa chicana', 6, '{pilotoApellido} no suma hace cuatro carreras y {companeroApellido} sí. ¿Tiene plazo?', [
    C('No hay plazo. Hay trabajo y hay contrato.', '{jefe} descartó un plazo para {pilotoApellido}', mor(4, D), flag('said.driverSafe', 1)),
    H('Tiene que reaccionar y {g:piloto|él|ella} lo sabe mejor que yo.', '{jefe}: {pilotoApellido} «tiene que reaccionar»', mor(-4, D), rep(0.5), board(1)),
    E('Eso lo hablamos a fin de año con los dos.', '{equipo} posterga la charla sobre {pilotoApellido}', mor(-2, D), pres(1)),
  ], 'sinSumar compPuntos'),
  p('bajon', 'pre', 'd', 'horquilla vespertino', 6, 'A {pilotoApellido} se lo ve apagado. ¿Está bien?', [
    C('Tuvo semanas difíciles, como cualquiera que viaja doscientos días al año. Lo estamos acompañando.', '{equipo} acompaña a {pilotoApellido}', mor(5, D), rep(0.5)),
    H('No del todo, y me parece bien que se note. Le saqué dos compromisos de la agenda.', '{jefe} le vació la agenda a {pilotoApellido}', mor(6, D), fat(-4, '$driver'), spon(-2)),
    E('Eso se lo tienen que preguntar a {g:piloto|él|ella}.', '{jefe} evitó hablar del ánimo de {pilotoApellido}', mor(-3, D)),
  ], 'bajon'),
  p('lesion', 'pre', 'd', 'previa horquilla', 8, '¿{pilotoApellido} llega a {lugar}? ¿Quién decide si está para correr?', [
    C('Deciden los médicos de la FIA el jueves. Nosotros llevamos a {reserva} y esperamos.', '{equipo} espera a los médicos por {pilotoApellido}', fia(2), mor(1, D)),
    B('Quiere correr y yo le creo.', '{jefe}, sobre {pilotoApellido}: «Quiere correr y le creo»', mor(5, D), pres(2), fat(4, '$driver')),
    H('Yo no lo subiría todavía. Se lo dije y no me saludó en el desayuno.', '{jefe} no subiría todavía a {pilotoApellido}', mor(-3, D), rep(1)),
  ], 'lesion'),
  p('veterano', 'pre season', 'd', 'vespertino corde', 4, '{pilotoApellido} tiene {edad} años. ¿Cómo se da cuenta un equipo de que un piloto empieza a bajar?', [
    C('En el simulador no se nota nunca. Se nota en la lluvia y en la quinta vuelta de una pelea, y ahí sigue estando.', '{jefe}: {pilotoApellido} «sigue estando»', mor(4, D)),
    H('Se nota tarde. Es la pregunta que más miedo me da de este trabajo.', '«Es la pregunta que más miedo me da»', rep(1), mor(-2, D)),
    B('Avisame cuando pase, porque en los tiempos no aparece.', '{jefe} defendió la vigencia de {pilotoApellido}', mor(5, D), fans(1)),
  ], 'edad>=37'),
  p('joven-presion', 'pre', 'd', 'escalon horquilla', 4, '{pilotoApellido} tiene {edad} años y ya lo comparan con campeones. ¿Eso ayuda?', [
    C('No ayuda ni molesta. Tiene un grupo de amigos que lo carga todo el día, y eso sí ayuda.', 'Los amigos que bajan a tierra a {pilotoApellido}', mor(3, D), pres(-1)),
    B('Que lo comparen. Yo vi los datos.', '«Que lo comparen, yo vi los datos»', mor(4, D), fans(1.5), pres(3)),
    H('No. Le agrega un kilo a cada error.', '{jefe}: las comparaciones «le agregan un kilo a cada error»', rep(0.5), mor(1, D)),
  ], 'edad<=20 pPuntos'),
  p('menos-que-mate', 'pre', 'd', 'tercera previa', 5, '{companeroApellido} le saca {menosPuntos|punto|puntos} a {pilotoApellido}. ¿Tienen el mismo auto?', [
    C('El mismo. Hay {menosPuntos} puntos y por lo menos la mitad son abandonos y paradas nuestras.', '{jefe} reparte culpas por los puntos de {pilotoApellido}', mor(4, D), rep(0.5)),
    H('Sí, tienen el mismo auto.', '{jefe} sobre {pilotoApellido} y {companeroApellido}: «Tienen el mismo auto»', mor(-6, D), mor(3, D2)),
    E('Hubo piezas que llegaron primero de un lado. Las fechas están en los documentos del viernes.', '{equipo} admite piezas a destiempo entre sus autos', mor(3, D), uni(-2), pres(1)),
  ], 'menosPuntos'),
  p('parejos', 'pre', '', 'vespertino', 3, '{piloto1Apellido} suma {piloto1Puntos} y {piloto2Apellido} {piloto2Puntos}. ¿Le conviene al equipo tenerlos así de cerca?', [
    C('Me conviene. Uno le mira los datos al otro y el lunes aparecen los dos con preguntas.', '{jefe} disfruta la pelea interna', mates(1), fab(1)),
    H('Conviene hasta que se cruzan en la misma curva.', '{jefe} y el riesgo de tener dos pilotos parejos', rep(0.5)),
    B('Es la mejor dupla de la grilla.', '«Es la mejor dupla de la grilla»', mor(4), fans(1.5), pres(2)),
  ], 'puntos>=12 hechas>=4'),
  // ───────────── Mercado durante el año ─────────────
  p('contrato-vence', 'pre silly', 'd', 'chicana row', 8, 'A {pilotoApellido} se le termina el contrato a fin de {contratoVence}. ¿Hay oferta sobre la mesa?', [
    C('Estamos hablando. Cuando haya algo firmado, lo contamos nosotros y no el representante.', '{equipo} negocia con {pilotoApellido}', mor(3, D), leak(-2)),
    B('Se queda. Falta la lapicera.', '«Se queda, falta la lapicera»', mor(6, D), flag('said.driverSafe', 1), fans(1), pres(2)),
    H('Estamos mirando todas las opciones, y {g:piloto|él|ella} también. Los dos somos grandes.', '{jefe}: con {pilotoApellido} «miramos todas las opciones»', mor(-5, D), rep(0.5), flag('said.driverSafe', -1)),
    E('No es un tema para hoy.', '{jefe} no quiso hablar del contrato de {pilotoApellido}', mor(-2, D), pres(1)),
  ], 'contratoVence hechas>=3'),
  p('se-va', 'pre silly crisis', 'd', 'chicana cordolo', 8, '{pilotoApellido} ya firmó con {seVa} para el año que viene. ¿Va a seguir entrando a las reuniones técnicas?', [
    C('Entra a las de este auto. A las del próximo, no. Es lo que se hace en todos los equipos.', '{equipo} le cerró a {pilotoApellido} la puerta del auto nuevo', leak(-4), mor(-1, D)),
    B('Le quedan {faltan|carrera|carreras} con nosotros y las va a correr a fondo.', '{jefe} pide a {pilotoApellido} a fondo hasta el final', mor(4, D), uni(1)),
    H('Duele. No me lo dijo {g:piloto|él|ella}, me lo dijo mi teléfono.', '{jefe} se enteró de la salida de {pilotoApellido} por el teléfono', rep(0.5), mor(-4, D), fans(1)),
  ], 'seVa faltan'),
  p('pretendiente', 'pre silly', 'd', 'chicana cordolo', 6, ['Se dice que {pretendiente} habló con {pilotoApellido}. ¿Le preguntaron?', 'El nombre de {pilotoApellido} aparece pegado al de {pretendiente}. ¿Qué hay de cierto?'], [
    C('No hay nada para contar. En esta época del año todos hablan con todos en la cola del café.', '{jefe}: «Todos hablan con todos en la cola del café»', pres(-1), mor(1, D)),
    H('Sí, le pregunté. Me dijo que lo llamaron. Prefiero eso a leerlo.', '{pilotoApellido} le contó a {jefe} que lo llamaron', conf(3, D), rep(0.5), leak(1)),
    B('Que llamen. Tiene contrato y tiene un auto mejor que el de ellos.', '{jefe} respondió al interés por {pilotoApellido}: «Que llamen»', fans(1), mor(3, D), flag('said.driverSafe', 1), pres(2)),
    A('{pretendiente} debería ocuparse de los pilotos que ya tiene.', '{jefe} mandó a los pretendientes de {pilotoApellido} a «ocuparse de los suyos»', fans(1.5), mor(2, D), pres(1)),
  ], 'pretendiente'),
  p('dijo-seguro', 'pre silly crisis', 'd', 'chicana row', 9, 'Hace unas semanas dijiste de {pilotoApellido}: «{dijo_driverSafe}». ¿Lo sostenés hoy?', [
    C('Lo sostengo. No suelo decir esas cosas para llenar un silencio.', '{jefe} ratificó a {pilotoApellido}', flag('said.driverSafe', 0.5), mor(4, D), pres(-1)),
    E('Las cosas se hablan puertas adentro.', '{jefe} ya no repite lo que dijo de {pilotoApellido}', mor(-6, D), pres(2)),
    H('Lo dije porque lo creía. Hoy no puedo prometer nada de eso, de nadie.', '{jefe} dejó de garantizar la butaca de {pilotoApellido}', flag('said.driverSafe', -0.5), mor(-7, D), rep(0.5)),
  ], 'dijoV_driverSafe>0'),
  p('fichado', 'pre season silly', '', 'vespertino chicana', 6, 'Anunciaron a {fichado}. ¿Qué vieron que no hayan visto los demás?', [
    C('Cómo pregunta. Vinimos a la primera reunión a tomar examen y terminamos rindiéndolo.', 'El nuevo piloto de {equipo} pregunta más de lo que contesta', pres(-1), fab(1)),
    B('Lo vieron todos. Nosotros llegamos primero.', '{jefe}, sobre su fichaje: «Llegamos primero»', fans(2), board(1), pres(2)),
    H('No era la primera opción de la lista. A veces la segunda es la que mejor sale.', '{jefe} admite que su fichaje no era la primera opción', rep(-0.5), mor(-3), fans(0.5)),
  ]),
  p('fichado-de', 'pre silly', '', 'cordolo row', 5, 'Le sacaron a {fichado} a {fichadoDe}. ¿Cómo queda la relación con ese box?', [
    C('Bien. Se hizo con los tiempos que marca el contrato y los llamé antes de anunciarlo.', '{jefe} avisó antes de llevarse a su nuevo piloto', rep(1), pres(-1)),
    B('Como queda siempre. Hoy por ellos, mañana por mí.', '«Hoy por ellos, mañana por mí»', fans(1)),
    H('Fría. Nos cruzamos en el estacionamiento y miró el celular.', '{jefe} cuenta el saludo que no fue', fans(1), rep(-0.5)),
  ]),
  p('bajado', 'pre crisis', '', 'chicana vespertino', 9, 'Bajaron a {bajado} a mitad de temporada. ¿Lo volvería a hacer?', [
    C('Sí. Se lo dije en persona y le expliqué por qué. Le deseo lo mejor, de verdad.', '{jefe} explica por qué bajó a su piloto', rep(0.5), board(1)),
    H('Es lo más feo de este trabajo. Lo hice y dormí mal.', '{jefe}, tras bajar a su piloto: «Dormí mal»', rep(1.5), mor(1), uni(1)),
    B('Lo volvería a hacer antes. Esperé demasiado.', '«Esperé demasiado»', board(3), mor(-4), pres(2)),
  ]),
  p('bombazo', 'pre silly', '', 'chicana horquilla', 5, '{bombazo} se va a {bombazoA}. ¿Lo llamaron ustedes también?', [
    C('Es un gran piloto y es un gran movimiento. Nosotros estamos con los nuestros.', '{jefe}: «Estamos con los nuestros»', mor(2), rep(0.5)),
    H('Lo llamamos. Hablamos diez minutos y me dijo la verdad.', '{equipo} también había llamado, y {jefe} lo contó', rep(0.5), mor(-4), leak(1)),
    E('No comento contratos ajenos.', '{jefe} no comenta contratos ajenos'),
  ]),
  p('retirado', 'pre silly', '', 'vespertino', 5, 'Se retira {retirado}. ¿Qué recuerdo le queda de tenerlo enfrente?', [
    C('Que no dejaba una puerta abierta ni en la vuelta de formación.', '{jefe} despidió a un rival de los duros', rep(1)),
    H('Que intenté contratarlo dos veces y las dos me dijo que no con una sonrisa.', '{jefe} contó las dos veces que le dijeron que no', fans(1), rep(0.5)),
    B('Que lo pasamos una vez y todavía tengo la foto.', 'La foto que {jefe} todavía guarda', fans(1)),
  ]),
  p('juvenil', 'pre silly', '', 'escalon', 5, '{juvenil} va {juvenilPos}.º en la {serie}. ¿Cuándo le toca un auto de los suyos?', [
    C('En una primera práctica, primero. No se quema una etapa porque la tabla quede linda.', '{equipo} no apura a su juvenil', rep(0.5), pres(-1)),
    B('Antes de lo que piensan. Ya hizo más kilómetros con nosotros que algunos titulares.', '{jefe} adelanta los planes para su juvenil', fans(1.5), mor(-3), pres(1)),
    H('Depende de una butaca que hoy está ocupada por alguien que lo está haciendo bien.', '{jefe}: el juvenil espera «una butaca ocupada»', mor(2), rep(0.5)),
  ], 'juvenilPos<=4'),
  // ───────────── Política, FIA, dinero ─────────────
  p('investigan', 'pre crisis', '', 'carga chicana', 9, 'La FIA tiene abierto un expediente contra ustedes por {investigan}. ¿Corren tranquilos este fin de semana?', [
    C('Entregamos todo lo que pidieron el mismo día. Ahora hay que dejar que trabajen.', '{equipo} entregó sus documentos y espera', fia(4), pres(-1), flag('said.legal', 0.5)),
    B('Corremos tranquilos. El auto es legal.', '«El auto es legal»', flag('said.legal', 1), fans(1), pres(2)),
    A('Pregunten quién levantó el teléfono y van a tener una nota mucho mejor.', '{jefe} apunta al que «levantó el teléfono»', fia(-4), pol(-2), fans(1.5), pres(2)),
    E('Hay un procedimiento en curso. No puedo decir nada más.', '{jefe}: «No puedo decir nada más»', pres(2)),
  ]),
  p('denuncio', 'pre', 't', 'chicana corde', 7, '{denunciante} pidió que revisen su auto. ¿Le sorprendió?', [
    C('Tienen derecho. Yo haría lo mismo si viera algo que no entiendo.', '{jefe} acepta que lo revisen: «Tienen derecho»', rep(1), fia(2)),
    A('No. Cuando no pueden en la pista, prueban en una oficina.', '{jefe}: «Cuando no pueden en la pista, prueban en una oficina»', relT(-6), fans(2.5), pres(1)),
    H('Un poco, porque el martes estuvimos comiendo juntos y no me dijo nada.', 'La cena que {jefe} no se olvida', fans(1), relT(-2)),
  ], 'denunciante'),
  p('protestamos', 'pre', '', 'carga row', 7, 'Pidieron que la FIA revise a {protestado} por {protestamos}. ¿Tienen pruebas o tienen bronca?', [
    C('Tenemos fotos, tenemos números y una pregunta. La responde la FIA, no nosotros.', '{equipo} llevó «fotos y números» a la FIA', fia(1), pol(1)),
    B('Pruebas. Si no, no ponía la firma.', '{jefe}: «Si no tuviera pruebas, no firmaba»', pres(3), fans(1), flag('said.protest', 1)),
    H('Las dos cosas, si soy honesto.', '{jefe}: pruebas y bronca, «las dos cosas»', fans(1.5), rep(-0.5)),
  ]),
  p('votacion', 'pre', '', 'balance previa', 5, 'El {votaEl} se vota una propuesta: «{propuesta}». ¿Qué va a hacer {equipo}?', [
    C('La estamos leyendo. Son treinta páginas y las primeras diez son definiciones.', '{equipo} todavía lee la propuesta', pol(1), pres(-1)),
    H('Lo que nos convenga. Los demás van a hacer lo mismo y van a decir que es por el deporte.', '{jefe}: vamos a votar «lo que nos convenga»', rep(0.5), pol(-1), fans(1.5)),
    E('Lo vamos a decir en la sala donde se vota.', '{equipo} no adelanta su voto', pol(1)),
  ]),
  p('aprobada', 'pre season', '', 'balance previa', 4, 'Se aprobó «{aprobada}» para {aprobadaAnio}. ¿Quién gana y quién pierde?', [
    C('Pregúntenlo en dos años. Las reglas siempre terminan beneficiando al que nadie esperaba.', '{jefe}: el ganador «es el que nadie esperaba»', pres(-1), pol(1)),
    H('Pierden los que tienen menos gente para adaptarse. Nosotros estamos en el medio.', '{jefe} teme por los equipos chicos', rep(1)),
    B('Ganamos nosotros. Ya hay cuatro personas trabajando en eso.', '{equipo} ya trabaja en las reglas de mañana', fab(1), pres(1), fans(0.5)),
  ]),
  p('tope-justo', 'pre', '', 'balance', 5, 'Llevan gastado el {topePct} % del tope y quedan {faltan|carrera|carreras}. ¿Van a llegar?', [
    C('Vamos a llegar. {comercial} no maneja esa cuenta, y eso ayuda.', '{equipo} asegura que cierra el año dentro del tope', flag('said.costCap', 1), board(1)),
    H('Si nadie rompe un piso más, sí.', '{jefe}: llegamos «si nadie rompe un piso más»', rep(0.5), mor(-1), flag('said.costCap', 0.5)),
    E('Es una planilla larga y no la tengo encima.', '{jefe} esquivó la pregunta por el tope', pres(2)),
  ], 'topePct>=70 faltan>=3'),
  p('tope-propio', 'pre season', '', 'balance chicana', 8, 'Se pasaron del tope en {topeAnio}. ¿Por qué alguien tendría que creerles este año?', [
    C('Porque cambiamos el sistema de control y a la persona que lo firma. Lo que pasó se pagó.', '{equipo} cambió su control de gastos', fia(3), rep(0.5), flag('said.costCap', 1)),
    H('No les pido que me crean. Les pido que esperen los números, como hice yo.', '{jefe}, sobre el tope: «Esperen los números»', rep(1)),
    A('Fue un error de papeles. Hay equipos que hacen cosas peores y tienen mejores contadores.', '{jefe}: hay equipos «con mejores contadores»', fia(-6), pol(-3), fans(1)),
  ]),
  p('tope-ajeno', 'pre season', '', 'balance corde', 6, 'A {topeAjeno} lo sancionaron por pasarse del tope. ¿Le parece una pena suficiente?', [
    C('Es la que está escrita. Si no nos gusta, hay que cambiarla antes y no después.', '{jefe} respalda la sanción «que está escrita»', fia(3), pol(1)),
    H('No. Lo que se compra con esa plata dura años y la multa dura un día.', '{jefe}: «La multa dura un día»', rep(1), fans(1), pol(-1)),
    A('Me gustaría recuperar los puntos que perdimos contra ese auto.', '{jefe} reclama los puntos perdidos', fans(2), fia(-2), pol(-2)),
  ]),
  p('caja', 'pre crisis', '', 'balance chicana', 8, 'Se habla de una caja de {cajaBaja} para lo que queda del año. ¿Hay plata para terminar la temporada?', [
    C('Los autos van a estar en la grilla en todas las fechas. Los sueldos se pagan el mismo día de siempre.', '{equipo} asegura que termina la temporada', fab(3), spon(1), pres(-1)),
    H('Es un momento justo. Frenamos dos proyectos para no llegar a algo peor.', '{jefe} confirma el ajuste en {equipo}', rep(1), fab(-3), spon(-3)),
    E('Los balances se publican en su momento.', '{jefe} no aclaró las cuentas del equipo', pres(3), fab(-3), spon(-2)),
    B('Sobra. Y el que vende otra cosa quiere comprar barato.', '{jefe}: el rumor lo corre «el que quiere comprar barato»', fans(1), pres(3), board(-1)),
  ]),
  p('comprador', 'pre crisis', '', 'balance row', 8, 'Se dice que {comprador} quiere comprar el equipo. ¿Usted trabajaría para ese dueño?', [
    C('Trabajo para {equipo}. Los dueños tienen su oficina y yo la mía.', '{jefe}: «Los dueños tienen su oficina y yo la mía»', board(2), fab(2), pres(-1)),
    H('No lo conozco. Me enteré igual que ustedes, y eso no me encantó.', '{jefe} se enteró de la venta por la prensa', board(-4), rep(0.5), fans(1)),
    E('No hay nada que decir de eso.', '{jefe}, sobre la venta: «No hay nada que decir»', pres(2), fab(-2)),
  ]),
  p('principal-vence', 'pre silly', '', 'balance', 4, 'El patrocinador principal termina contrato este año. ¿El auto cambia de color?', [
    C('Están contentos y hablamos seguido. Hay tiempo.', '{equipo} confía en retener a su patrocinador principal', spon(3), pres(-1)),
    H('Tienen dudas, y con razón: vieron pocas banderas a cuadros este año.', '{jefe} admite dudas del patrocinador principal', rep(0.5), spon(-2), board(-1)),
    B('Si se van, hay dos esperando en la puerta.', '{jefe}: «Hay dos esperando en la puerta»', spon(-5), fans(0.5), board(1)),
  ], 'principalVence hechas>=5'),
  p('motor-vence', 'pre silly', '', 'carga balance', 5, 'El acuerdo con {motorista} llega hasta {motorHasta}. ¿Están mirando otro motor?', [
    C('Es una decisión de tres o cuatro años y la tomamos con los ingenieros, no con el calendario.', '{equipo} no apura la decisión del motor', pres(-1)),
    H('Sí, hablamos con otros. Sería una irresponsabilidad no hacerlo.', '{jefe} confirma charlas con otros motoristas', flag('said.pu', -1), rep(0.5), leak(1)),
    B('Seguimos con {motorista}. No tengo ninguna duda.', '{equipo} seguirá con {motorista}, según {jefe}', flag('said.pu', 1), board(1)),
  ]),
  p('dijo-motor', 'pre silly', '', 'carga', 6, 'Sobre el motor dijiste «{dijo_pu}». ¿En {motorista} no se molestaron?', [
    C('Llamaron, hablamos y seguimos trabajando. Es una relación de adultos.', '{jefe} y {motorista}: una charla «de adultos»', pres(-1)),
    B('Ojalá se hayan molestado un poco. A veces ayuda.', '{jefe} quiere a su motorista un poco molesto', fans(1), pres(1)),
    E('No sé de qué frase me hablan.', '{jefe} no recuerda su frase sobre el motor', rep(-0.5), pres(1)),
  ], 'dijoV_pu<0'),
  p('motor-propio', 'pre season', '', 'kurven carga', 6, 'Van a hacer un motor propio para {motorPropio}. ¿No es demasiado para una fábrica como la suya?', [
    C('Es mucho. Por eso empezamos tan temprano y con gente que ya lo hizo en otro lado.', '{equipo} y el motor propio: «Es mucho, por eso empezamos temprano»', board(1), pres(-1)),
    B('Los que ganan muchos años seguidos hacen su motor.', '{jefe} justifica el motor propio con la historia', board(2), fans(1.5), pres(3)),
    H('Puede ser. El primer año probablemente suframos.', '{jefe} avisa que el primer año del motor propio va a doler', rep(1), board(-2)),
  ]),
  p('fugado', 'pre', '', 'chicana carga', 7, 'Perdieron a {fugado}, que era {fugadoRol}, y va a trabajar en {fugadoA}. ¿Qué se lleva?', [
    C('Se lleva la experiencia. Los planos quedan acá y los accesos se dan de baja el mismo día.', '{equipo} le quitó los accesos el mismo día', leak(-3), fab(1)),
    H('Mucho. Y no lo supimos retener, así que no me voy a enojar con quien se fue.', '{jefe}: «No lo supimos retener»', rep(1), fab(2), board(-1)),
    B('Se lleva las ideas del año pasado. Las de este se quedan.', '{jefe} le restó peso a la salida', fab(2), pres(1)),
  ], 'fugadoA'),
  p('llegado', 'pre season', '', 'carga vespertino', 5, 'Llegó {llegado} como {llegadoRol}. ¿Cuándo se ve eso en la pista?', [
    C('En el auto de este año, poco. En la manera de discutir los lunes, ya se ve.', 'El cambio que {equipo} nota los lunes', fab(3)),
    H('Un año. Seis meses, si nadie se pelea por el escritorio.', '{jefe} pide un año para ver el efecto de sus fichajes', rep(0.5), board(-1)),
    B('En {anioProx}, y mucho.', '{jefe} ilusiona con {anioProx}', fans(1), board(1), pres(1)),
  ]),
  p('jefe-vence', 'pre silly crisis', '', 'chicana vespertino', 6, 'Su propio contrato termina este año. ¿Va a estar acá en {anioProx}?', [
    C('Me gustaría. Es una charla que tengo pendiente con el directorio, no con ustedes.', '{jefe} quiere seguir en {equipo}', board(1), pres(-1)),
    B('Sí. Tengo un auto a medio hacer y no pienso dejárselo a otro.', '«No pienso dejarle el auto a otro»', fab(3), fans(1), board(-1)),
    E('Hoy se corre en {lugar}. Preguntame en diciembre.', '{jefe} no confirmó su continuidad', pres(2), fab(-2)),
  ], 'jefeVence hechas>=5'),
  p('ultimatum', 'pre crisis', '', 'chicana vespertino', 9, 'Nos llegó que el directorio pide {ultimatumPuntos|punto|puntos} antes del {ultimatumGp}. ¿Lo niega?', [
    H('No lo niego. Es un número y es alcanzable.', '{jefe} confirmó el ultimátum: «Es un número y es alcanzable»', rep(2), pres(2), board(-1)),
    C('Tenemos objetivos, como todos. No voy a contar reuniones privadas.', '{jefe} no quiso contar la reunión', board(3), pres(-1)),
    B('Sumamos más que eso y nadie se va a acordar.', '{jefe} promete superar lo que le pide el directorio', pres(4), fans(1), mor(2)),
  ]),
  p('dominador', 'pre', '', 'vespertino horquilla', 5, '{dominador} ganó {victoriasDom} de {hechas} carreras. ¿Esto le hace mal al campeonato?', [
    C('Nos toca a los demás hacer que cueste más. Lo de ellos es un trabajo excelente.', '{jefe}: «Nos toca a los demás»', rep(0.5), pres(-1)),
    H('A la televisión, sí. A mí me hace mal los lunes.', 'El dominio ajeno «me hace mal los lunes»', fans(1)),
    B('No va a durar todo el año.', '{jefe}: el dominio «no va a durar»', fans(1), pres(2)),
    A('Alguien tendría que mirar ese auto con una regla en la mano.', '{jefe} pide que miren el auto dominante «con una regla»', fia(-1), pol(-1), fans(1.5)),
  ]),
  p('lider-pelea', 'pre', '', 'previa corde', 3, '{lider} le lleva {ventajaLider|punto|puntos} a {segundo}. Si tuviera que poner un voto, ¿para quién va?', [
    C('Para el que cometa un error menos. A esta altura del año se decide así.', '{jefe}: el título, «para el que cometa un error menos»'),
    E('Mi voto es para el que lleva mi auto, aunque no le alcance la calculadora.', '{jefe} votó por los suyos, «aunque no alcance»', mor(3), fans(1)),
    H('Para {lider}. No le vi una mala carrera todavía.', '{jefe} ya eligió a su candidato al título', rep(0.5), mor(-1)),
  ], 'ventajaLider<=30 hechas>=8'),
  p('largo-calendario', 'pre', '', 'horquilla vespertino', 3, 'Van {hechas} carreras y faltan {faltan}. ¿Cómo está la gente que arma y desarma?', [
    C('Cansada y de buen humor. Rotamos a un tercio del equipo desde esta fecha.', '{equipo} rota a un tercio de su gente', fab(4), pres(-2)),
    H('Fundida. Hay chicos que no vieron a sus hijos en un mes.', '{jefe}: hay gente «que no vio a sus hijos en un mes»', fab(3), rep(1), fia(-1)),
    B('Como el primer día.', '{equipo}, «como el primer día»', fab(-3), pres(1)),
  ], 'hechas>=12 faltan>=4'),
  p('afuera', 'pre', '', 'goma horquilla', 3, 'Un hincha preguntó en las redes si el auto se ve mejor de lo que anda. ¿Qué le contesta?', [
    C('Que tiene razón y que el que lo pintó no diseñó el piso.', '{jefe} le dio la razón a un hincha', fans(2.5), fab(-1)),
    B('Que se quede hasta fin de año.', '{jefe} le pidió paciencia a la hinchada', fans(1), pres(1)),
    E('Que lo vamos a tener en cuenta.', '{jefe} no se enganchó con la chicana'),
  ], 'pos>=6 hechas>=2'),
  p('mujeres', 'pre season', '', 'escalon vespertino', 3, '¿Cuántas ingenieras tiene hoy en el equipo de pista? ¿Le alcanza?', [
    H('Menos de las que debería. No alcanza, y no se arregla con una foto en marzo.', '{jefe}: «No se arregla con una foto en marzo»', rep(1.5), fab(2)),
    C('Más que hace tres años. Empezamos por las becas, que es donde se corta el camino.', '{equipo} apuesta a las becas', rep(1), fans(0.5)),
    E('No tengo el número acá.', '{jefe} no tenía el número', rep(-1), pres(1)),
  ]),
  p('doce-equipos', 'pre season', '', 'balance previa', 2, '¿Hay lugar para un duodécimo equipo o ya no entra nadie en la calle de boxes?', [
    C('Lugar hay. Hay que ver qué trae además de un auto.', '{jefe} no le cierra la puerta a un equipo más', fia(2), pol(1)),
    H('Cada equipo que entra es una porción menos de la misma torta. No lo voy a disfrazar.', '{jefe}: «Es una porción menos de la misma torta»', rep(0.5), board(1), fans(-0.5)),
    B('Que venga. El que le tiene miedo a dos autos más tiene un problema con los suyos.', '{jefe} quiere más autos en la grilla', fans(2), board(-1), fia(2)),
  ]),
  p('neutral-banderas', 'pre', '', 'tercera corde', 2, 'Hay jefes que piden anularle la vuelta al que provoca una bandera en clasificación. ¿Usted firma eso?', [
    C('Firmaría algo con una excepción para las roturas. No se castiga a un motor.', '{jefe} firmaría «con una excepción»', fia(1), pol(1)),
    B('Firmo hoy. Me arruinaron tres vueltas buenas en el año.', '{jefe}: «Firmo hoy»', fans(0.5), fia(1)),
    H('Depende de quién la haya provocado, y por eso no sirve preguntarnos a nosotros.', '{jefe}: «No sirve preguntarnos a nosotros»', rep(1)),
  ], 'hechas>=3'),
  p('repostaje', 'pre', '', 'horquilla goma', 1.5, 'Cada tanto alguien propone que vuelva la carga de nafta. ¿La extraña?', [
    C('Extraño el ruido. Las mangueras, no.', '{jefe}: «Extraño el ruido, las mangueras no»', fans(0.5)),
    H('Me gustaban las estrategias que permitía. No me gustaba ver una manguera de nafta al lado de un auto caliente.', '{jefe} y lo que se perdió con la carga de nafta', rep(0.5)),
    B('Que vuelva. Un poco de lío no le hace mal a nadie.', '{jefe} quiere más lío en los boxes', fans(1), fia(-1), fab(-1)),
  ]),
  // ───────────── Lo que dijiste y lo que pasó después ─────────────
  p('dijo-fiabilidad', 'pre crisis', 'd', 'carga chicana', 10, 'Dijiste de las roturas: «{dijo_reliability}». En {ultimoLugar}, a {pilotoApellido} lo dejó a pie {rotura}. ¿Qué pasó en el medio?', [
    C('Es otra pieza. Entiendo que desde afuera es la misma historia.', '{equipo} aclara que ahora rompió «otra pieza»', pres(-1), fab(1)),
    H('Que hablé de más. Los autos no escuchan.', '{jefe}: «Hablé de más, los autos no escuchan»', rep(1), fans(1.5), mor(1, D)),
    B('Lo repito: está resuelto. Lo de {ultimoLugar} fue un caso raro.', '{jefe} insiste en que las roturas están resueltas', pres(3), rep(-0.5)),
  ], 'rotura'),
  p('dijo-ganar', 'pre crisis', '', 'vespertino horquilla', 7, 'Hace un tiempo dijiste, sobre volver a ganar: «{dijo_win}». Pasaron las semanas. ¿Para cuándo?', [
    C('Para cuando el auto lo permita. Estamos más cerca que ese día.', '{equipo} se siente «más cerca que ese día»', pres(-1)),
    H('Lo dije para la fábrica más que para ustedes. Necesitaban oírlo.', '{jefe}: esa frase «era para la fábrica»', fab(4), rep(0.5)),
    B('Lo sostengo, y le agrego fecha: antes de fin de año.', '{jefe} le puso fecha a la próxima victoria', flag('said.win', 1), pres(5), fans(1)),
  ], '!ganamos'),
  p('dijo-rival', 'pre', 't', 'chicana cordolo', 7, 'Prometiste pasar a un rival y dijiste: «{dijo_rival}». Hoy {rival} está {rivalArriba|punto|puntos} arriba. ¿Te arrepentís?', [
    C('No. El que promete algo así se lo tiene que aguantar, y acá estoy.', '{jefe} se aguanta la promesa sobre {rival}', rep(1), pres(1)),
    H('Un poco. Me ganó el entusiasmo.', '{jefe}, sobre su promesa: «Me ganó el entusiasmo»', rep(0.5), fans(0.5), relT(2)),
    B('Quedan {faltan|carrera|carreras}. Hablamos en la última.', '{jefe} estira el plazo para pasar a {rival}', pres(3), fans(1)),
  ], 'rivalArriba faltan'),
  p('dijo-legal', 'pre crisis', '', 'carga corde', 11, 'Dijiste «{dijo_legal}» y ahora la FIA revisa {investigan}. ¿Hay algo que quieras corregir?', [
    C('Nada. Que lo revisen es la manera de que se termine la discusión.', '{jefe} no corrige una palabra', fia(2), pres(-1), flag('said.legal', 0.5)),
    E('Prefiero esperar el informe.', '{jefe} prefiere esperar el informe de la FIA', pres(3), rep(-0.5)),
    H('Lo dije con la información que tenía. Si había otra, me voy a enterar junto con ustedes.', '{jefe}: lo dije «con la información que tenía»', rep(0.5), fab(-2), pres(1)),
  ], 'dijoV_legal>0'),
  p('dijo-tope', 'pre', '', 'balance', 7, 'Aseguraste, sobre el tope de gastos: «{dijo_costCap}». Ya van {topePct} de cada 100 dólares permitidos y quedan {faltan|carrera|carreras}. ¿Dormís bien?', [
    C('Duermo bien. La que no duerme es la gente de finanzas, y por eso duermo yo.', '{jefe}: «No duerme la gente de finanzas, por eso duermo yo»', fans(1), pres(-1)),
    H('Vamos a llegar con lo justo. Tuvimos que elegir entre dos piezas.', '{equipo} resignó una pieza para no pasarse del tope', rep(0.5), fab(-1), flag('said.costCap', 0.5)),
    B('Vamos a cerrar por debajo.', '{jefe} promete cerrar por debajo del tope', flag('said.costCap', 1), board(1), pres(2)),
  ], 'topePct>=75 faltan>=2 dijoV_costCap>0'),
];
