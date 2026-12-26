/** Historias de pilotos: volver después de un golpe, irse a tiempo, correr en casa, esperar un asiento. */
import { ACAD, DEPOR, PIL, PIL2, de, voz } from '../cast';
import { academia, caja, daysOk, edad, faltan, hechas, historia, juvenil, junto, lesionado, mercado, pilotos, player, puntos, rival, sequia, si, sigue, siguenLosDos, temporada, titular } from '../cond';
import { D, D2, az, board, cash, conf, dev, fab, fans, fat, leak, mates, mor, op, pol, pres, relD, relT, rep, spon, uni } from '../fx';
import type { StorylineDef } from '../types';

const vuelta: StorylineDef = historia({
  id: 'vuelta', title: 'La curva donde fue', cooldownDays: 300, first: 'alta',
  weight: s => si(temporada(s) && !!lesionado(s), 6), actors: titular((d, s) => !!d.injury && d.injury.until > s.date),
  stages: {
    alta: {
      delayDays: [1, 3], kind: 'decision', ...de('medica'), subject: ['{pilotoApellido} quiere volver antes', 'El examen de {pilotoApellido}'],
      body: ['Pasó por la clínica esta mañana. Los reflejos dan bien, el equilibrio da casi bien. «Casi» es una palabra que uso con cuidado.\n\n{pilotoApellido} dice que está para correr. Todos dicen eso; el que no lo dice es el que me preocupa. El permiso final lo da el delegado médico de la FIA. Lo que necesito saber es si el equipo va a pedir el examen ahora o dentro de dos semanas.'],
      choices: [
        op('ahora', 'Pedir el examen ahora, como quiere {pilotoApellido}', 'Gana {pilotoApellido}, que cuenta los días. Pierde el margen de quien lo cuida.', [relD(6), mor(5, D), pres(3)], az('simulador', 5, 'dudas', 5)),
        op('esperar', 'Esperar las dos semanas', 'Gana la médica. Pierde {pilotoApellido}, que va a ver una carrera por televisión.', [relD(-5), mor(-6, D), fat(-15, D)], 'simulador'),
      ],
    },
    simulador: {
      delayDays: [4, 9], kind: 'report', ...de('tester'), subject: ['Vino al simulador sin avisar'],
      body: ['Apareció a las siete de la mañana y pidió la pista del golpe. Nadie se la había ofrecido. Dio treinta vueltas. En las primeras diez levantaba en la curva donde fue. En las otras veinte, no.\n\nSe bajó, dijo «ya está» y se fue a desayunar. Quería que lo supiera alguien.'],
      effects: [conf(8, D)], next: 'primera',
    },
    dudas: {
      delayDays: [4, 9], kind: 'decision', ...DEPOR, urgent: true, subject: ['Lo que no dijo en el examen'],
      body: ['Pasó el examen. El viernes, en el camión, {pilotoApellido} me pidió que no se lo cuente a nadie y te lo estoy contando: todavía levanta en la curva del golpe. No lo decide. El pie se levanta solo.\n\nSi hablás con la médica, pierdo su confianza y vos también. Si no hablás, a esa curva se llega a 290 y con un pie que opina.'],
      choices: [
        op('medica', 'Contárselo a la médica y que pare', 'Gana tiempo. Pierde la palabra que te dieron.', [relD(-14), mor(-8, D), fat(-20, D)], 'despues', { action: 'standIn' }),
        op('hablar', 'Hablar con {pilotoApellido} y que lo diga por su cuenta', 'Le devolvés la decisión. Puede elegir callarse otra vez.', [relD(4), fat(2, 'manager')], az('despues', 7, 'susto', 3)),
      ],
    },
    susto: {
      delayDays: [3, 8], kind: 'decision', ...voz('telemetry'), urgent: true, end: true, outcome: 'corrió sin estar listo y tuvo suerte', subject: ['Dato: frenó tarde dos veces en el mismo lugar'],
      body: ['Dato: {pilotoApellido} frenó antes que siempre casi toda la carrera y, en dos vueltas, once metros más tarde. En ninguna de las dos quiso pasar a nadie. Fue como si le estuviera discutiendo al cartel de los cien.\n\nTerminó bien. Me quedé mirando el gráfico un rato largo. ¿Se lo mostrás vos o lo borro?'],
      choices: [
        op('mostrar', 'Mostrárselo, a solas', 'El gráfico dice lo que nadie quiso decir.', [relD(-4), conf(-6, D), fat(-20, D), uni(2)]),
        op('guardar', 'Guardarlo y mirar de cerca la próxima', 'Ahora lo saben tres personas.', [pres(5), leak(4)]),
      ],
    },
    despues: {
      delayDays: [8, 14], kind: 'driver', ...PIL, end: true, outcome: 'paró a tiempo y volvió cuando estuvo listo', subject: ['El pie derecho'],
      body: ['Ya no se levanta solo. Con tiempo se va; sin tiempo, quién sabe.\n\nEstuve con bronca dos días. Al tercero alquilé un karting, hice cuarenta veces una curva parecida y se me fue la bronca. No sé si te estoy dando las gracias. Creo que sí.'],
      effects: [relD(10), conf(5, D), mor(4, D)],
    },
    primera: {
      delayDays: [8, 16], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'volvió a la curva donde fue y no levantó', subject: ['El primer viernes de vuelta'],
      body: ['Antes de subir tocó la trompa del auto con dos dedos. Nunca lo había hecho. Los muchachos hicieron como que no vieron.\n\nEn la segunda vuelta pasó a fondo por la curva rápida y se escuchó desde el box. Alguien soltó el aire. Fui yo.'],
      effects: [conf(8, D), fab(4), fans(1.5)],
    },
  },
}, sigue);

