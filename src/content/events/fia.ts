/** Sucesos con la FIA y con los otros equipos: consultas, pactos, favores, multas y silencios. */
import { AERO, DEPOR, DT, ESTRAT, RIVAL, de, voz } from '../cast';
import { alLimite, choqueUltima, daysOk, diasDesdeCarrera, entre, faltan, mercado, motor, motorCliente, nadie, pos, proyectos, rival, rivalMejor, si, temporada } from '../cond';
import { cash, conf, dev, fab, fans, fat, fia, leak, legal, mor, op, pol, pres, relT, rep, uni } from '../fx';
import type { EventDef, GameState } from '../types';
import { aquel, cierra, con, deja, enCurso, ev, tras } from './_kit';

const obra = { actors: nadie, vars: enCurso }, justo = (s: GameState): boolean => (alLimite(s)?.legality ?? 100) < 70;
/** Intermediario ficticio: trae lo que nadie quiere proponer con su nombre. Las maniobras turbias van con él y no con jefes reales. */
const REX = { from: 'Rex Halloran', fromRole: 'Consultor del paddock' };
export const FIA_Y_RIVALES: EventDef[] = [
  ev('consulta-previa', s => si(proyectos(s) > 0 && faltan(s) > 4, 1.3), AERO, 'decision', ['¿Preguntamos o no preguntamos?', 'Una duda sobre {pieza}'],
    'Hay una ranura en {pieza} que el reglamento no prohíbe ni menciona. Si le preguntamos a la FIA, contesta en dos semanas. Si dice que no, perdimos la idea. Si dice que sí, la respuesta se publica y la copian diez equipos.\n\nSi no preguntamos y alguien protesta, la discusión va a ser con el auto en el parque cerrado.',
    { ...obra, cd: 700, choices: [
      op('preguntar', 'Preguntar', 'Tranquilidad. La ventaja, si queda alguna, dura un mes.', [fia(3), dev(-1), legal(4), deja('ranura', 2)]),
      op('callar', 'No preguntar y montarla', 'Es nuestra hasta que alguien agrande una foto.', [dev(4), legal(-5), deja('ranura', 1)]),
      op('general', 'Preguntar algo parecido, sin decir para qué', 'Un arte antiguo. La FIA también lo practica.', [dev(1), legal(1), pol(-1)])] }),
  ev('ranura-directiva', s => si(tras(s, 'ranura', 1, 60, 400), 3), de('fiaTecnica'), 'fia', 'Aclaración técnica sobre aberturas no declaradas',
    'A partir del {proximoGp} toda abertura menor a 5 mm en superficies expuestas al flujo deberá estar informada en los planos. Se detectó al menos un caso en la parrilla.\n\nNo se nombra a ningún equipo. Se solicita a {equipo} remitir los planos de los últimos tres meses.',
    { urgent: true, choices: [op('tapar', 'Tapar la ranura y mandar los planos', 'Se pierde la pieza tal como era.', [dev(-5), legal(8), fia(1), cierra('ranura')]), op('defender', 'Defenderla: la regla no la prohibía', 'Buen argumento. Lo mejor que puede pasar es ganar hasta diciembre.', [pol(-6), fia(-5), dev(1), pres(4), cierra('ranura')])] }),
  ev('ranura-copiada', s => si(tras(s, 'ranura', 2, 50, 300), 3), AERO, 'info', 'La ranura está en cuatro autos más',
    'En {ultimoLugar} conté cuatro autos con nuestra ranura. La FIA la publicó y tardaron un mes. {rival} la hizo peor y {dt} pasó por ahí con cara de no verla.\n\nLa parte buena: mientras la copiaban, nosotros entendimos por qué funciona. La versión que viene no se ve en las fotos.', { actors: rival(true), effects: [dev(3), cierra('ranura')] }),

  ev('foto-grua', s => si(temporada(s) && diasDesdeCarrera(s) <= 5, 1.2), voz('pressChief'), 'decision', ['Tenemos una foto del piso de {rival}', 'La grúa lo levantó justo delante de nuestro fotógrafo'],
    'En {ultimoLugar} la grúa levantó el auto de {rival} y nuestro fotógrafo estaba abajo. Son once fotos del piso, nítidas, con los canales y todo. Fue suerte: el pobre estaba sacándole a un pájaro.\n\nEs legal mirarlas. {^jefeAero} ya preguntó tres veces si es cierto. En el paddock nadie las tiene, y {rival} sabe quién estaba parado ahí.',
    { actors: rivalMejor, cd: 1100, choices: [
      op('usar', 'Pasárselas a Aerodinámica', 'Entender un piso ajeno lleva semanas. A veces alcanza para cambiar el propio.', [dev(5), relT(-5)]),
      op('devolver', 'Mandárselas a {rival} y borrar las copias', 'No te lo pidió nadie. Aerodinámica se va a enterar.', [relT(9), fab(-2), rep(1), deja('piso', 1, '$team')]),
      op('publicar', 'Que las publique un diario', 'Todos lo ven a la vez. {rival} es quien más pierde y no eras el único que miraba.', [relT(-9), fans(1), dev(2), cash(0.02)])] }),
  ev('piso-gracias', s => si(tras(s, 'piso', 1, 40, 500), 4), RIVAL, 'info', 'Algo que te debía',
    'Mi gente de estrategia escucha todas las radios, como la tuya. En {ultimoLugar} entendimos cómo avisan ustedes que van a parar: {estratega} dice el nombre del piloto dos veces.\n\nLo usamos una vez y no nos sirvió. No lo vamos a usar más, y ahora podés cambiarlo. Gracias por lo de las fotos.', { actors: aquel('piso', 'team'), effects: [leak(-3), conf(1), relT(3), cierra('piso', '$team')] }),

  ev('pacto-fichajes', s => si(mercado(s) || entre(s, 5, 8), 1.1), REX, 'decision', ['Una propuesta que no va a quedar escrita', 'No robarnos gente hasta diciembre'],
    'Trabajo para varios y no represento a nadie, así que esto no lo dijo nadie. Hay gente cerca de {rival} que propone algo simple: hasta diciembre, ustedes no llaman a los de ellos y ellos no llaman a los tuyos. Los dos pierden tiempo y plata igualando ofertas.\n\nNo se puede firmar, a los abogados les daría algo. Se da la mano en {proximoLugar} y listo. Ya hay dos de los tuyos que mandaron el currículum.',
    { actors: rival(true), cd: 900, choices: [
      op('mano', 'Dar la mano y cumplir', 'Dejás pasar a gente buena. Ellos también, si cumplen.', [relT(8), fab(1), deja('pacto', 1, '$team')]),
      op('no', 'No aceptar', 'Todo sigue como estaba, ahora sin disimulo.', [relT(-4), leak(1)]),
      op('dedos', 'Dar la mano y seguir llamando por interpósita persona', 'Rinde hasta el día en que dos currículums se cruzan en el mismo ascensor.', [dev(3), deja('pacto', 2, '$team'), relT(4)])] }),
  ev('pacto-prueba', s => si(tras(s, 'pacto', 1, 40, 200), 4), de('personal'), 'decision', 'El que mejor simula quiere venir, y es de {rival}',
    'Me escribió por su cuenta la persona que hace el modelo de suspensión de {rival}. No la buscamos. Se quiere mudar a {sede} por motivos suyos y es exactamente lo que nos falta.\n\nEl pacto era de palabra y era sobre llamar. Técnicamente llamó ella.',
    { actors: aquel('pacto', 'team'), choices: [op('avisar', 'Llamar a {rival} antes de contestarle', 'Pueden convencerla de quedarse. El pacto sigue sano.', [relT(7), rep(1), cierra('pacto', '$team')]), op('tomar', 'Contratarla: llamó ella', 'Un argumento correcto que nadie va a querer escuchar.', [dev(5), relT(-13), cash(-0.3, 'salEngineers'), cierra('pacto', '$team')])] }),
  ev('pacto-descubierto', s => si(tras(s, 'pacto', 2, 30, 300), 4), REX, 'info', 'El ascensor de la calle Harrow',
    'Tu intermediario se encontró en un ascensor con la jefa de personal de {rival}, camino a la misma oficina. Bajaron juntos. Antes de la planta baja ella ya sabía todo.\n\nMe usaron para dar la mano y el que queda mal soy yo. Desde hoy, todos los currículums de {equipo} que hay en ese cajón reciben una respuesta.', { actors: aquel('pacto', 'team'), effects: [relT(-14), rep(-1.5), fab(-3), leak(3), cierra('pacto', '$team')] }),

  ev('clave-radio', s => si(temporada(s) && diasDesdeCarrera(s) <= 9, 0.8), de('comisarios'), 'fia', 'Solicitud de aclaración sobre comunicaciones de radio',
    'Durante el {ultimoGp}, {equipo} transmitió en cuatro oportunidades la frase «hoy hay pastel de papa». Las decisiones deportivas deben ser comprensibles para la FIA.\n\nSe solicita informar el significado de la expresión.',
    { cd: 2500, choices: [op('decir', 'Explicarlo: significa «frená antes en la siete»', 'Mañana lo saben todos. Hay que inventar otro plato.', [fia(2), leak(2)]), con(op('literal', 'Contestar que efectivamente había pastel de papa', '{^cocinero} está dispuesto a declarar.', [fia(-2), uni(3), fans(1)]), 'Los comisarios pidieron la receta por escrito. La mandamos. Desde entonces hacen preguntas más cortas.'), op('limpiar', 'Dejar de usar claves', 'Todo claro. También para el muro de al lado.', [fia(3), conf(-1), leak(3)])] }),

  ev('voto-a-cuenta', s => si(faltan(s) > 4, 1), RIVAL, 'decision', ['{rival} pide un voto prestado', 'Una votación que a vos no te importa'],
    'El mes que viene se vota la altura de los soportes de cámara. A vos te da igual. A nosotros, no: rediseñarlos nos cuesta 400.000.\n\nVotá con nosotros. El día que necesites una mano, levanto la mía sin preguntar para qué. Vos sabés que cumplo. Y si no lo sabés, preguntá.',
    { actors: rival(), cd: 700, choices: [op('si', 'Darle el voto', 'Los que están del otro lado también cuentan manos.', [relT(7), pol(-1), deja('voto', 1, '$team')]), op('precio', 'Dárselo a cambio de algo ahora', 'Un pájaro en mano. A {rival} le gustan más los amigos que los clientes.', [cash(0.3, 'other_in'), relT(1)]), op('no', 'Votar lo que te parezca mejor', 'Nadie te debe nada. Vos tampoco.', [relT(-4), rep(1), fia(1)])] }),
  ev('voto-cobrado', s => si(tras(s, 'voto', 1, 90, 600), 3.5), RIVAL, 'decision', 'Vengo a pagar',
    'Me acuerdo del voto que me diste. Antes del {proximoGp} se arma una votación que te conviene y te faltan manos. Tenés la mía.\n\nTambién puedo hacer otra cosa: en vez del voto, te presto dos semanas de nuestro banco de ensayos, que está libre. Se puede, si lo declaramos los dos. Elegí una, que las dos no puedo.',
    { actors: aquel('voto', 'team'), choices: [op('mano', 'El voto', 'La política se gana antes de entrar a la sala.', [pol(8), relT(2), cierra('voto', '$team')]), op('banco', 'El banco de ensayos', 'Dos semanas de datos y una pila de formularios.', [dev(5), pol(-1), relT(2), cierra('voto', '$team')]), op('guardar', 'Guardarlo para otro día', 'Los favores no vencen. Las personas cambian de equipo.', [relT(6), pol(2), cierra('voto', '$team')])] }),

  ev('clientes-motor', s => si(motorCliente(s) && temporada(s), 1.2), DT, 'decision', ['La carta de los clientes de {motorista}', 'Un modo de motor que nadie nos contó'],
    'En {ultimoLugar} los autos del equipo oficial de {motorista} salieron de la última curva con un mapa que no figura en nuestro manual. El reglamento dice que tenemos que recibir el mismo.\n\nLos otros clientes quieren mandar una carta con copia a la FIA y piden nuestra firma. {motorista} es quien nos arma los motores de {proximoLugar}.',
    { actors: motor, cd: 700, choices: [op('firmar', 'Firmar la carta', 'Tenés razón. También tenés que verlos la semana que viene.', [fia(2), pol(2), dev(2), conf(-1), deja('mapa', 1)]), op('privado', 'Llamar a {motorista} por tu cuenta', 'Capaz te lo dan a vos solo. Los demás clientes se van a enterar.', [dev(2), pol(-3), uni(1)]), op('esperar', 'Esperar a que firmen los demás', 'Que hable otro. Es lo que están pensando todos.', [pol(-1)])] }),
  ev('mapa-llega', s => si(tras(s, 'mapa', 1, 25, 200), 4), DT, 'info', 'Llegó el mapa, con una nota al pie',
    '{motorista} mandó a todos los clientes el modo que usaba el equipo oficial. «Por un error administrativo no había sido distribuido.» Vale una décima larga en las rectas de {proximoLugar}.\n\nLa persona que nos atendía el teléfono fue trasladada. Era quien nos avisaba las cosas antes. A la nueva hay que explicarle hasta quiénes somos.', { actors: motor, effects: [dev(3), conf(2), leak(-1), cierra('mapa')] }),

  ev('aleron-flexion', s => si(temporada(s) && justo(s), 1.6), de('fiaTecnica'), 'fia', 'Nuevo ensayo de flexión a partir de {proximoLugar}',
    'Desde el {proximoGp} la carga del ensayo de alerones se incrementa un veinte por ciento. Los equipos deben garantizar el cumplimiento antes de la revisión del jueves.\n\nSe recuerda a {equipo} que en el último control su alerón cumplió con un margen de 0,3 milímetros.',
    { urgent: true, cd: 500, choices: [op('reforzar', 'Reforzar los alerones esta semana', 'Dos noches de horno y 700 gramos donde menos conviene.', [cash(-0.18, 'manufacture'), dev(-3), legal(8)]), op('justo', 'Presentarse con lo que hay', 'Quizá pasa. Si no pasa, se rehace en el circuito, a mano.', [pres(4), legal(-4), dev(1)]), op('plazo', 'Pedir prórroga hasta la fecha siguiente', 'Se gasta un favor. Los rivales ya reforzados no van a estar contentos.', [pol(-5), fia(-2), dev(1)])] }),

  ev('multa-casco', s => si(temporada(s) && diasDesdeCarrera(s) <= 6, 0.7), DEPOR, 'info', 'Una multa por cruzar en ojotas',
    'Cinco mil dólares. En {ultimoLugar} uno de los nuestros cruzó la calle de boxes durante la sesión en ojotas y sin casco, a buscar hielo para la cocina.\n\nEl comisario fue muy correcto. Adjuntó la foto. El hielo se ve bien; las ojotas también. Tienen el logo de un patrocinador que ya no tenemos.', { cd: 1500, effects: [cash(-0.005, 'fines'), fia(-0.5), uni(1)] }),

  ev('protesta-prestada', s => si(temporada(s) && pos(s) > 2, 1), REX, 'decision', ['Alguien tiene que protestar, y prefieren que no se note quién', 'Un sobre que no manda {rival}'],
    'Medio paddock vio cómo se levanta el alerón trasero de quien va primero. En {rival} hay quien opina que alguien debería protestar, y que si lo hacen ellos parece despecho. Si protestás vos, es por el deporte.\n\nTengo un sobre con las fotos, las mediciones y el depósito. No pregunté de quién es. Si sale mal, no me conocés. Casi nadie me conoce.',
    { actors: rival(true), cd: 1100, choices: [op('protestar', 'Presentarla vos', 'Puede bajar a quien va primero. Va a tener tu firma, no la de {rival}.', [relT(5), fia(-2), pol(-4), rep(-1), fans(-1)]), op('rechazar', 'Que firme quien la escribió', 'Digno. El alerón se sigue levantando.', [relT(-4), rep(1)]), op('jueves', 'Mandarle las fotos a la FIA, sin protesta', 'Sin ruido. Tampoco se entera nadie de que ayudaste.', [fia(4), pol(1), relT(1)])] }),

  ev('inspeccion-sorpresa', s => si(proyectos(s) > 0 && !entre(s, 8, 8), 0.9), voz('cabinet'), 'decision', ['Hay dos inspectores en la recepción', 'Vinieron sin avisar'],
    '8:05. Tres líneas. Uno: dos inspectores de la FIA están en la recepción de {sede} y quieren ver los registros del túnel. Dos: tienen derecho. Tres: {jefeAero} está adentro del túnel con {pieza} y pidió veinte minutos antes de abrir.\n\nLes ofrecí café. Uno dijo que sí. El otro miró el reloj.',
    { ...obra, cd: 900, urgent: true, expiresDays: 2, choices: [op('abrir', 'Que entren ya', 'Van a ver el proyecto a medio hacer. Y van a ver que no escondés nada.', [fia(5), dev(-1), legal(3)]), op('veinte', 'Darle los veinte minutos', 'Quizá sólo quiere guardar una maqueta. Vos no sabés, y ellos tampoco.', [fia(-3), dev(1), pres(3)]), op('acompanar', 'Bajar vos y hacer el recorrido con ellos', 'Tres horas. Se fijan en todo, también en vos.', [fia(6), rep(0.5), fat(6, 'manager')])] }),

  ev('cena-jefes', s => si(temporada(s) && daysOk(s, 1, 5), 0.8), RIVAL, 'decision', 'La cena de los jefes de equipo es el jueves',
    'Una vez por año cenamos todos, sin prensa y sin abogados. Este jueves, en {proximoLugar}. Se habla poco de autos. Se dicen dos o tres cosas que después explican el año entero.\n\nEl año pasado no viniste y se habló de tu equipo. Te lo digo con cariño.',
    { actors: rival(), cd: 330, choices: [op('ir', 'Ir', 'Volvés tarde, y el viernes empieza a las siete.', [pol(4), relT(4), fat(8, 'manager')]), op('mandar', 'Mandar a la Dirección deportiva', 'Van a hablar igual, un poco más bajo.', [pol(1)]), op('no', 'Quedarte con el equipo', 'En el box se cena arroz y se arregla un sensor.', [uni(3), fab(2), pol(-2)])] }),

  ev('choque-disculpa', s => si(choqueUltima(s) && diasDesdeCarrera(s) <= 5, 1.6), RIVAL, 'decision', 'Lo que pasó en {ultimoLugar}',
    'Vi la repetición treinta veces. Las primeras quince fue culpa de tu auto. Las otras quince, del mío. Los comisarios lo dejaron como incidente de carrera, y los dos sabemos lo que quiere decir: nadie quiso mirar treinta y una.\n\nMi piloto habló de más ante los micrófonos. ¿Lo cerramos hoy o seguimos hasta {proximoLugar}?',
    { actors: rival(true), cd: 330, choices: [op('cerrar', 'Cerrarlo con una declaración conjunta', 'Aburrido para la prensa. Tu piloto quizá esperaba más de vos.', [relT(7), mor(-2), pres(-3)]), op('defender', 'Defender al tuyo en público', 'Los tuyos lo van a escuchar. Los de ellos también.', [mor(5), relT(-8), pres(2), fans(1)]), op('silencio', 'No contestar', 'Un silencio se puede leer de dos maneras. Van a elegir la peor.', [relT(-3)])] }),

  ev('patente-tuerca', s => si(faltan(s) > 3, 0.6), de('legales'), 'decision', '{rival} registró a su nombre algo que inventamos nosotros',
    'La tuerca cónica que usamos desde hace tres temporadas fue registrada el mes pasado como diseño de {rival}. No creo que sea mala fe: probablemente alguien la copió, alguien la mejoró y alguien llenó un formulario.\n\nTengo dibujos con fecha. Podemos ganar. El juicio duraría más que la tuerca.',
    { actors: rival(), cd: 2500, choices: [op('juicio', 'Reclamar', 'Dos años, y razón al final.', [cash(-0.4, 'politics'), relT(-9), fab(3)]), op('acuerdo', 'Proponer que la usen los dos y nadie más', 'Un acuerdo raro entre dos equipos que no se hablan.', [relT(5), pol(1), cash(0.15, 'other_in')]), con(op('cajon', 'Guardar los dibujos y esperar a que la necesiten defender', 'Paciencia. No es para todos.', [pol(2)]), 'Quedaron en la caja fuerte, sector C, al lado del testamento de un perro. No pregunte.')] }),

  ev('comision-horarios', s => si(faltan(s) > 6, 0.6), DEPOR, 'fia', 'Piden que alguien de nuestro equipo integre una comisión',
    'La FIA arma un grupo para revisar cómo se investigan los choques. Cinco reuniones hasta diciembre, sin sueldo. Buscan a alguien que haya estado en un muro de boxes.\n\nSi voy, voy a escuchar cosas antes que nadie. También voy a faltar cinco días en {sede}, y a tener que opinar sobre incidentes en los que estuvimos.',
    { cd: 1100, choices: [op('ir', 'Que vaya', 'Una silla adentro. Cinco días menos y algún conflicto de interés.', [fia(6), pol(3), conf(-1)]), op('estratega', 'Mandar a Estrategia', 'Es quien más sabe de choques ajenos.', [fia(3), dev(-1)]), op('no', 'Agradecer y no ir', 'La silla la va a ocupar alguien de {rival}.', [pol(-2)])] }),

  ev('filtracion-ajena', s => si(temporada(s), 0.8), ESTRAT, 'decision', 'Nos llegó por error el plan de carrera de {rival}',
    'Un correo mal dirigido. Adentro está la estrategia completa de {rival} para {proximoLugar}: vueltas, compuestos, qué hacen si llueve. Lo abrí antes de leer el remitente.\n\nNo hicimos nada malo todavía. Los servidores guardan todo, y en el nuestro dice que lo abrí a las 9:14. Decime qué hago a las 9:30.',
    { actors: rival(true), urgent: true, expiresDays: 2, cd: 2000, choices: [op('borrar', 'Avisarles y borrarlo', 'Van a cambiar el plan igual. A vos te van a mirar distinto.', [relT(10), rep(1)]), op('leer', 'Leerlo', 'Un domingo con las cartas de ellos sobre la mesa.', [conf(5), legal(-4), relT(-3), deja('correo', 1, '$team')]), op('nada', 'No leerlo y no avisar', 'Nadie va a creer la primera parte.', [pres(2), leak(1)])] }),
  ev('correo-servidor', s => si(tras(s, 'correo', 1, 20, 200), 4), REX, 'fia', '9:14',
    'Alguien de sistemas de {rival}, que me debe un almuerzo, me mostró un registro. Aquel plan de carrera se abrió en {sede} a las 9:14 y se imprimió a las 9:31. Dos copias.\n\nTodavía no se lo contó a su jefatura. Mañana sí. Te doy la noche de ventaja porque un día me vas a atender el teléfono.',
    { actors: aquel('correo', 'team'), choices: [op('decir', 'Llamar vos a {rival} esta noche y contarlo', 'Lo van a saber por tu boca. El paddock, antes del domingo.', [relT(-5), rep(-2), pres(2), cierra('correo', '$team')]), op('negociar', 'Preguntarle a Rex cuánto sale que no aparezca', 'Una vez que se empieza a pagar, el precio lo pone otro.', [pol(-7), leak(3), relT(-1), cierra('correo', '$team')]), op('negar', 'No hacer nada y negarlo cuando pregunten', 'Tienen el registro de la impresora.', [relT(-13), legal(-4), rep(-3), fia(-4), cierra('correo', '$team')])] }),
];

