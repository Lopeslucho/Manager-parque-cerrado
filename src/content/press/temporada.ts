/** Presentación del auto y primera conferencia del año. */
import { board, conf, D, dev, fab, fans, fia, flag, mor, pres, rep, spon, uni } from '../fx';
import { A, B, C, E, H, p, type Pregunta } from './_kit';

export const TEMPORADA: Pregunta[] = [
  p('t-meta', 'season launch', '', 'vespertino previa', 9, ['El año pasado terminaron {posAnterior}.º. ¿Con qué puesto se van a dormir en paz este diciembre?', 'Fueron {posAnterior}.º en {anioAnterior}. Déjeme un número para este año.'], [
    C('Con uno mejor que ese. No les voy a dar el número porque lo van a imprimir.', '{jefe} no quiso dar el número: «Lo van a imprimir»', pres(-1)),
    B('{meta}.º o mejor. Imprimilo.', '{jefe} se animó al número: {objetivo}.º «o mejor»', flag('said.promiseResult', 1), board(3), fans(1.5), pres(3)),
    H('Depende de dos equipos que hicieron un gran invierno. Si uno falla, estamos ahí.', '{jefe}: el año de {equipo} «depende de dos equipos»', rep(0.5), mor(-1)),
  ]),
  p('t-titulo', 'season launch', '', 'vespertino cordolo', 6, 'La meta de su directorio es {meta}.º. Dicho en criollo: ¿pelean el campeonato?', [
    C('Peleamos cada domingo. En septiembre sacamos la calculadora.', '{jefe}: «En septiembre sacamos la calculadora»', pres(-1)),
    B('Sí. No armé este equipo para salir cuarto.', '{jefe} no se esconde: {equipo} va por el título', flag('said.title', 1), fans(3), pres(6), board(2), mor(3)),
    H('No creo. Hay un auto que está medio segundo adelante de todos y no es el mío.', '{jefe}: «Hay un auto medio segundo adelante, y no es el mío»', rep(1), flag('said.title', -1), mor(-2), board(-2)),
  ], 'meta<=3'),
  p('t-pretemporada', 'season', '', 'carga tercera', 6, 'En los ensayos nadie muestra todo. ¿Qué escondieron ustedes?', [
    C('Nafta, como todos. Lo que miramos fue si el auto cumplía lo que dijo el túnel.', '{equipo} admite que corrió con nafta de más en los ensayos', pres(-1)),
    H('Nada. Lo que vieron es lo que hay, y nos preocupa un poco la parte de atrás.', '{jefe} preocupado por «la parte de atrás» del {chasis}', rep(1), fab(-1)),
    B('Bastante. El sábado se van a enterar.', '{jefe}: escondieron «bastante»', fans(1), pres(4)),
    E('Si te lo digo, ¿de qué sirvió esconderlo?', '«¿De qué sirvió esconderlo?»', fans(0.5)),
  ]),
  p('t-presenta-primera', 'launch', '', 'previa vespertino', 8, 'Recién le sacaron la manta al {chasis}. ¿Qué fue lo primero que miró usted?', [
    C('Que estuvieran todos los que lo hicieron. El auto ya lo había visto; a ellos, juntos, no.', '{jefe}, en la presentación: «Quería verlos a todos juntos»', mor(2), fab(3)),
    H('El hueco del reloj. Faltan días para rodar y todavía hay piezas en camino.', 'En {equipo} todavía esperan piezas para el {chasis}', rep(1), pres(-1)),
    B('La cara de los de otros equipos. Alguno sacó fotos de más.', '{jefe}: «Alguno sacó fotos de más»', fans(1.5), pres(3)),
  ]),
  p('t-presenta-real', 'launch', '', 'carga tercera', 7, '¿El auto que mostraron hoy es el que va a correr, o hay que esperar a los ensayos?', [
    H('El chasis es este. El alerón que ven acá no va a llegar a la primera carrera.', '{equipo} avisa: el alerón del {chasis} no es el definitivo', rep(1)),
    C('Es el auto con el que salimos a rodar. Después se trabaja, como todos los años.', '{equipo} sale a rodar con el auto que mostró', pres(-1)),
    E('Es un auto muy lindo. Con eso alcanza por hoy.', '«Con eso alcanza por hoy»', fans(0.5)),
  ]),
  p('t-presenta-colores', 'launch', '', 'horquilla cordolo', 5, 'La gente ya está discutiendo los colores. ¿A usted le gustan?', [
    C('Me gustan cuando el auto termina adelante. Preguntame en junio.', '{jefe} opinará de los colores «en junio»', fans(0.5)),
    B('Es el auto más lindo de la parrilla. Y no lo digo por compromiso.', '{jefe}: el {chasis} es «el más lindo de la parrilla»', fans(1.5), spon(1), pres(1)),
    H('Yo hubiera puesto menos pintura: pesa. Me ganaron la discusión.', '{jefe} perdió la discusión de la pintura', rep(0.5), fab(1)),
  ]),
  p('t-presenta-chasis', 'launch', '', 'row vespertino', 5, '{piloto1} y {piloto2} se sentaron por primera vez en el auto terminado. ¿Qué le dijeron?', [
    C('Uno pidió mover un pedal y el otro no dijo nada. Las dos cosas me gustaron.', '{jefe} cuenta el primer día de sus pilotos en el {chasis}', mor(2)),
    H('Que quieren rodar ya. Hasta que no rueden, lo demás es cortesía.', '{jefe}: hasta que el auto ruede, «lo demás es cortesía»', rep(0.5)),
    B('Que con este se puede. Los dos, por separado.', 'Los pilotos de {equipo} creen que «con este se puede»', mor(3), fans(1), pres(3)),
  ]),
  p('t-auto', 'season launch', '', 'carga', 6, '¿Qué tiene el {chasis} que el auto anterior no tenía?', [
    C('Margen. El otro lo teníamos exprimido en junio y a este le quedan ideas.', 'El {chasis} tiene «margen», según {jefe}', dev(1), pres(-1)),
    H('Lugar para la refrigeración. El año pasado nos ahogábamos en cada pista de calor.', '{equipo} corrigió el calor en el {chasis}', rep(0.5), fab(1)),
    B('Un frenado que los pilotos no podían creer.', 'El frenado del {chasis}, la carta de {equipo}', mor(3), fans(1), pres(2)),
  ]),
  p('t-dupla', 'season launch', '', 'row vespertino', 5, '{piloto1} y {piloto2}. ¿Quién es el jefe de grupo ahí adentro?', [
    C('El que ese domingo tenga la mejor idea. Los dos saben escuchar.', '{jefe} no nombra líder entre sus pilotos', flag('said.equalStatus', 1), uni(2)),
    B('{piloto1Apellido}. Conoce la casa y marca el paso.', '{jefe} le dio el mando a uno de sus pilotos', flag('said.equalStatus', -1), uni(-4), pres(1)),
    H('No sé todavía. Pregúntenme después de la primera curva que compartan.', '{jefe}: «Pregúntenme después de la primera curva que compartan»', fans(1), rep(0.5)),
  ]),
  p('t-nuevo-piloto', 'season launch', 'd', 'escalon horquilla', 8, '{pilotoApellido} hace su debut en la Fórmula 1. ¿Qué le prometieron?', [
    C('Un auto, un ingeniero paciente y todo el año.', '{jefe} le prometió a {pilotoApellido} «todo el año»', flag('said.driverSafe', 1), mor(5, D), conf(2, D)),
    H('Que no lo íbamos a comparar con nadie hasta el verano. Lo estoy cumpliendo hasta ahora.', '{pilotoApellido}, sin comparaciones hasta el verano', mor(3, D), rep(0.5)),
    B('Nada. Le dimos lo que se ganó.', '{jefe}: a {pilotoApellido} «le dimos lo que se ganó»', mor(1, D), fans(0.5), pres(2)),
  ], 'debutante=1'),
  p('t-cambio-regla', 'season launch', '', 'balance carga', 3, 'Con la batería pesando tanto como el motor, ¿los autos se manejan o se administran?', [
    C('Se manejan administrando. El que mejor lo haga va a parecer el más valiente.', '{jefe}: «El que mejor administre va a parecer el más valiente»', rep(0.5)),
    H('Hay curvas donde el piloto levanta y no le gusta. A mí tampoco me gusta verlo.', '{jefe} no disfruta ver a sus pilotos levantar', rep(0.5), fia(-1), mor(1)),
    B('Nos gusta así. Lo entendimos antes que otros.', '{equipo} dice que entendió las reglas «antes que otros»', fab(2), pres(2)),
  ]),
  p('t-mudanza-dt', 'season launch', '', 'carga vespertino', 3, '{dt} firma el {chasis}. ¿Cuánto hay suyo, de quien dirige, en ese auto?', [
    C('El presupuesto y tres discusiones. El resto es de {dt} y su gente.', '{jefe}: del auto son mías «tres discusiones»', fab(4), pres(-1)),
    H('Una decisión que todavía no sé si estuvo bien. Se va a ver en las curvas lentas.', '{jefe} duda de una decisión suya en el {chasis}', rep(1)),
    B('El carácter.', '{jefe} le puso «el carácter» al {chasis}', fab(-2), fans(1)),
  ]),
  p('t-plata', 'season launch', '', 'balance', 4, 'El tope de este año es de {tope}. ¿A cuánto de eso llegan?', [
    C('Al total, como corresponde. Con lo que sobra compramos cinta.', '{equipo} gastará todo lo permitido', board(-1), fab(1), flag('said.costCap', 0.5)),
    H('No llegamos. Hay equipos que gastan todo y nosotros tenemos que elegir.', '{jefe}: «Nosotros tenemos que elegir»', rep(1), board(-1), spon(-1)),
    E('Es información que se presenta una vez por año, y no es hoy.', '{jefe} no habló de presupuesto'),
  ]),
  p('t-rival-invierno', 'season', 't', 'cordolo row', 4, '¿Qué vieron en {rival} durante los ensayos?', [
    C('Un auto muy prolijo. Dieron muchas vueltas y casi no lo tocaron.', '{jefe} elogió los ensayos de {rival}', pres(-1)),
    B('Los vimos mirando nuestro auto.', '{jefe}: en {rival} «estaban mirando nuestro auto»', fans(1.5), pres(1)),
    H('Una tanda larga que me sacó el sueño un par de noches.', 'La tanda de {rival} que le sacó el sueño a {jefe}', rep(0.5), mor(-1)),
  ]),
  p('t-hinchas', 'season launch', '', 'horquilla goma', 3, 'Hay gente que los sigue hace veinte años y ganando poco. ¿Qué les dice antes de arrancar?', [
    C('Que gracias. Y que el auto suena mejor de lo que se ve por televisión.', '{jefe} les agradeció a los hinchas de siempre', fans(2), pres(-1)),
    B('Que este año pidan el día siguiente libre.', '{jefe} a la hinchada: «Pidan el lunes libre»', fans(3), pres(3)),
    H('Que aguanten un poco más. No les voy a vender algo que no tengo.', '{jefe} pidió paciencia: «No voy a vender algo que no tengo»', rep(1), fans(-0.5)),
  ], 'meta>=5'),
  p('t-calendario', 'season', '', 'previa horquilla', 3, 'Son {faltan} fechas. ¿Cuál tiene marcada en rojo?', [
    C('La primera, porque es la que viene.', '{jefe} sólo mira la primera fecha', pres(-1)),
    H('Las tres seguidas de la segunda mitad. Ahí se rompe gente, no autos.', '{jefe} teme por su gente en la triple fecha', rep(1), fab(2)),
    B('Una europea. No digo cuál, pero llevamos algo especial.', '{equipo} prepara «algo especial» para una fecha europea', fans(1), pres(2)),
  ], 'faltan>=10'),
  p('t-campeon', 'season launch', '', 'vespertino corde', 9, 'Defienden el título de constructores. ¿Qué miedo tiene un campeón?', [
    C('Creer que el auto de este año es el del año pasado. Lo tiramos entero.', '{equipo}, campeón, empezó de cero', fab(3), pres(-1)),
    B('Ninguno. El miedo lo tienen los que nos corren.', '{jefe}: «El miedo lo tienen los que nos corren»', fans(2), pres(4), flag('said.title', 1)),
    H('Que se vaya gente. Cuando ganás, todos quieren contratar a tus ingenieros.', 'El miedo del campeón: «Que se vaya gente»', rep(1), fab(2)),
  ], 'posAnterior=1'),
  p('t-ultimo', 'season launch', '', 'chicana vespertino', 7, 'Terminaron {posAnterior}.º el año pasado. ¿Por qué alguien pondría la televisión para verlos?', [
    C('Porque la carrera de los del fondo es la más peleada. Y vamos a pasar a varios.', '{jefe}: la pelea del fondo «es la mejor»', fans(1), pres(-1)),
    B('Porque el que se la pierda se va a enterar tarde.', '«El que se la pierda se va a enterar tarde»', fans(2), pres(3), mor(1)),
    H('Buena pregunta. Las primeras cinco carreras tal vez no.', '{jefe}: las primeras cinco carreras, «tal vez no»', rep(0.5), fans(1), spon(-3)),
    A('Vos la pusiste el año pasado, y escribiste sobre nosotros todos los lunes.', '{jefe} le devolvió la pregunta a la sala', fans(1.5), pres(1)),
  ], 'posAnterior>=9'),
];