const filtrada: StorylineDef = historia({
  id: 'renovacion', title: 'Una cifra en la tapa', cooldownDays: 420, first: 'tapa',
  weight: s => si(mercado(s) && pilotos(s).some(d => d.contract?.until === s.year && !d.nextContract), 2.4), actors: titular((d, s) => d.contract?.until === s.year && !d.nextContract),
  stages: {
    tapa: {
      delayDays: [1, 4], kind: 'press', ...voz('pressChief'), urgent: true, expiresDays: 3, subject: ['Salió la cifra de {pilotoApellido}', 'Tienen el número exacto'],
      body: ['Publicaron lo que pide {pilotoApellido} para renovar. El número. Con decimales. Eso no se adivina: lo vio alguien que tuvo el papel en la mano.\n\nSomos seis los que tuvimos ese papel. Del otro lado son dos: {pilotoApellido} y su representante. {companeroApellido} ya lo leyó, porque me preguntó si era cierto. Con esa cara.'],
      choices: [
        op('confirmar', 'Confirmar que se negocia y no hablar de plata', 'La historia se enfría. La cifra queda dando vueltas.', [pres(1), leak(2)], 'mesa'),
        op('negar', 'Decir que la cifra es falsa', 'Es verdadera. Alguien tiene la foto del papel.', [rep(-1), pres(3)], az('foto', 5, 'mesa', 5)),
        op('apurar', 'Firmar esta semana y tapar la filtración con la firma', 'El apuro lo pagás vos y lo cobra el representante.', [cash(-1.5, 'salDrivers'), relD(8), mor(6, D)], 'companero', { action: 'openNegotiation' }),
      ],
    },
    foto: {
      delayDays: [2, 5], kind: 'press', ...voz('pressChief'), subject: ['Y salió la foto'],
      body: ['Tapa: la foto del papel, con tu desmentida al lado, en letra más grande. Está torcida, sacada desde arriba. Se ve el borde de una taza.\n\nEs una taza nuestra.'],
      effects: [rep(-2), board(-2), pres(4), leak(4)], next: 'mesa',
    },
    mesa: {
      delayDays: [5, 10], kind: 'decision', ...PIL, subject: ['Sobre la filtración'],
      body: ['No fui yo. Le pregunté a mi representante y tardó dos segundos en contestar, que es un montón para él.\n\nTe lo digo claro: hay otro equipo que leyó esa cifra y la subió. No quiero irme. Tampoco quiero ser {g:piloto|el|la} que se entera por una página web de cuánto vale en su casa. ¿Seguimos o no seguimos?'],
      choices: [
        op('seguir', 'Seguir, con la mesa cerrada y sin el representante', 'Gana la charla directa. Pierde un señor que cobra por estar en el medio.', [relD(7), mor(4, D), rep(0.5)], 'companero', { action: 'openNegotiation' }),
        op('plazo', 'Ponerle una fecha: diez días o el asiento sale al mercado', 'Te ordena a vos. A {pilotoApellido} le va a sonar a otra cosa.', [relD(-8), mor(-6, D), pol(1)], 'finPlazo', { action: 'openNegotiation' }),
        op('soltar', 'Decirle que escuche la otra oferta con libertad', 'Es honesto. Puede escuchar bien.', [relD(3), leak(3)], az('finVuelve', 5, 'finMira', 5), { action: 'rumor:true' }),
      ],
    },
    companero: {
      delayDays: [8, 16], kind: 'decision', ...PIL2, subject: ['Ya que estamos hablando de números'],
      body: ['Leí lo que pide {pilotoApellido}. Después abrí mi contrato para ver si me había olvidado un cero.\n\nVoy {companeroPos}.º en el campeonato. No quiero ganar lo mismo. Quiero que la diferencia tenga una explicación que se pueda decir en voz alta.'],
      choices: [
        op('explicar', 'Explicarle la diferencia, con la planilla en la mano', 'La verdad completa. No toda la verdad le va a gustar.', [relD(2, D2), mor(-3, D2)], 'finExplicado'),
        op('subir', 'Mejorarle los premios por resultado', 'Cuesta sólo si rinde.', [cash(-0.8, 'salDrivers'), relD(8, D2), mor(6, D2)], 'finExplicado'),
        op('contrato', 'Recordarle que firmó hace poco y que lo firmado vale', 'Tenés razón. Tener razón no renueva a nadie.', [relD(-9, D2), mor(-7, D2), mates(-6)], 'finContrato'),
      ],
    },
    finPlazo: {
      delayDays: [10, 16], kind: 'staff', ...voz('cabinet'), end: true, outcome: 'el plazo venció y todos miraron el teléfono', subject: ['Diez días'],
      body: ['18:00. Venció el plazo de {pilotoApellido}. A las 17:52 sonó el teléfono y era el representante para pedir dos días más. A las 17:55 llamó {pilotoApellido} para decir que no le hiciera caso al representante.\n\nTe dejé la negociación arriba de todo. La taza de la foto era de Finanzas. Ya tiran el café en vaso de papel.'],
      effects: [leak(-4), relD(2)],
    },
    finVuelve: {
      delayDays: [10, 18], kind: 'driver', ...PIL, end: true, outcome: 'fue a escuchar otra oferta y volvió', subject: ['Fui y volví'],
      body: ['Me mostraron una fábrica linda. Todo nuevo, olor a pintura. Me ofrecieron más plata y me llamaron por el nombre de pila de otro piloto.\n\nQuiero sentarme con vos. Traé la calculadora, pero vení vos.'],
      effects: [relD(12), mor(6, D), uni(2)],
    },
    finMira: {
      delayDays: [10, 18], kind: 'driver', ...PIL, end: true, outcome: 'le dijeron que escuchara otra oferta y escuchó con atención', subject: ['Lo estoy pensando'],
      body: ['Hiciste bien en dejarme escuchar y te lo reconozco. El problema es que escuché.\n\nNo firmé nada. Si me hacés una propuesta, la leo antes que ninguna. Pero ya no es la única que tengo para leer.'],
      effects: [relD(-3), leak(3)],
    },
    finExplicado: {
      delayDays: [10, 18], kind: 'staff', ...voz('cook'), end: true, outcome: 'los dos supieron cuánto ganaba el otro y siguieron almorzando', subject: ['Almorzaron juntos'],
      body: ['{pilotoApellido} y {companeroApellido}, misma mesa, hoy. {^pilotoApellido} pagó el postre. El postre es gratis, pero hizo el gesto de sacar la billetera y el otro lado de la mesa se rió.\n\nNo escuché nada más. Escuché todo, pero no te lo voy a contar.'],
      effects: [mates(8), uni(4)],
    },
    finContrato: {
      delayDays: [12, 20], kind: 'staff', ...voz('telemetry'), end: true, outcome: 'uno firmó, el otro releyó su contrato todas las noches', subject: ['Dato: {companeroApellido} pidió su propio historial'],
      body: ['Dato: {companeroApellido} me pidió todas sus tandas largas de los últimos dos años, en un archivo aparte, con membrete neutro. Le pregunté para qué y me dijo «para tenerlo».\n\nEse archivo se arma cuando uno quiere mostrárselo a alguien.'],
      effects: [leak(4), relD(-4, D2)],
    },
  },
}, siguenLosDos);

