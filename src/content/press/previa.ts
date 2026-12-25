/** Conferencia antes de la carrera, primera parte: rendimiento, auto, circuito y equipo. */
import { board, conf, D, D2, fab, fans, fia, flag, leak, mates, mor, pit, pol, pres, relT, rep, spon, T, uni } from '../fx';
import { A, B, C, E, H, p, type Pregunta } from './_kit';

export const PREVIA: Pregunta[] = [
  // ───────────── Resultados recientes ─────────────
  p('ganaron', 'pre', '', 'vespertino previa', 8, ['Ganaron en {ultimoLugar}. ¿Qué cambia en un equipo la semana siguiente a una victoria?', 'Venimos de verlos ganar en {ultimoLugar}. ¿Se corre distinto la carrera de después?'], [
    C('Cambia el desayuno del lunes. El martes ya estábamos revisando qué hicimos mal, que también hubo.', '{equipo} ganó y el martes ya estaba revisando errores', pres(-3), fab(2)),
    B('Cambia que ahora sabemos que se puede. Vinimos a repetir.', '«Vinimos a repetir»: {equipo} se agranda en {lugar}', fans(2), pres(4), mor(2)),
    H('Hubo cosas que nos salieron y otras que nos regalaron. Prefiero que en la fábrica sepan distinguir unas de otras.', '{jefe}, tras ganar: «Hubo cosas que nos regalaron»', rep(1), fab(-1)),
  ], 'ganamos'),
  p('racha-cero', 'pre', '', 'vespertino horquilla', 9, ['Llevan {racha} fechas sin sumar un punto. ¿Hay algo que en la fábrica no estén viendo?', 'Van {racha} carreras en cero. ¿Qué les dice a los que trabajan de noche para esto?'], [
    C('Que sigan. El trabajo está bien orientado y los puntos van a aparecer cuando nos salga un domingo limpio.', '{equipo} pide paciencia: «Los puntos van a aparecer»', fab(2), pres(-1)),
    H('Que el auto no alcanza y que la culpa no es de ellos. Es de las decisiones que tomamos en el invierno, y ahí estoy yo.', '{jefe} se hace cargo: «Las decisiones del invierno fueron mías»', rep(1.5), fab(4), board(-2)),
    B('Que esta es la última fecha en la que nos hacen esa pregunta.', '{jefe} puso fecha: la racha de {equipo} se corta en {lugar}', fans(1), pres(6), mor(1)),
    E('Eso lo hablo con ellos. Acá prefiero hablar de la carrera que viene.', '{jefe} no quiso hablar de la racha', pres(2)),
  ], 'racha>=2'),
  p('sumaron-poco', 'pre', '', 'previa tercera', 5, 'En {ultimoLugar} se fueron en cero con el auto llegando a la meta. ¿Faltó ritmo o faltó plan?', [
    H('Ritmo. Con un plan perfecto terminábamos un puesto más arriba y tampoco sumábamos.', '«Ni con el plan perfecto sumábamos»', rep(1), mor(-1)),
    C('Un poco de cada cosa. {estratega} ya tiene marcadas las vueltas en las que pudimos hacer otra cosa.', '{equipo} revisa vuelta por vuelta lo de {ultimoLugar}', pres(-1)),
    E('Lo tenemos claro y lo vamos a resolver puertas adentro.', 'En {equipo} saben qué falló, y no lo cuentan', pres(1)),
  ], 'enCero mejor'),
  p('dos-en-puntos', 'pre', '', 'previa vespertino', 5, 'Los dos autos sumaron en {ultimoLugar}: {sumaron|punto|puntos} en total. ¿Ese es el equipo que podemos esperar de acá a fin de año?', [
    C('Ese es el equipo que queremos ser. Para decir que lo somos hay que hacerlo en pistas muy distintas.', '{jefe}: «Falta hacerlo en pistas distintas»', pres(-2)),
    B('Sí. Y no me conformo con dos autos en puntos: quiero uno más arriba.', '{equipo} ya no se conforma con sumar', fans(1), mor(2), pres(3)),
    H('No todavía. Hubo {abandonosTotal|abandono|abandonos} adelante y eso también hay que contarlo.', '{jefe} le bajó el precio a los puntos de {ultimoLugar}', rep(1), mor(-1)),
  ], 'dosEnPuntos abandonosTotal'),
  p('sequia', 'pre', '', 'vespertino row', 6, 'Son {sequia} carreras sin ganar en el año. Con el auto que tienen, ¿eso empieza a ser una explicación pendiente?', [
    H('Sí, y la debo yo. El auto dio para ganar por lo menos una y no la ganamos.', '{jefe}: «El auto dio para ganar una y no la ganamos»', rep(1), board(-1), pres(2)),
    C('Nadie en el equipo cuenta las carreras sin ganar. Contamos las que nos faltan para tener el mejor auto.', '{equipo} no cuenta la sequía', pres(-1)),
    B('Se termina pronto. No sé si acá, pero antes de lo que muchos escribieron.', '{jefe}: la sequía «se termina pronto»', flag('said.win', 1), fans(1), pres(4)),
  ], 'sequia>=5 pos<=4'),
  p('muy-atras', 'pre', '', 'tercera carga', 6, 'Están {pos}.º y la meta era {meta}.º. ¿La meta estaba mal o el año está saliendo mal?', [
    H('La meta era razonable con lo que sabíamos en febrero. El auto salió peor de lo que decían los números, y los números eran nuestros.', '{jefe}: «El auto salió peor de lo que decían nuestros números»', rep(1), fab(-2)),
    C('Quedan {faltan|carrera|carreras}. No voy a corregir la meta por lo que pasó hasta ahora.', '{equipo} sostiene la meta: {objetivo}.º en constructores', flag('said.promiseResult', 0.5), board(1)),
    E('La meta es del directorio y mía. Cuando haya algo que decir sobre eso, lo van a escuchar primero ellos.', 'Silencio de {jefe} sobre la meta del año', pres(2)),
  ], 'pos>7 meta<=7 hechas>=4'),
  p('mejor-de-lo-previsto', 'pre', '', 'vespertino corde', 5, 'La meta era {meta}.º y están {pos}.º. ¿Se animan a apuntar más arriba?', [
    C('Me gusta el lugar donde estamos y me gusta más que nadie nos lo haya pedido.', '{equipo}, cómodo donde nadie lo esperaba', pres(-3), fab(2)),
    B('Sí. Si estamos acá es porque el auto da, y sería raro pedirle menos.', '{jefe} subió la vara: «El auto da»', board(2), fans(1.5), pres(4), mor(2)),
    H('Nos favorecieron las pistas. Vienen tres o cuatro que nos van a costar y ahí veremos dónde quedamos.', '{jefe} avisa: «Vienen pistas que nos van a costar»', rep(1)),
  ], 'pos<meta hechas>=4'),
  p('rival-cerca-arriba', 'pre', 't', 'previa vespertino', 6, ['{rival} les lleva {rivalArriba|punto|puntos}. ¿En {lugar} se los pueden sacar?', 'Con {rival} a {rivalArriba|punto|puntos}, ¿ya miran más el tablero de ellos que el propio?'], [
    C('Los miramos como miramos a todos. Si hacemos nuestro fin de semana, la tabla se arregla sola.', '{equipo} no se obsesiona con {rival}', pres(-1)),
    B('Los pasamos en {lugar}. Anotalo y después me lo recordás.', '«Los pasamos en {lugar}»: {jefe} desafía a {rival}', flag('said.rival', 1), fans(1.5), pres(4), relT(-3)),
    H('En una vuelta estamos ahí. En tanda larga ellos cuidan mejor las gomas, y el domingo se corre en tanda larga.', '{jefe} reconoce dónde les gana {rival}', rep(1), relT(3)),
  ], 'rivalArriba<=20 hechas>=3'),
  p('rival-cerca-abajo', 'pre', 't', 'previa cordolo', 6, '{rival} viene a {rivalAbajo|punto|puntos} y en la última sumó {rivalSumo}. ¿Los ven en el espejo?', [
    C('Los vemos, claro. Hacen un trabajo muy serio con lo que tienen.', '{jefe} elogió a {rival}', relT(5), pres(-1)),
    B('Los veo en el espejo y ahí van a seguir.', '{jefe}: {rival} «va a seguir en el espejo»', fans(1), pres(3), relT(-3)),
    A('Vienen con un motor prestado de buena suerte. A la larga cada uno queda donde le corresponde.', '{jefe} le atribuye a la suerte el momento de {rival}', relT(-7), fans(1)),
  ], 'rivalAbajo<=20 hechas>=3'),
  p('empate', 'pre', 't', 'vespertino previa', 7, 'Están empatados con {rival} en {empatados} puntos. ¿Quién de los dos tiene más para crecer?', [
    C('No sé qué tienen ellos en camino, y si lo supiera tendría un problema con la FIA.', '{jefe}, sobre {rival}: «No sé qué tienen en camino»', fia(2), pres(-2)),
    B('Nosotros. Trajimos poco hasta ahora y falta lo más grande.', '{equipo} promete lo más grande para la segunda mitad', fans(1), pres(3), fab(-1)),
    H('Ellos tienen más túnel que nosotros este semestre. En el papel, ellos.', '{jefe} pone de favorito a {rival}', rep(1), relT(3), mor(-1)),
  ], 'empatados'),
  p('abandonos-anio', 'pre', '', 'carga tercera', 7, 'Van {abandonosAnio} abandonos en {hechas} carreras y {roturasAnio} fueron roturas. ¿En qué parte del auto está el problema?', [
    H('No es una sola parte, y eso es lo que me preocupa. Son piezas distintas que fallan por apuro nuestro al fabricarlas.', '{jefe} apunta al apuro: «Fallan piezas distintas»', rep(1), fab(-3), board(-1)),
    C('Cambiamos el control de calidad hace dos semanas. No voy a prometer nada hasta ver tres carreras completas.', '{equipo} cambió el control de piezas', pres(-1), fab(1)),
    E('Lo tenemos identificado. No voy a dar detalles porque hay un proveedor en el medio.', 'Las roturas de {equipo} y un proveedor sin nombre', pres(1), leak(1)),
    B('En ninguna que vaya a volver a fallar este año.', '{jefe}: las roturas «no van a volver»', flag('said.reliability', 1), pres(4), fans(1)),
  ], 'roturasAnio>=3'),
  p('choques-costo', 'pre', '', 'balance chicana', 6, 'Los golpes del año ya les costaron {choquesM}. Con el tope de gastos, ¿eso qué pieza se comió?', [
    H('Se comió la mitad de una evolución del piso. Lo saben los pilotos, se lo mostré con la planilla.', '{jefe} les mostró a los pilotos la cuenta de los choques', rep(1), mor(-3), fab(2)),
    C('Hay una partida para eso. Estamos cerca del límite, pero seguimos adentro.', '{equipo}: los choques «están presupuestados»', board(1), pres(-1)),
    E('Los números los presentamos en marzo ante la FIA, como todos.', '{jefe} no quiso hacer la cuenta en público', pres(1)),
  ]),
  p('parada-lenta', 'pre', '', 'previa tercera', 6, 'A {pilotoParada} le hicieron una parada de {paradaLenta} en {ultimoLugar}. ¿Cambian a alguien en el equipo de boxes?', [
    C('No. Fue una tuerca, y la persona que la tenía practicó doscientas paradas esta semana.', '{jefe} banca a sus mecánicos', pit(1), fab(4), pres(-1)),
    H('Sí, rotamos dos puestos. No es un castigo, hay gente que necesita parar un poco.', '{equipo} rota su equipo de boxes', pit(0.5), fab(-1), rep(0.5)),
    B('No, y en {lugar} van a ver una de las mejores del día.', '{jefe} promete paradas de primer nivel en {lugar}', pit(1), pres(3), fab(2)),
  ]),
  p('parada-rapida', 'pre', '', 'previa goma', 3, 'Hicieron una parada de {paradaRapida} en {ultimoLugar}. ¿Hay algo que se pueda copiar o es pura práctica?', [
    C('Práctica y sueño. Los hicimos dormir más y bajaron una décima.', 'El secreto de las paradas de {equipo}: dormir', pit(1), fab(4)),
    E('Si hay algo para copiar, no lo voy a decir en una sala con nueve ingenieros de otros equipos.', '{jefe} se guarda la receta de las paradas', fans(0.5)),
    B('Práctica. Y todavía les queda una décima, ya se lo dije a {jefeBoxes}.', '{jefe} les pide una décima más a los mecánicos', pit(1), fab(-1), pres(1)),
  ]),
  // ───────────── Técnica ─────────────
  p('pieza-ok', 'pre', '', 'carga tercera', 7, ['Estrenaron {piezaNueva} en {piezaLugar} y anduvo. ¿Cuánto de lo que se vio es de la pieza y cuánto de la pista?', '{^piezaNueva} funcionó de entrada en {piezaLugar}. ¿Hay más por sacarle?'], [
    C('Un poco de las dos cosas. La medimos en curvas de velocidad distinta y en las tres dio lo que esperábamos.', '{equipo} confirma que la mejora rinde en todos lados', fab(3), pres(-2)),
    E('Rindió. Los números me los guardo.', '{jefe} se guarda los números de la mejora', fab(1)),
    B('Hay más. Lo que vieron es la primera versión.', '«Es la primera versión»: {equipo} promete más', fans(1), pres(3), fab(-1)),
  ], 'pieza_ok'),
  p('pieza-fail', 'pre', '', 'carga kurven', 8, '{^piezaNueva} que llevaron a {piezaLugar} no rindió como esperaban. ¿Vuelven a la versión anterior?', [
    H('Volvemos en un auto y seguimos probando en el otro. Prefiero perder un viernes que seguir a ciegas.', '{equipo} va a correr con dos versiones distintas del auto', rep(1), mor(-1), dev1()),
    C('Todavía no lo decidimos. {dt} quiere una práctica más de datos y me parece bien.', '{equipo} le da un viernes más a la pieza nueva', fab(2)),
    A('La pieza está bien. Alguien midió mal, y ya sé en qué oficina.', '{jefe} señaló a su propia fábrica', fab(-8), uni(-3), fans(0.5)),
    E('No voy a hablar del piso, del alerón ni de nada que se vea desde el box de al lado.', '{jefe} no quiso hablar de las piezas', pres(1)),
  ], 'pieza_fail'),
  p('muchas-mejoras', 'pre', '', 'balance carga', 4, 'Van {mejorasAnio} evoluciones en el año. ¿Cómo entra eso en un tope de {tope}?', [
    C('Entra porque hay otras cosas que no hacemos. En la fábrica nadie viaja en primera desde hace dos años.', '{jefe}: mejoras sí, primera clase no', board(1), pres(-1)),
    H('Entra justo. Si me preguntás en noviembre voy a estar contando tornillos.', '«En noviembre voy a estar contando tornillos»', rep(1), board(-1)),
    B('Entra porque hacemos las piezas mejor y más barato que casi todos.', '{jefe}: «Hacemos piezas mejor y más barato»', fab(4), pres(2)),
  ], 'mejorasAnio>=3'),
  p('sin-mejoras', 'pre', '', 'carga vespertino', 5, 'Corrieron {hechas} carreras y casi no se vieron piezas nuevas. ¿No hay plata o no hay ideas?', [
    H('Hubo una idea que no funcionó en el túnel y la tiramos antes de fabricarla. Eso no se ve, pero cuesta dos meses.', '{equipo} tiró una evolución entera antes de fabricarla', rep(1), fab(1)),
    C('Vienen en el orden que elegimos. Preferimos una grande y no cuatro chicas.', '{equipo} apuesta a una sola evolución grande', pres(1)),
    B('En tres carreras me volvés a hacer la pregunta y nos reímos los dos.', '{jefe} promete novedades pronto', fans(0.5), pres(3)),
  ], '!mejorasAnio hechas>=7'),
  p('foco-proximo', 'pre season', '', 'tercera carga', 6, 'Ya ponen {foco} de cada 100 horas de ingeniería en el auto de {anioProx}. ¿Le están soltando la mano a esta temporada?', [
    H('En parte, sí. No voy a decirles a los pilotos que este auto va a ganar tres décimas si no las va a ganar.', '{jefe} admite que {equipo} ya piensa en {anioProx}', flag('said.nextYear', 1), rep(1), mor(-3), fans(-1)),
    C('No. Hay gente que diseña y gente que corre, y los que corren siguen todos acá.', '{equipo} niega que abandone la temporada', flag('said.nextYear', -1), mor(2)),
    E('El reparto cambia todas las semanas. Mañana ese número ya no va a ser cierto.', '{jefe} relativiza el giro hacia {anioProx}', pres(1)),
  ]),
  p('dijo-proximo', 'pre crisis', '', 'vespertino chicana', 7, 'Hace un tiempo dijiste «{dijo_nextYear}». ¿Sigue siendo así con {faltan} carreras por delante?', [
    C('Sigue igual. Cuando cambie, no va a hacer falta que lo pregunten, se va a ver en la pista.', '{jefe} sostiene lo que dijo sobre {anioProx}', pres(-1), rep(0.5)),
    H('Fue cambiando. Las horas de fábrica se mueven solas cuando llega octubre.', '{jefe} matizó su propia frase', rep(-0.5), pres(1)),
    E('Lo que dije en ese momento era cierto en ese momento.', '«Era cierto en ese momento»', pres(2)),
  ], 'faltan>=2'),
  p('pieza-dudosa', 'pre', '', 'carga kurven', 6, 'En el paddock miran mucho {piezaDudosa} de su auto. ¿Tienen por escrito que es legal?', [
    C('Le consultamos a la FIA antes de fabricarla. Si alguien tiene otra lectura, la mesa de consultas abre a las nueve.', '{equipo} dice que consultó a la FIA', flag('said.legal', 1), fia(2)),
    B('Es legal y es buena. Entiendo que moleste la segunda parte.', '«Es legal y es buena»', flag('said.legal', 1), fans(2), pres(3), fia(-1)),
    E('Pasó todas las verificaciones hasta hoy.', '{jefe}: «Pasó las verificaciones hasta hoy»', pres(2)),
    H('Está en el borde. Para eso contratamos gente que lee el reglamento, para saber dónde está el borde.', '{jefe} admite que la pieza «está en el borde»', rep(0.5), fia(-3), pol(-2)),
  ]),
  p('directiva', 'pre', '', 'carga previa', 6, 'La directiva nueva de la FIA toca {directiva}. ¿Cuánto les cuesta?', [
    C('Un par de semanas de trabajo. Para nosotros es menos que para otros, creo.', '{equipo} minimiza la directiva', pres(-1), fia(2)),
    H('Nos cuesta tiempo por vuelta y no lo voy a disimular. Hay que rehacer una parte.', '{jefe}: la directiva «nos cuesta tiempo por vuelta»', rep(1), mor(-1)),
    A('Qué casualidad que aparezca justo ahora. Algunos golpearon la puerta indicada.', '{jefe} ve una mano ajena en la directiva', fia(-5), pol(-2), fans(1.5), pres(2)),
  ]),
  p('motor-pide', 'pre', '', 'kurven carga', 3, 'En {lugar} se va mucho a fondo. ¿Qué le falta al motor de {motorista} para acá?', [
    C('Al motor, poco. Nos importa más cómo repartimos la batería en la segunda mitad de la recta.', '{equipo} apunta a la batería, no al motor', pres(-1)),
    H('Potencia. No es una crítica, ellos lo saben y trabajan en eso.', '{jefe} le pide potencia a {motorista}', flag('said.pu', -1), rep(0.5)),
    B('Nada. Si perdemos acá, no va a ser por el motor.', '{jefe} respalda a {motorista}', flag('said.pu', 1), pres(1)),
  ], 'muchoMotor'),
  p('mismo-motor', 'pre', 't', 'carga row', 4, 'Llevan el mismo motor que {rival} y ellos están {rivalPos}.º. ¿Les llega el mismo material?', [
    C('El mismo, y con las mismas calibraciones. La diferencia está en lo que cada uno le pone alrededor.', '{jefe}: el motor es el mismo, la diferencia es el auto', fab(-1), rep(1)),
    H('Es lo que dice el contrato. Yo tengo gente que lo verifica todos los viernes, por las dudas.', '{equipo} controla cada viernes el motor que recibe', flag('said.pu', -1), pres(1)),
    E('Esa pregunta es para {motorista}.', '{jefe} le pasó la pregunta a {motorista}', pres(0.5)),
  ], 'mismoMotor rivalArriba'),
  p('tunel', 'pre season', '', 'tercera carga', 3, 'Por la tabla les tocan {tunel} de cada 100 horas de túnel. ¿Las están usando bien?', [
    C('Las usamos todas. Usarlas bien es otra discusión, y esa la tengo todos los lunes con {jefeAero}.', '{jefe} y la discusión de todos los lunes', fab(1)),
    H('Hasta mayo, no. Probamos demasiadas cosas a la vez y aprendimos poco de cada una.', '{jefe} admite horas de túnel mal gastadas', rep(1), fab(-2)),
    B('Mejor que los que tienen más.', '{jefe}: usan el túnel «mejor que los que tienen más»', fab(3), pres(1), fans(0.5)),
  ]),
  p('correlacion', 'pre', '', 'carga', 3, 'Los viernes cambian mucho el auto entre la primera y la segunda práctica. ¿El simulador les dice una cosa y la pista otra?', [
    H('A veces. En {ultimoLugar} arrancamos con una puesta a punto que duró tres vueltas.', '{jefe}: una puesta a punto «que duró tres vueltas»', rep(0.5), fab(-1)),
    C('Los viernes son para eso. Llegar con el auto perfecto de la fábrica no le pasa a nadie.', '{equipo} defiende sus viernes de pruebas', pres(-1)),
    E('Cambiamos lo que hay que cambiar.', '{jefe} no explicó los cambios del viernes', pres(0.5)),
  ], 'hechas>=2'),
  // ───────────── El circuito ─────────────
  p('dificil-pasar', 'pre', '', 'tercera previa', 5, ['En {lugar} casi no se pasa. ¿La carrera se corre el sábado?', '{^lugar} es de las pistas donde menos se adelanta. ¿Arriesgan más en clasificación?'], [
    C('Se corre el sábado, y el domingo en los boxes. Vamos a cuidar un juego de blandas para la última salida.', '{equipo} prepara el sábado de {lugar}', pres(-1)),
    B('Le pedí a los pilotos que el sábado se olviden de cuidar el auto.', '{jefe} les soltó la rienda a los pilotos para el sábado', mor(3), fans(1), pres(2)),
    H('Sí, y no es nuestro fuerte. Nos convendría que lloviera.', '{jefe}: «Nos convendría que lloviera»', rep(0.5), mor(-1)),
  ], 'dificilPasar'),
  p('callejero', 'pre', '', 'horquilla vespertino', 4, '{^lugar} es una pista entre muros. ¿Cuántos repuestos trajeron?', [
    C('Los que se pueden pagar: tres alerones delanteros y una charla con los pilotos.', '{equipo} viajó a {lugar} con tres alerones y una charla', pres(-1), fans(0.5)),
    H('Menos de los que querría. Si rompemos dos el viernes, el sábado salimos con uno viejo.', '{equipo} llega justo de repuestos', rep(0.5), pres(2)),
    B('Sobran. Vinimos a apurar desde la primera vuelta.', '{equipo} promete apurar desde la primera vuelta', mor(2), pres(2), fans(0.5)),
  ], 'callejero'),
  p('altura', 'pre', '', 'carga', 5, 'A {altura} metros el aire refrigera poco y empuja poco. ¿Traen un auto distinto?', [
    C('Trae las bocas de aire más grandes que tenemos. Se ve feo y llega a la meta.', 'Un auto «feo que llega a la meta»', pres(-1)),
    H('Es una de las pistas donde más sufrimos la temperatura. Lo tenemos que pensar vuelta por vuelta.', '{equipo} teme por la temperatura en {lugar}', rep(0.5)),
    E('Lo van a ver mañana, cuando lo saquemos del box.', '{jefe} se guarda el auto de {lugar} hasta mañana'),
  ], 'altura'),
  p('desgaste', 'pre', '', 'tercera', 4, '{^lugar} come gomas. ¿Una parada es una fantasía?', [
    C('En la computadora de {estratega} hoy da dos. El viernes a la noche puede dar otra cosa.', '{equipo} piensa en dos paradas para {lugar}'),
    B('Con nuestro auto, no. Si el resto tiene que parar dos veces, mejor.', '{jefe} se la juega por una sola parada', pres(2), fans(0.5)),
    E('Si te lo digo acá, el que está sentado atrás tuyo lo pasa por teléfono.', '{jefe} no soltó la estrategia'),
  ], 'muchoDesgaste'),
  p('safety-seguro', 'pre', '', 'tercera horquilla', 4, 'En {lugar} hay auto de seguridad en {scSeguro} de cada 10 carreras. ¿Se planifica o se reza?', [
    C('Se planifica. Hay una hoja pegada en el muro con qué hacer en cada vuelta si sale.', 'La hoja que {equipo} tiene pegada en el muro', pres(-1)),
    H('Las dos cosas. En la última nos agarró una vuelta después de parar y no hay hoja que arregle eso.', '{jefe}: planificar «y rezar»', fans(0.5)),
    B('Se aprovecha. Si sale, somos de los que ganan puestos.', '{jefe}: con auto de seguridad «ganamos puestos»', pres(2)),
  ], 'scSeguro'),
  p('sprint', 'pre', '', 'previa vespertino', 5, 'Hay sprint en {lugar} y una sola práctica. ¿Le gusta el formato?', [
    C('Me gusta más cuando sumamos. Con una práctica sola, el que llega mejor preparado saca ventaja.', '{jefe} no le hace asco al sprint', flag('said.sprints', 0.5), fia(1)),
    H('No. Es el doble de riesgo para los mecánicos y un tercio de los puntos.', '{jefe} criticó el formato sprint', flag('said.sprints', -1), fab(3), fia(-2), rep(0.5)),
    B('Sí. Que haya más: el viernes en serio se vende solo.', '{jefe} pide más carreras sprint', flag('said.sprints', 1), fia(3), fab(-3), spon(2)),
  ], 'sprint'),
  p('dijo-sprint', 'pre', '', 'chicana', 6, 'Sobre los sprints dijiste: «{dijo_sprints}». Este fin de semana hay uno. ¿Con qué cara lo corren?', [
    C('Con la de siempre. Una cosa es lo que opino y otra lo que hay que correr.', '{jefe}: opinar es una cosa, correr es otra', pres(-1)),
    B('Con la de querer ganarlo. No dan los puntos por opinar.', '«No dan los puntos por opinar»', fans(1), mor(1)),
    E('No me acuerdo de haberlo dicho así.', '{jefe} no se acuerda de su propia frase', rep(-0.5), pres(2)),
  ], 'sprint'),
  p('primera-vez', 'pre', '', 'vespertino horquilla', 6, 'Es la primera vez que la Fórmula 1 corre en {lugar}. ¿Qué es lo que no se puede ensayar en el simulador?', [
    C('El asfalto. Lo escaneamos entero y así y todo nadie sabe cómo va a agarrar a las tres de la tarde.', 'El asfalto de {lugar}, la gran incógnita', pres(-1)),
    H('La salida de boxes. En la computadora entra un auto y medio.', '{jefe} advierte por la salida de boxes de {lugar}', fia(1), rep(0.5)),
    B('Nada. Llegamos con más vueltas virtuales que nadie.', '{equipo} llega con «más vueltas que nadie»', pres(2), fab(1)),
  ], 'primeraVez'),
  p('ganador-anterior', 'pre', '', 'vespertino', 3, 'El año pasado acá ganó {ganadorAnterior}. ¿Ese antecedente pesa en algo?', [
    C('Para él, seguro. Para nosotros es una vuelta de referencia que ya miramos cien veces.', '{equipo} estudió cien veces la carrera de {ganadorAnterior}'.replace('{ganadorAnterior}', '{anio}').replace('la carrera de {anio}', 'la última carrera de {lugar}'), pres(-1)),
    H('Pesa en cómo largan los de atrás. Nadie quiere quedar mal parado cuando sabe quién viene.', '{jefe} habla del peso del ganador anterior', rep(0.5)),
    E('Los antecedentes son para los programas de radio.', '«Los antecedentes son para la radio»', fans(0.5)),
  ]),
  p('lluvia-viene', 'pre', '', 'horquilla tercera', 3, 'En {ultimoLugar} llovió y hubo que improvisar. ¿Quién decide en el muro cuando cambia el tiempo?', [
    C('{estratega} propone, el piloto dice cómo está el piso y si no se ponen de acuerdo decido yo.', 'Cómo decide {equipo} cuando llueve', pres(-1), fab(1)),
    H('En {ultimoLugar} decidimos tarde. Éramos cuatro hablando en la misma frecuencia.', '{jefe}: «Éramos cuatro hablando a la vez»', rep(1), fab(-1)),
    B('Decido yo, y no me tiembla la mano.', '{jefe}: en la lluvia «decido yo»', pres(2), fab(-1)),
  ], 'lluvia'),
  // ───────────── Órdenes, compañeros ─────────────
  p('orden-cumplida', 'pre', '', 'chicana horquilla', 8, 'En la vuelta {ordenVuelta} de {ultimoLugar} le pidieron a {ordenCede} que dejara pasar a {ordenPasa}. ¿Se lo volverían a pedir?', [
    C('Si sirve para el equipo, sí. Y si la próxima le toca al otro, también.', '{jefe}: la orden «vale para los dos»', flag('said.equalStatus', 1), uni(2), mor(1)),
    H('Se lo pediría distinto. Lo hicimos por radio, a mitad de una curva, y se lo debo una explicación.'.replace('se lo debo', 'le debo'), '{jefe} admite que la orden se dio mal', rep(1), mor(2)),
    B('Las veces que haga falta. Acá se corre para {equipo}.', '«Acá se corre para {equipo}»', uni(-2), board(2), fans(-0.5)),
  ], 'ordenHecha'),
  p('orden-negada', 'pre', '', 'chicana row', 9, '{ordenCede} no quiso ceder el puesto en {ultimoLugar}. ¿Quién manda en ese auto?', [
    C('Lo hablamos los tres el lunes. Hubo café, hubo gráficos y quedó claro.', 'Café y gráficos: así cerró {equipo} la pelea por la orden', uni(2), pres(-1)),
    H('Ese día, él. Y no me gustó.', '{jefe}, sobre la orden ignorada: «No me gustó»', rep(1), mor(-3), board(1)),
    B('Mando yo, y la próxima vez lo va a saber antes de subirse.', '{jefe} avisó: «Mando yo»', board(3), mor(-4), pres(2)),
    E('No fue una orden. Fue una sugerencia que no se tomó.', 'La «sugerencia» que nadie siguió en {equipo}', rep(-0.5), fans(0.5), pres(1)),
  ], 'ordenPasa !ordenHecha'),
  p('igualdad', 'pre season', '', 'row vespertino', 4, '¿{piloto1Apellido} y {piloto2Apellido} arrancan cada domingo con el mismo trato?', [
    C('El mismo auto, la misma información y la misma cantidad de gente. Después corren.', '{jefe}: mismo auto y misma gente para los dos', flag('said.equalStatus', 1), uni(3)),
    H('Casi siempre. Cuando hay una sola pieza nueva, alguien se queda sin ella y eso hay que decirlo.', '{jefe} admite que no siempre hay piezas para los dos', rep(1), uni(-1)),
    B('El que va adelante en el campeonato tiene prioridad. No veo por qué esconderlo.', '{equipo} tiene un número uno, y lo dice', flag('said.equalStatus', -1), uni(-4), board(1), pres(2)),
  ], 'hechas>=1'),
  p('dijo-igualdad', 'pre', '', 'chicana row', 7, 'Dijiste: «{dijo_equalStatus}». Después de {ultimoLugar}, ¿lo repetirías igual?', [
    C('Palabra por palabra.', '{jefe} sostiene su versión sobre los pilotos «palabra por palabra»', rep(0.5), uni(1)),
    H('Lo diría con un «casi» adelante.', 'El «casi» que agregó {jefe}', rep(0.5), uni(-1)),
    E('Lo que dije está grabado. Pónganlo de nuevo.', '«Está grabado, pónganlo de nuevo»', pres(1), fans(0.5)),
  ]),
  p('se-pelean', 'pre', 'd', 'chicana horquilla', 7, ['Se nota que {pilotoApellido} y {companero} no se hablan. ¿Se sientan juntos en la reunión?', '¿Es cierto que {pilotoApellido} y {companero} piden reuniones separadas?'], [
    C('Se sientan en la misma mesa y miran los mismos datos. No les pido que se vayan de vacaciones juntos.', '{jefe}: «No les pido que vacacionen juntos»', uni(2), pres(-1), mates(2)),
    H('Está tirante, sí. Dos personas que quieren lo mismo y hay uno solo.', '{jefe} admite tensión entre sus pilotos', rep(1), uni(-2)),
    B('Me preocupaba más cuando se llevaban demasiado bien.', '{jefe} prefiere a sus pilotos con los dientes apretados', fans(1), mates(-3), pres(2)),
  ], 'pelea'),
  p('barrido-clasi', 'pre', 'd', 'tercera previa', 6, '{pilotoApellido} perdió {dueloP} de {dueloP} clasificaciones que le interesan a la tabla contra {companero}: el duelo va {dueloG} a {dueloP}. ¿Es una cuestión de auto?'.replace('perdió {dueloP} de {dueloP} clasificaciones que le interesan a la tabla contra {companero}: el duelo va {dueloG} a {dueloP}', 'viene {dueloG} a {dueloP} abajo en clasificación contra {companero}'), [
    C('Es una vuelta. El domingo gana puestos y eso también vale.', '{jefe} defiende a {pilotoApellido}: «El domingo gana puestos»', mor(5, D), pres(-1)),
    H('No, el auto es el mismo. Le cuesta poner la goma en temperatura y estamos trabajando en eso con él.', '{jefe}: a {pilotoApellido} le cuesta la goma, no el auto', rep(0.5), mor(-2, D), conf(2, D)),
    B('Lo sabe él, lo sé yo y lo sabe el cronómetro. Tiene que mejorar.', '{jefe} le marcó la cancha a {pilotoApellido}', mor(-6, D), mor(2, D2), pres(1)),
  ], 'barrido'),
  p('barre-clasi', 'pre', 'd', 'vespertino cordolo', 4, '{pilotoApellido} le gana {dueloG} a {dueloP} los sábados a {companero}. ¿Ya hay un número uno?', [
    C('Hay uno que está en un gran momento. El otro ya estuvo en ese lugar.', '{equipo} no nombra número uno', mor(2, D), mor(2, D2), uni(1)),
    B('En el cronómetro, sí.', '«En el cronómetro, sí»: {pilotoApellido}, número uno', mor(5, D), mor(-6, D2), uni(-3), flag('said.equalStatus', -1)),
    H('Los sábados, claramente. Los domingos la diferencia es mucho más chica.', '{jefe}: la ventaja de {pilotoApellido} es de los sábados', mor(2, D), rep(0.5)),
  ], 'barre'),
];
/** probar en pista también hace avanzar el proyecto */
function dev1() { return { type: 'devBoost' as const, value: 1 }; }