const veterano: StorylineDef = historia({
  id: 'veterano', title: 'El número que le falta', cooldownDays: 700, first: 'balcon',
  weight: s => si(temporada(s) && hechas(s) >= 6 && pilotos(s).some(d => edad(s, d) >= 36), 1.8), actors: titular((d, s) => edad(s, d) >= 36),
  stages: {
    balcon: {
      delayDays: [1, 5], kind: 'driver', ...PIL, subject: ['¿Tenés un rato? No es sobre el auto', 'Algo que todavía no le dije a nadie'],
      body: ['Después de {ultimoGp} me quedé en el hotel hasta el lunes a la tarde, que nunca hago. Pensé en cuántas veces más voy a armar esa valija.\n\nTodavía voy rápido. No es eso. Es que antes el jueves a la noche no dormía de ganas, y ahora duermo perfecto. No sé si es madurez o si se terminó. No me digas lo que te conviene. Decime qué ves.'],
      choices: [
        op('quedate', 'Decirle que ves a alguien que todavía hace falta', 'Gana el equipo que lo necesita. Puede perder quien necesitaba permiso para parar.', [relD(6), mor(6, D), conf(3, D)], 'rutina'),
        op('verdad', 'Decirle que en las últimas carreras lo viste lejos', 'Es lo que preguntó. Va a dormir mal esta semana, que quizás sea la idea.', [relD(3), mor(-6, D)], az('fuego', 5, 'decidio', 5)),
        op('tiempo', 'Decirle que no decida en caliente y que lo hablan en el receso', 'No lo empujás a ningún lado. Mientras tanto, corre con la pregunta en la cabeza.', [conf(-3, D), relD(2)], 'rutina'),
      ],
    },
    rutina: {
      delayDays: [16, 28], kind: 'decision', ...DEPOR, subject: ['{pilotoApellido} pidió faltar a dos eventos'],
      body: ['Nunca había pedido nada. Dice que quiere llegar a los circuitos el jueves a la noche y no el miércoles, y dejar los eventos de patrocinio para {companeroApellido} y {reserva}.\n\nEs razonable a esta altura de su carrera. Comercial ya vendió tres de esos eventos con la cara de {pilotoApellido}.'],
      choices: [
        op('liviano', 'Aliviarle el calendario', 'Gana {pilotoApellido}. Pierden los patrocinadores y {companeroApellido}, que hereda la agenda.', [fat(-15, D), fat(8, D2), spon(-5), relD(6), mor(3, D)], 'decidio'),
        op('igual', 'Lo mismo para todos, sin excepciones', 'Gana la regla. Pierde quien empezó a contar los días.', [relD(-6), mor(-5, D), spon(2)], 'decidio'),
      ],
    },
    fuego: {
      delayDays: [10, 18], kind: 'staff', ...de('preparador'), end: true, outcome: 'le dijeron que se lo veía lejos y volvió a no dormir los jueves', subject: ['¿Qué le dijiste?'],
      body: ['Me esperaba en el gimnasio a las seis. A mí me pagan por estar a las seis; a {pilotoApellido}, no. Hicimos cuello, bici y otra vez cuello. No habló hasta el final.\n\nEntonces dijo: «lejos, las pelotas». Supuse que era con vos.'],
      effects: [conf(12, D), mor(8, D), relD(4), fat(5, D)],
    },
    decidio: {
      delayDays: [18, 32], kind: 'decision', ...PIL, subject: ['Ya sé'],
      body: ['Lo pensé bien. Termino el año y paro.\n\nHay dos maneras de hacerlo. Lo anunciamos ahora, y cada carrera que queda es una despedida, con placas y con lágrimas. O no lo sabe nadie hasta el domingo de la última, y corro tranquilo. A vos te toca buscar a quien venga después, así que el secreto te cuesta más que a mí.'],
      choices: [
        op('anunciar', 'Anunciarlo ya', 'Ganan los hinchas y tu búsqueda de reemplazo. Pierde el silencio que pidió.', [fans(3), relD(2), rep(1), spon(3)], 'gira', { action: 'retire' }),
        op('secreto', 'Guardar el secreto hasta el final', 'Gana {pilotoApellido}. Vos negociás el asiento sin poder decir por qué está libre.', [relD(12), mor(6, D), leak(5)], az('callado', 6, 'seSupo', 4)),
        op('unAnio', 'Pedirle un año más', 'Gana el equipo un año. Se lo pedís a alguien que ya se había despedido.', [relD(-3), fat(2, 'manager')], az('finOtroAnio', 4, 'callado', 6)),
      ],
    },
    gira: {
      delayDays: [20, 36], kind: 'press', ...voz('pressChief'), end: true, outcome: 'se despidió carrera por carrera, con placas en todos los idiomas', subject: ['La placa número siete'],
      body: ['{pilotoApellido} ya recibió siete placas, dos espadas y un queso. En {ultimoLugar} un hincha le devolvió una gorra que le había tirado en su primer año.\n\nSi me ves los ojos raros es el chicle. Estos no son los de siempre.'],
      effects: [fans(3), mor(5, D), fat(6, D), uni(2)],
    },
    callado: {
      delayDays: [20, 36], kind: 'driver', ...PIL, end: true, outcome: 'nadie supo que se iba hasta que se bajó del auto', subject: ['Gracias por no decir nada'],
      body: ['Hoy {companeroApellido} me preguntó qué puesta a punto pensaba llevar el año que viene. Le contesté con lujo de detalles. Casi me lo creo yo.\n\nEstoy corriendo como a los veinte. Sin saber que es la última vez, nadie me la arruina.'],
      action: 'retire', effects: [mor(8, D), conf(8, D)],
    },
    seSupo: {
      delayDays: [10, 20], kind: 'press', ...voz('pressChief'), end: true, outcome: 'el secreto duró tres semanas', subject: ['Se supo lo de {pilotoApellido}'],
      body: ['Alguien vio una reserva de vuelo de ida sin vuelta. Así se supo, por una aerolínea. {pilotoApellido} lo confirmó en el corralito, solo, sin mirarme.\n\nNo está enojado con vos. Dijo «era demasiado lindo». Yo tenía escrito un comunicado hermoso.'],
      action: 'retire', effects: [mor(-4, D), pres(3), fans(2), leak(-3)],
    },
    finOtroAnio: {
      delayDays: [8, 14], kind: 'driver', ...PIL, end: true, outcome: 'aceptó un año más con una condición', subject: ['Uno más. Uno.'],
      body: ['Está bien. Uno. Con una condición: el día que me veas levantar donde no se levanta, me lo decís vos, en la cara, esa misma noche. No una planilla, no el ingeniero. Vos.\n\nSi me lo prometés, buscamos el papel.'],
      effects: [relD(9), mor(4, D)],
    },
  },
}, sigue);

const inversor: StorylineDef = {
  id: 'hijo-inversor', title: 'El hijo del señor Quintela', cooldownDays: 900, first: 'almuerzo',
  weight: s => si(temporada(s) && hechas(s) >= 2, caja(s) < 25 ? 2.2 : caja(s) < 60 ? 1 : 0.4), actors: titular(),
  stages: {
    almuerzo: {
      delayDays: [1, 5], kind: 'decision', ...de('finanzas'), subject: ['Un inversor con un hijo rápido', 'Quintela quiere entrar. Con el hijo.'],
      body: ['Evaristo Quintela hizo su plata con puertos y quiere poner 18 millones en {equipo}. Sin votos en el directorio, sin logos raros. Los números cierran, los revisé dos veces.\n\nTiene un hijo, Lucio, 23 años, décimo en la F2 el año pasado. «No es una condición», me dijo. Lo dijo tres veces, y a la tercera ya era una condición.'],
      choices: [
        op('reserva', 'Ofrecerle a Lucio el puesto de reserva', 'Entra la plata. Tu reserva actual se entera por la credencial.', [cash(9, 'other_in'), rep(-1), fab(-2)], 'debut', { action: 'payDriver:Lucio_Quintela' }),
        op('prueba', 'Que haga una prueba con un auto viejo y decide el cronómetro', 'Limpio para todos. Al padre no le gusta que lo midan.', [cash(-0.3, 'development')], 'cronometro'),
        op('no', 'Agradecer la plata y rechazar el combo', 'Nadie te va a discutir el asiento. Graciela te va a discutir los 18 millones.', [rep(1.5), board(-3), fab(3)], 'finNo'),
      ],
    },
    cronometro: {
      delayDays: [8, 14], kind: 'report', ...voz('telemetry'), subject: ['Dato: es mejor de lo que esperábamos'],
      body: ['Dato: Lucio Quintela quedó a ocho décimas de la referencia que dejó {piloto} con el mismo auto. Yo había apostado segundo y medio. Perdí un almuerzo.\n\nDato dos: no pidió excusas, no rompió nada y preguntó cosas buenas. El padre miró todo desde el vidrio. Lucio no miró el vidrio ni una vez.'],
      next: 'segundaVuelta',
    },
    segundaVuelta: {
      delayDays: [3, 7], kind: 'decision', from: 'Lucio Quintela', fromRole: 'Piloto', subject: ['Le pido algo que mi padre no sabe'],
      body: ['Sé por qué me hicieron la prueba. Le agradezco que me la hayan hecho igual.\n\nSi me da un puesto, quisiera que sea sin la plata de mi viejo. Reserva, simulador, lo que haya. Si me lo da por los 18 millones, nunca voy a saber nada. Y usted tampoco.'],
      choices: [
        op('sinPlata', 'Contratarlo sin la inversión', 'Gana Lucio. Pierde la caja, y el directorio va a preguntar qué fumaste.', [board(-4), rep(2), fab(4), cash(-0.2, 'salDrivers')], 'finLucio', { action: 'payDriver:Lucio_Quintela' }),
        op('conPlata', 'Contratarlo con la inversión y no ocultárselo', 'Gana la caja. Lucio lo va a entender, que es lo que más pesa.', [cash(9, 'other_in'), rep(-1)], 'debut', { action: 'payDriver:Lucio_Quintela' }),
        op('ninguno', 'Ninguna de las dos cosas', 'Limpio y triste.', [rep(0.5), board(-2)], 'finNo'),
      ],
    },
    debut: {
      delayDays: [22, 36], kind: 'decision', ...voz('cabinet'), subject: ['Quintela padre pide una práctica para su hijo'],
      body: ['10:30. Quintela llamó por la segunda cuota: 9 millones. Preguntó, de paso, si Lucio podría hacer una práctica libre en {proximoLugar}. Es un puerto importante para él.\n\nSería en el auto de {pilotoApellido}. El reglamento te obliga a dar prácticas a novatos, así que papel hay. Lo que no hay es forma de que parezca casualidad.'],
      choices: [
        op('dar', 'Darle la práctica', 'Entra la cuota. {pilotoApellido} pierde una hora de pista donde menos le sobra.', [cash(9, 'other_in'), relD(-6), mor(-5, D), conf(-3, D)], az('finBien', 5, 'finMuro', 5)),
        op('otra', 'Ofrecerle otra fecha, elegida por el equipo', 'La cuota llega recortada y con mala cara.', [cash(5, 'other_in'), relD(3), rep(1)], 'finBien'),
        op('cortar', 'Decirle que las prácticas no se compran', 'Se queda con la plata. Vos te quedás con la frase.', [relD(6), fab(4), board(-3), rep(1)], 'finCorte'),
      ],
    },
    finBien: {
      delayDays: [10, 18], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'el hijo del inversor hizo su trabajo y devolvió el auto entero', subject: ['El chico Quintela'],
      body: ['Hizo lo que le pidieron, en el orden que se lo pidieron, y devolvió el auto como estaba. Después se quedó a barrer.\n\nLos muchachos le habían preparado un apodo. Lo guardaron.'],
      effects: [fab(2), uni(2)],
    },
    finMuro: {
      delayDays: [10, 18], kind: 'decision', ...voz('chiefMechanic'), urgent: true, end: true, outcome: 'el puerto importante terminó contra un muro', subject: ['Lo puso contra el muro'],
      body: ['Vuelta nueve. Quiso impresionar al padre y pisó la línea blanca. Trompa, suspensión y piso del auto de {pilotoApellido}, que largó la clasificación con piezas viejas.\n\nEl chico está sentado atrás del camión y no quiere entrar. El padre está en el salón vip explicándole a un ministro que el auto tenía un problema.'],
      choices: [
        op('chico', 'Ir a buscar al chico primero', 'Alguien tiene que sentarse atrás de ese camión.', [cash(-1.1, 'crash'), fab(3), relD(-3), uni(3)]),
        op('padre', 'Ir a corregir al padre delante del ministro', 'Gana la verdad. Pierden los puertos.', [cash(-1.1, 'crash'), rep(2), board(-3), relD(4)]),
      ],
    },
    finNo: {
      delayDays: [24, 40], kind: 'press', ...voz('pressChief'), end: true, outcome: 'rechazaron 18 millones y un apellido', subject: ['Quintela apareció en otro garaje'],
      body: ['Foto de tapa: Quintela padre y Quintela hijo con la campera de otro equipo. Sonríe uno solo.\n\nMe preguntaron si nos arrepentimos. Dije que no. Graciela estaba al lado y tosió.'],
      effects: [rep(0.5)],
    },
    finLucio: {
      delayDays: [26, 44], kind: 'staff', ...de('simulacion'), end: true, outcome: 'contrataron al hijo sin la plata del padre', subject: ['Informe sobre Quintela'],
      body: ['Lleva un mes en el simulador, diez horas por día. Encontró que nuestro modelo de freno trasero estaba corrido un tres por ciento. Lo encontró porque lo sentía raro y no se calló.\n\nEl padre no llamó más. Lucio dice que en la casa se cena en silencio, y que igual va a cenar.'],
      effects: [dev(4), fab(3), rep(1)],
    },
    finCorte: {
      delayDays: [16, 28], kind: 'staff', ...de('finanzas'), end: true, outcome: 'la segunda cuota no llegó nunca', subject: ['La cuota que falta'],
      body: ['Quintela retiró la segunda cuota y no pidió la primera, que es de caballero o de abogado, todavía no sé.\n\nTuve que correr dos pagos a proveedores. Salió. Igual te dejo la planilla: la frase nos costó nueve millones. Era una buena frase.'],
      effects: [fab(1)],
    },
  },
};

const enCasa: StorylineDef = historia({
  id: 'en-casa', title: 'Ochenta entradas', cooldownDays: 330, first: 'entradas',
  weight: s => { const r = s.season.rounds.find(x => x.status === 'future'); return si(!!r && daysOk(s, 10, 32) && pilotos(s).some(d => d.nat === r.nat), 5); },
  actors: titular((d, s) => d.nat === s.season.rounds.find(x => x.status === 'future')?.nat),
  stages: {
    entradas: {
      delayDays: [0, 2], kind: 'decision', ...voz('cabinet'), subject: ['{pilotoApellido} corre en casa y pidió ochenta entradas', 'La semana de {pilotoApellido} en {proximoLugar}'],
      body: ['9:20. Se viene el {gp}, la carrera de {pilotoApellido}. Pidió ochenta entradas. Tenemos veinte. También tiene pedidos: dos patrocinadores, un acto con el alcalde, un helado con su cara, su escuela primaria y un canal que lo quiere filmar desayunando.\n\nSi dice que sí a todo, el viernes no se acuerda de cómo se frena. Si decís que no vos, el malo sos vos, que para eso estás.'],
      choices: [
        op('burbuja', 'Armarle una burbuja: sólo la escuela, y a dormir', 'Gana el descanso. Pierden Comercial y ochenta invitados.', [fat(-8, D), spon(-4), fans(-0.5), conf(3, D)], 'viernes'),
        op('todo', 'Que lo disfrute: se corre en casa una vez por año', 'Ganan todos los que quieren verlo. El que tiene que manejar es uno.', [fat(12, D), fans(3), spon(6), mor(6, D)], 'viernes'),
        op('elija', 'Que elija tres cosas', 'Va a elegir a los que quiere. No siempre se descansa.', [relD(4), mor(3, D), fat(3, D)], 'viernes'),
      ],
    },
    viernes: {
      delayDays: [6, 11], kind: 'staff', ...voz('cook'), when: s => s.season.rounds.some(r => r.status !== 'done'), subject: ['Una visita en la cocina'],
      body: ['Se apareció el mecánico que le armaba el karting a {pilotoApellido}, un señor con las manos como palas. Entró a mi cocina, probó la salsa y le agregó algo. No me lo consultó. Está mejor.\n\n{pilotoApellido} no lo vio hasta que terminó de comer. Se le fue el color de la cara y le volvió todo junto. Yo creo que hoy sale rápido.'],
      effects: [mor(4, D)], next: 'cierre',
    },
    cierre: {
      delayDays: [9, 16], kind: 'driver', ...PIL, end: true, outcome: 'corrió en casa y se llevó la llave de la ciudad', subject: ['Cuando se vació'],
      body: ['El lunes a la mañana volví al circuito caminando. Quedaban vasos, una bandera y un señor que barría y me pidió que levantara los pies.\n\nMe dieron la llave de la ciudad: la valija pesa más que a la ida. Resultado: {pilotoUltima}. El año que viene, menos entradas.'],
      effects: [relD(4), fat(-5, D)],
    },
  },
}, sigue);

const testerS: StorylineDef = {
  id: 'tester', title: 'El que maneja de noche', cooldownDays: 800, first: 'nota',
  weight: s => si(temporada(s) && hechas(s) >= 3 && faltan(s) >= 6, 0.7), actors: titular(),
  stages: {
    nota: {
      delayDays: [1, 5], kind: 'staff', ...de('simulacion'), subject: ['De quién fue la vuelta de {ultimoLugar}'],
      body: ['La puesta a punto que usó {pilotoApellido} el sábado en {ultimoLugar} no salió de la reunión. La armó Mirko Palacios en el simulador entre las dos y las cinco de la mañana, y dejó una hoja en el escritorio de los ingenieros.\n\nEn la conferencia {pilotoApellido} agradeció «al simulador». Mirko estaba mirando. Dijo «de nada» en voz baja y se fue a dormir.'],
      choices: [
        op('nombrar', 'Nombrarlo en la próxima conferencia', 'Gana Mirko. A {pilotoApellido} le va a quedar cara de haberlo olvidado.', [rep(1), fab(4), relD(-2)], 'pedido'),
        op('piloto', 'Decirle a {pilotoApellido} que vaya a saludarlo', 'Sale natural o sale horrible.', [relD(1)], 'pedido'),
        op('sueldo', 'Un premio en plata, sin hacer ruido', 'Útil. No era lo que le faltaba.', [cash(-0.05, 'salStaff')], 'pedido'),
      ],
    },
    pedido: {
      delayDays: [14, 24], kind: 'decision', ...de('tester'), subject: ['Una pregunta que me aguanté cuatro años'],
      body: ['Tengo 34 años. Gané lo que había que ganar y se me terminó la plata un invierno, en la F2. Desde entonces di unas 41.000 vueltas en el simulador de {equipo} y ninguna en el auto.\n\nHay prácticas libres que tenés que darle a un novato. Por reglamento yo sigo siendo un novato, aunque dé risa. No quiero un contrato. Quiero una hora.'],
      choices: [
        op('hora', 'Darle la hora', 'Gana Mirko. Pierde un juvenil de la academia, que también esperaba ese día.', [fab(6), rep(1), cash(-0.15, 'other_out')], 'laHora'),
        op('viejo', 'Ofrecerle un día con un auto de hace dos años', 'Es un auto de verdad. No es el auto.', [cash(-0.35, 'other_out'), fab(3)], 'finViejo'),
        op('no', 'Decirle que no y decirle por qué', 'Las prácticas son para quien puede correr mañana. Es cierto y duele igual.', [fab(-3)], 'finNo'),
      ],
    },
    laHora: {
      delayDays: [10, 20], kind: 'staff', ...voz('chiefMechanic'), subject: ['Cincuenta y ocho minutos'],
      body: ['Se subió como si el auto fuera de vidrio. A la cuarta vuelta ya no. Hizo todo el plan, ni un kilo de goma de más, y cuando bajó dijo que en la 11 el auto se mueve distinto que en su pantalla.\n\nSe quedó sentado en la butaca cuatro minutos con el motor apagado. Nadie lo apuró. Nos sobraban dos minutos y se los dimos.'],
      effects: [dev(3), uni(4)], next: 'finHora',
    },
    finHora: {
      delayDays: [14, 24], kind: 'report', ...de('simulacion'), end: true, outcome: 'manejó una hora de verdad y arregló cuatro años de simulador', subject: ['La curva 11'],
      body: ['Mirko corrigió el modelo con lo que sintió en esa hora. Seis parámetros. Desde entonces la diferencia entre simulador y pista bajó a la mitad.\n\nTiene la credencial de ese día pegada en el borde de la pantalla. Dice «piloto». Las otras decían «visita».'],
      effects: [dev(6), fab(3)],
    },
    finViejo: {
      delayDays: [16, 28], kind: 'staff', ...de('tester'), end: true, outcome: 'le dieron un auto viejo y lo manejó como si fuera nuevo', subject: ['El auto de hace dos años'],
      body: ['Ya sé que no era el auto. Igual gracias.\n\nHacía frío, no había nadie en las tribunas y en la recta larga grité adentro del casco. Se grabó en la radio. Los muchachos me lo pusieron de tono de llamada.'],
      effects: [fab(4), dev(2)],
    },
    finNo: {
      delayDays: [20, 34], kind: 'staff', ...voz('telemetry'), end: true, outcome: 'el que manejaba de noche dejó de quedarse', subject: ['Dato: anoche el simulador estuvo apagado'],
      body: ['Dato: es la primera vez en cuatro años que no hubo vueltas entre las dos y las cinco. Mirko cumple su horario. Llega a las nueve, se va a las seis.\n\nNo dijo nada y no va a decir nada. El sábado {pilotoApellido} preguntó dónde estaba la hoja.'],
      effects: [dev(-3), conf(-3, D)],
    },
  },
};

const rachaNegra: StorylineDef = {
  id: 'racha-negra', title: 'La silla que nadie usa', cooldownDays: 380, first: 'silla',
  weight: s => si(temporada(s) && sequia(s) >= 3 && player(s).board.targetPos <= 9, sequia(s) >= 5 ? 4 : 2.4), actors: titular(),
  stages: {
    silla: {
      delayDays: [1, 3], kind: 'staff', ...voz('cook'), subject: ['Nadie se sienta en la tercera silla', 'Lo de la silla'],
      body: ['En la mesa larga hay una silla en la que no se sienta nadie desde {ultimoGp}. Dicen que el último que se sentó ahí fue el de los frenos, y ya sabés lo que pasó con los frenos.\n\nPrimero me reí. Hoy vino un gerente de afuera, se fue a sentar y once personas gritaron al mismo tiempo. ¿La saco o la dejo?'],
      choices: [
        op('sentarse', 'Sentarte vos en la silla, con todos mirando', 'Si el domingo sale bien, se terminó la racha. Si sale mal, la racha tiene tu cara.', [fab(3), uni(2)], az('prueba', 1)),
        op('dejar', 'Dejar la silla: cada uno se defiende como puede', 'No le hace mal a nadie. Tampoco es ingeniería.', [fab(1)], 'amuletos'),
        op('sacar', 'Sacarla y recordar que somos ingenieros', 'Tenés razón. Van a encontrar otra silla.', [fab(-3)], 'amuletos'),
      ],
    },
    amuletos: {
      delayDays: [8, 14], kind: 'decision', ...DEPOR, subject: ['El box parece una santería'],
      body: ['Conté: una herradura en la valija de las pistolas, tres medias dadas vuelta, un ingeniero que no se afeita y una estampita pegada abajo del asiento de {pilotoApellido}. La estampita pesa dos gramos. {pilotoApellido} pidió que no la saquen.\n\nNo me preocupa la estampita. Me preocupa que nadie esté discutiendo por qué perdemos.'],
      choices: [
        op('reunion', 'Juntar a todos y hablar una hora sin gráficos', 'Va a salir cada cosa. Alguna sirve.', [fat(3, 'manager'), uni(6), pres(-4)], 'prueba', { action: 'spendHours:1' }),
        op('tecnica', 'Poner una lista de las diez causas reales en la pared', 'Le devuelve la cabeza a la gente. La estampita queda en el puesto once.', [dev(3), pres(-2)], 'prueba'),
      ],
    },
    prueba: {
      delayDays: [9, 18], kind: 'staff', ...voz('telemetry'), subject: ['Dato sobre la mala suerte'],
      body: ['Dato: revisé la racha entera. De los puntos perdidos, un tercio fue mala suerte de verdad: autos de seguridad, un pinchazo, la lluvia. Los otros dos tercios tienen nombre y número de pieza.\n\nHice dos listas. La de la mala suerte la pegué en la silla.'],
      next: 'medio',
    },
    medio: {
      delayDays: [1, 3], when: s => sequia(s) < 3, elseStage: 'finSigue', kind: 'staff', ...voz('cook'), end: true, outcome: 'la racha se cortó y tres personas se atribuyeron el mérito', subject: ['Se cortó'],
      body: ['Puntos en {ultimoLugar}. Hoy la tercera silla la ocuparon por turnos, cinco minutos cada uno, como si fuera una atracción de feria.\n\nEl de la barba se afeitó. No lo reconoció nadie y casi no lo dejan entrar.'],
      effects: [fab(6), uni(5), pres(-6)],
    },
    finSigue: {
      delayDays: [2, 6], kind: 'decision', ...PIL, end: true, outcome: 'la racha siguió, pero dejaron de hablar de la silla', subject: ['No es la suerte'],
      body: ['Van {puntos} {puntos#punto|puntos} en el año. Saqué la estampita. Me la había dado un mecánico de mi primer equipo y no quiero que tenga la culpa.\n\nNecesito escuchar que hay un plan, aunque sea malo. Con un plan malo me puedo enojar. Con la mala suerte no.'],
      choices: [
        op('plan', 'Contarle el plan real, con fechas y con dudas', 'Gana {pilotoApellido}. Lo que le digas te lo va a recordar.', [relD(8), conf(5, D), mor(3, D)]),
        op('animo', 'Decirle que ya va a cambiar', 'Es lo que se dice.', [mor(-4, D), relD(-3)]),
      ],
    },
  },
};

const juvenilTentado: StorylineDef = historia({
  id: 'juvenil-tentado', title: 'La campera de otro color', cooldownDays: 420, first: 'padre',
  weight: s => si(academia(s).some(d => d.potential >= 74), entreAnio(s) ? 1.8 : 0.7), actors: junto(juvenil(d => d.potential >= 74), rival()),
  stages: {
    padre: {
      delayDays: [1, 5], kind: 'academy', ...ACAD, subject: ['El representante de {pilotoApellido} pidió una reunión', '{rival} anda cerca de {pilotoApellido}'],
      body: ['Vino el representante de {pilotoApellido} con una carpeta. En la carpeta hay una propuesta de {rival}: presupuesto completo, simulador, y la promesa de un asiento «en un horizonte razonable». Preguntó cuál es nuestro horizonte.\n\nLe dije que se lo ibas a contestar vos. Hace rato que pide una respuesta clara, así que cuando pregunta por el horizonte, pregunta en serio.'],
      choices: [
        op('fp1', 'Ofrecerle una práctica libre este año', 'Concreto y con fecha. Alguno de tus titulares pierde una hora.', [cash(-0.15, 'academy'), relD(8)], 'debut', { action: 'rookieFP1' }),
        op('honesto', 'Decirle la verdad: hoy no hay lugar y no sabés cuándo', 'Ganás la confianza de los dos. Con la confianza no se pagan ruedas.', [relD(4), rep(0.5)], az('seQueda', 5, 'seVa', 5)),
        op('promesa', 'Prometerle un asiento de aquí a dos años', 'Hoy gana todo el mundo. La cuenta te llega dentro de dos años.', [relD(10), mor(8, D)], 'debut', { action: 'promise:seat' }),
      ],
    },
    debut: {
      delayDays: [20, 34], kind: 'driver', ...PIL, subject: ['La hoja'],
      body: ['Me mandaron la planilla de lo que tengo que aprender para subirme al auto. Son once páginas y el volante tiene más botones que piezas mi primer karting.\n\n{rival} me volvió a escribir. Les dije que estoy ocupad{g:piloto|o|a}. En mi entorno me preguntaron tres veces si estaba segur{g:piloto|o|a}. Decime que hago bien.'],
      choices: [
        op('bien', 'Decirle que hace bien', 'Lo va a repetir en cada entrevista. Queda a tu nombre.', [relD(6), mor(6, D)], 'finDebut'),
        op('suya', 'Decirle que esa decisión es suya y no tuya', 'Es la respuesta justa. A los veinte años suena a frialdad.', [relD(-1), conf(4, D)], 'finDebut'),
      ],
    },
    seQueda: {
      delayDays: [5, 10], kind: 'academy', ...ACAD, end: true, outcome: 'se quedó porque fueron los únicos que no prometieron nada', subject: ['Se queda'],
      body: ['Me llamó el representante. Dijo que en catorce años de golpear puertas fuiste la primera persona que le contestó «no sé».\n\nPidió una copia de la planilla de entrenamiento y una bolsa de gomas usadas para una escuela de karting.'],
      effects: [relD(10), mor(6, D), rep(1)],
    },
    seVa: {
      delayDays: [5, 10], kind: 'driver', ...PIL, end: true, outcome: 'el juvenil se fue con otra campera', subject: ['Me voy con {rival}'],
      body: ['Quería decírselo yo antes de que salga la foto. Con {rival} tengo dos años pagos y acá tengo a la gente que me enseñó a frenar.\n\nNo quería pasar otro año sin saber dónde corro. Espero que lo entienda. La campera se la dejé lavada a la recepcionista.'],
      action: 'juniorLeaves', effects: [fab(-2), relT(-3)],
    },
    finDebut: {
      delayDays: [16, 28], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'el juvenil se quedó y pidió guardar los guantes', subject: ['El asiento más chico'],
      body: ['Le hicimos el molde del asiento a {pilotoApellido}. Se quedó quiet{g:piloto|o|a} cuarenta minutos dentro de la espuma, sin respirar casi. Le dijimos que podía respirar.\n\nPidió quedarse los guantes. Se los quedó. El molde está en la estantería, con cinta y con el nombre.'],
      effects: [relD(5), conf(4, D), fab(2)],
    },
  },
}, (s, a) => !!a.driver && player(s).academy.includes(a.driver));
function entreAnio(s: Parameters<typeof puntos>[0]): boolean { return faltan(s) <= 14 && faltan(s) >= 2; }

export const PILOTOS: StorylineDef[] = [vuelta, filtrada, veterano, inversor, enCasa, testerS, rachaNegra, juvenilTentado];
