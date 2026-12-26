/** Historias de oficina: dueños, plata, política, prensa y tu propio puesto. */
import { COMER, DIRECT, REX, de, voz } from '../cast';
import { antiguedad, contraMeta, crisis, daysOk, directorio, entre, faltan, hechas, historia, mercado, nadie, patrocinador, player, rival, rivalMejor, si, siguenLosDos, temporada, titular, topeLibre, vaPorRuta } from '../cond';
import { D, P, az, board, cash, conf, dev, fab, fans, fat, fia, leak, mates, mor, op, pol, pres, relD, relT, rep, spon, uni } from '../fx';
import type { StorylineDef } from '../types';

const logo: StorylineDef = {
  id: 'logo-incomodo', title: 'Lo que tapa una calcomanía', cooldownDays: 700, first: 'nota',
  weight: s => si(temporada(s) && hechas(s) >= 2 && faltan(s) >= 4 && player(s).finance.deals.length >= 3, 0.8), actors: patrocinador(),
  stages: {
    nota: {
      delayDays: [1, 5], kind: 'press', ...voz('pressChief'), subject: ['Investigación sobre {patrocinador}', 'Mañana sale algo sobre {patrocinador}'],
      body: ['Mañana un diario publica cuatro páginas sobre {patrocinador}: vertidos en un río, informes internos que lo sabían y un pueblo que toma agua embotellada desde hace dos años. Me mandaron el texto para pedir comentario. Está bien hecho. Ojalá estuviera mal hecho.\n\nEn la foto de apertura no hay un río. Está nuestro auto, con el logo.\n\nTienen hasta las ocho de la noche para recibir una frase nuestra.'],
      choices: [
        op('esperar', '«Nos preocupa y pedimos explicaciones a la empresa»', 'Es cierto, no compromete a nadie y se nota.', [pres(2), spon(-3, P)], 'pilotos'),
        op('respaldar', '«{patrocinador} es un socio de años y confiamos en ellos»', 'La marca lo va a agradecer. Si las cuatro páginas son ciertas, la frase queda.', [spon(10, P), rep(-2), fans(-1.5), fab(-2)], 'pilotos'),
        op('suspender', 'Tapar el logo hasta que haya una respuesta', 'El contrato permite que reclamen. En la fábrica vas a escuchar aplausos.', [spon(-18, P), cash(-1.2, 'sponsor'), rep(2), fab(4)], 'reclamo'),
      ],
    },
    pilotos: {
      delayDays: [5, 10], kind: 'decision', ...COMER, subject: ['{piloto1Apellido} no quiere hacer el aviso'],
      body: ['Teníamos rodaje con {patrocinador} el martes: {piloto1Apellido} y {piloto2Apellido}, un vaso de agua cada uno y una sonrisa. Sí, un vaso de agua. El guion es de antes.\n\n{^piloto1Apellido} leyó la nota y dijo que no lo hace. {^piloto2Apellido} dijo que lo hace, porque firmó. El director del aviso ya alquiló la cocina.'],
      choices: [
        op('cancelar', 'Cancelar el rodaje para los dos', 'Nadie queda señalado. La marca paga la cocina y te pasa la factura.', [cash(-0.3, 'sponsor'), spon(-8, P), mor(2, 'both')], 'reunion'),
        op('contrato', 'Los contratos se cumplen: van los dos', 'Gana Comercial. Alguien va a sonreír sin ganas en televisión.', [spon(5, P), mor(-6, 'both'), rep(-1)], 'reunion'),
        op('uno', 'Que vaya sólo quien quiera', 'Cada cual con su conciencia. La foto con uno solo cuenta la historia completa.', [mates(-4), spon(-3, P)], 'reunion'),
      ],
    },
    reclamo: {
      delayDays: [4, 8], kind: 'decision', ...de('legales'), subject: ['Carta documento de {patrocinador}'],
      body: ['Llegó a las nueve, con membrete y sin saludo. Reclaman 4 millones por incumplimiento de exposición. La cláusula existe, la negociamos nosotros, está en la página 31.\n\nTambién existe la 34, que habla de conducta reputacional. Con la 34 podemos discutir un año. Un juez de comercio no lee diarios: lee la página 31.'],
      choices: [
        op('acordar', 'Volver a poner el logo a cambio de que retiren la demanda', 'Se termina el problema legal. El otro, no.', [spon(8, P), rep(-2), fab(-5)], 'reunion'),
        op('pelear', 'Pelearlo con la página 34', 'Honorarios, un año de cartas y la conciencia en su lugar.', [cash(-0.8, 'other_out'), rep(1), uni(3)], 'reunion'),
      ],
    },
    reunion: {
      delayDays: [10, 18], kind: 'decision', from: 'Harald Voss', fromRole: 'Presidencia de {patrocinador}', end: true, outcome: 'hubo que elegir entre un contrato y una foto', subject: ['Le escribo yo y no mis abogados'],
      body: ['Leí la nota el mismo día que ustedes. Pregunté puertas adentro y sí, había informes. Eché a quien los guardó. Vamos a pagar la planta de tratamiento; tarda dos años.\n\nNo le pido que nos defienda. Le pido que no nos borre: el contrato con {equipo} es lo único que mi gente mira con orgullo este año. Si usted se va, se van seis más atrás.\n\nLo que decida, dígamelo a mí.'],
      choices: [
        op('romper', 'Terminar el contrato', 'Gana el equipo que no quería ese logo. Pierde Finanzas y, quizás, la planta de tratamiento.', [rep(2), fab(4), fans(1.5), board(-4)], null, { action: 'dropSponsor' }),
        op('condicion', 'Seguir, con el logo reemplazado por el nombre del pueblo hasta que funcione la planta', 'Una idea rara que a nadie le gusta del todo. Voss puede aceptarla.', [spon(6, P), rep(2.5), fans(2), cash(-0.5, 'sponsor')]),
        op('seguir', 'Seguir como estaba', 'Gana la caja. La pregunta va a volver en cada conferencia.', [spon(12, P), rep(-1.5), pres(3), fab(-3)]),
      ],
    },
  },
};

const enVenta: StorylineDef = {
  id: 'gente-de-traje', title: 'Gente de traje contando sillas', cooldownDays: 500, first: 'visita',
  weight: s => (s.flags[`biz.sale.${s.playerTeam}`] ? 6 : 0), actors: nadie,
  stages: {
    visita: {
      delayDays: [1, 4], kind: 'staff', ...voz('cook'), subject: ['Vinieron a contar las sillas', 'Once cafés y nadie dijo su nombre'],
      body: ['Hoy comieron once personas de traje que nadie presentó. Uno contó las mesas. Otro me preguntó cuánto cuesta un plato y cuánto costaría «en un modelo tercerizado».\n\nLes di postre igual. Cuando se fueron, los de Producción se me quedaron parados delante de la barra. Todos querían saber lo mismo y ninguno lo preguntó.'],
      choices: [
        op('reunir', 'Juntar a la fábrica y contar que hay conversaciones', 'La gente te lo agradece. {dueno} te pidió silencio.', [fab(5), uni(5), board(-5), leak(4)], 'preguntas', { action: 'spendHours:1' }),
        op('callar', 'No confirmar nada, como te pidieron', 'Cumplís con arriba. Abajo se va a completar con imaginación.', [fab(-7), leak(7), board(2)], 'preguntas'),
        op('jefes', 'Contárselo sólo a los jefes de área', 'Veinte personas con un secreto. Hacé la cuenta.', [fab(-2), leak(5)], 'preguntas'),
      ],
    },
    preguntas: {
      delayDays: [6, 12], kind: 'decision', ...de('personal'), subject: ['Tengo tres renuncias arriba de la mesa'],
      body: ['Las tres dicen lo mismo con otras palabras: «no quiero ser el último en enterarme». Una es de alguien que está pagando una casa en {sede} y consiguió un trabajo aburrido y seguro.\n\nPodemos ofrecer un bono por quedarse hasta que se aclare. Son 900.000 dólares para la gente que no podemos perder. O puedo hablar con cada uno, que es gratis y a veces alcanza.'],
      choices: [
        op('bono', 'Pagar el bono de permanencia', 'Se quedan los que figuran en la lista. Alguien va a ver la lista.', [cash(-0.9, 'salEngineers'), fab(3), uni(-3)], 'informe'),
        op('hablar', 'Hablar vos con los tres', 'Tres charlas de una hora. No podés prometer nada y se lo vas a tener que decir.', [fat(6, 'manager'), fab(3)], az('informe', 1)),
        op('ir', 'Dejarlos ir', 'Hay un ahorro. También hay tres sillas menos para contar.', [fab(-4), dev(-3), cash(0.2, 'salEngineers')], 'informe'),
      ],
    },
    informe: {
      delayDays: [10, 18], kind: 'decision', from: 'Priscila Vanterpool', fromRole: 'Consultora de la operación', subject: ['Necesito veinte minutos y su sinceridad'],
      body: ['Preparo el informe para quienes evalúan comprar {equipo}. Voy a escribir que la fábrica está bien, que el auto está como está y que la gente está asustada.\n\nMe falta un capítulo: «qué haría falta para ganar». Todos los jefes de equipo me contestan plata. Me interesaría una respuesta distinta, si la tiene. Y si es plata, el número.'],
      choices: [
        op('numero', 'Darle el número real, aunque asuste al comprador', 'Si compran, compran sabiendo. Si se van, fue por tu número.', [board(-3), rep(1.5)], 'finSinceridad'),
        op('lindo', 'Presentar el equipo a cinco minutos de ganar', 'La operación avanza más fácil. Alguien va a guardar el papel.', [board(4), pres(6)], 'finPromesa'),
        op('gente', 'Hablarle de la gente y no de la plata', 'Es una respuesta distinta. Puede quedar en un cajón.', [fab(4), rep(1)], 'finSinceridad'),
      ],
    },
    finSinceridad: {
      delayDays: [12, 24], kind: 'staff', ...voz('cabinet'), end: true, outcome: 'contaron las sillas y después preguntaron por la gente', subject: ['El informe, página 14'],
      body: ['9:40. Me llegó el informe de Vanterpool por una vía que no te voy a decir. En la página 14 escribió: «El responsable del equipo contestó sin adornos. Conviene conservarlo o conviene temerle».\n\nLo archivé. Archivé dos copias.'],
      effects: [rep(1.5), board(2)],
    },
    finPromesa: {
      delayDays: [12, 24], kind: 'board', ...DIRECT, end: true, outcome: 'le vendieron al comprador un equipo que todavía no existe', subject: ['Sobre su presentación a los consultores'],
      body: ['El informe entregado a los interesados consigna que el equipo está «a un ciclo corto de desarrollo» de pelear victorias. La frase figura entre comillas y con su nombre.\n\nTomamos nota y la incorporamos a los objetivos.'],
      effects: [board(-1), pres(5)],
    },
  },
};

const tope: StorylineDef = {
  id: 'un-millon-cuatro', title: 'Un millón cuatrocientos', cooldownDays: 380, first: 'planilla',
  weight: s => si(entre(s, 5, 10) && hechas(s) >= 5 && antiguedad(s) >= 8, topeLibre(s) < player(s).finance.capLimitM * 0.12 ? 2.5 : topeLibre(s) < player(s).finance.capLimitM * 0.3 ? 0.9 : 0.2), actors: nadie,
  stages: {
    planilla: {
      delayDays: [1, 4], kind: 'decision', ...de('finanzas'), subject: ['Una factura que puede ir en dos columnas', 'El simulador del museo'],
      body: ['En marzo compramos horas de cálculo por 1,4 millones. Las cargué como «actividades de patrimonio», porque el pedido decía que eran para el auto histórico que mostramos en eventos. Lo de patrimonio queda afuera del tope.\n\nAyer pedí el detalle. Una parte fue para el auto histórico. La otra, bastante más grande, fue para el auto {anio}. No me mintió nadie: preguntaron si había presupuesto y yo dije que sí.\n\nSi la muevo de columna, el margen del tope casi desaparece. Si la dejo, está mal.'],
      choices: [
        op('mover', 'Moverla adentro del tope hoy mismo', 'La planilla queda limpia y el resto del año, flaco.', [dev(-5), fab(-2), fia(1)], 'recorte'),
        op('consultar', 'Pedirle una interpretación escrita a la FIA', 'Una respuesta por escrito vale oro. La pregunta por escrito también se archiva.', [fia(2), pol(-1)], 'dictamen'),
        op('dejar', 'Dejarla donde está y revisar en diciembre', 'Doce meses de tranquilidad prestada.', [leak(4), pres(3)], az('auditor', 6, 'nadaPasa', 4)),
      ],
    },
    recorte: {
      delayDays: [5, 9], kind: 'decision', ...de('produccion'), subject: ['Qué dejo de fabricar'],
      body: ['Me pasaron el número nuevo. Tengo que sacar 1,4 millones de acá a fin de año y no hay aire: hay piezas.\n\nOpción uno, no hacemos el segundo juego de alerones de baja carga. Opción dos, bajamos los repuestos a uno por pieza; si alguien pega, el sábado hacemos rompecabezas. No tengo opción tres.'],
      choices: [
        op('alerones', 'Sin segundo juego de alerones', 'Dos o tres circuitos rápidos con lo que haya.', [cash(1.4, 'manufacture'), dev(-3)], 'finRecorte'),
        op('repuestos', 'Repuestos al mínimo', 'Se ahorra lo mismo y se corre con los dedos cruzados.', [cash(1.4, 'crash'), conf(-3, 'both'), pres(4)], 'finRecorte'),
      ],
    },
    dictamen: {
      delayDays: [12, 20], kind: 'fia', ...de('fiaCap'), subject: ['Consulta sobre actividades de patrimonio'],
      body: ['En respuesta a su consulta: las horas de cálculo destinadas a vehículos históricos son excluibles. Las que hayan contribuido, directa o indirectamente, al auto de competición no lo son.\n\nCorresponde prorratear según uso efectivo y conservar los registros por cinco años. Valoramos que la consulta sea previa a la presentación.'],
      next: 'recorte',
    },
    auditor: {
      delayDays: [24, 40], kind: 'decision', ...de('fiaCap'), urgent: true, expiresDays: 6, subject: ['Requerimiento de documentación: patrimonio'],
      body: ['En la revisión anual se seleccionó el rubro «actividades de patrimonio» de {equipo}. Solicitamos órdenes de compra, registros de uso y el vehículo histórico beneficiado por las horas declaradas.\n\nNuestro auditor observa que 1,4 millones equivalen a unas 9.000 horas de cálculo para un auto de museo.'],
      choices: [
        op('admitir', 'Admitir el error y presentar la planilla corregida', 'Se puede cerrar como falta de procedimiento. La multa es segura.', [cash(-0.6, 'fines'), fia(-3), rep(-1), board(-2)], 'finMulta'),
        op('defender', 'Defender la columna con lo que hay', 'El auto de museo no va a ayudar en la declaración.', [fia(-6), pres(6), cash(-0.3, 'other_out')], 'finPelea'),
      ],
    },
    nadaPasa: {
      delayDays: [40, 60], kind: 'report', ...de('finanzas'), end: true, outcome: 'nadie preguntó por la factura, y Finanzas dejó de dormir', subject: ['Cerró sin preguntas'],
      body: ['La revisión pasó por arriba del rubro y siguió de largo. Ganamos.\n\nEstuve treinta años sin mover una columna que supiera mal puesta. Te aviso que fue la última. Si me traen otra, la pongo donde va y te enterás después.'],
      effects: [pres(-3), leak(3)],
    },
    finRecorte: {
      delayDays: [24, 38], kind: 'staff', ...voz('composites'), end: true, outcome: 'la planilla quedó limpia y el taller, corto', subject: ['Hice inventario de lo que hay'],
      body: ['Un alerón delantero de repuesto, dos pisos y una bolsa de aletas sueltas. Con eso vamos a {proximoLugar}.\n\nSi los chicos vuelven con el auto entero, les mando una torta. Decíselo a {piloto1Apellido}, que sé que le gusta.'],
      effects: [fab(-1), fia(2)],
    },
    finMulta: {
      delayDays: [16, 28], kind: 'fia', ...de('fiaCap'), end: true, outcome: 'pagaron una multa por un auto de museo', subject: ['Acuerdo de infracción aceptada'],
      body: ['Se deja constancia de una infracción de procedimiento, sin exceso del límite. La rectificación voluntaria fue considerada atenuante.\n\nEl resumen público se difunde el viernes.'],
      effects: [fia(2), rep(-0.5)],
      news: { headline: ['{equipo} acepta una infracción de procedimiento en el tope de gastos'], body: ['La FIA y {equipo} cerraron un acuerdo por la clasificación incorrecta de horas de cálculo. El equipo no superó el límite y no pierde puntos ni horas de túnel.'], tone: -1 },
    },
    finPelea: {
      delayDays: [20, 34], kind: 'fia', ...de('fiaCap'), end: true, outcome: 'defendieron una columna indefendible', subject: ['Conclusión del panel'],
      body: ['El panel considera acreditado que la mayor parte de las horas benefició al auto de competición. Se reclasifica el importe completo y se aplican costas.\n\nEl vehículo histórico fue inspeccionado. Está en muy buen estado.'],
      effects: [cash(-1.8, 'fines'), rep(-2), board(-4), fia(-4)],
    },
  },
};

const rumorPuesto: StorylineDef = {
  id: 'tu-reemplazo', title: 'Tu reemplazo tiene apellido', cooldownDays: 420, first: 'apellido',
  weight: s => si(temporada(s) && directorio(s) < 48 && hechas(s) >= 4, crisis(s) ? 4 : 2), actors: rival(),
  stages: {
    apellido: {
      delayDays: [0, 2], kind: 'press', ...voz('pressChief'), urgent: true, expiresDays: 3, subject: ['Publicaron quién te reemplaza', 'Salió tu despido. Con fecha.'],
      body: ['«{equipo} ya eligió». Con nombre, con cargo y con mes de asunción. La persona que mencionan me escribió para jurar que no sabe nada y para preguntar, de paso, cómo es la escuela en {sede}.\n\nEstamos {pos}.º y el objetivo es {objetivo}.º, así que la historia se cuenta sola. En una hora tenés rueda de prensa. ¿Con qué cara entramos?'],
      choices: [
        op('chiste', 'Entrar con una caja de cartón y dejarla arriba de la mesa', 'O te ganás la sala o te ganás la tapa.', [fans(1.5), pres(-3), rep(0.5)], az('llamado', 7, 'silencio', 3)),
        op('dueno', 'Llamar antes a {dueno} y pedir una respuesta', 'Vas a saber dónde estás parado. Preguntar también es mostrar que dudás.', [board(-1), pres(2)], 'llamado'),
        op('trabajo', '«Tengo una carrera el domingo»', 'Sobrio. La próxima pregunta va a ser la misma.', [pres(3)], 'silencio'),
      ],
    },
    llamado: {
      delayDays: [1, 3], kind: 'board', ...DIRECT, subject: ['Respecto de las versiones periodísticas'],
      body: ['{dueno} nos pide transmitirle que no existe decisión tomada. Sí existe una lista, como existe en cualquier organización responsable.\n\nLa próxima reunión será después del {proximoGp}. Se espera su presencia y una propuesta concreta.'],
      next: 'aliados',
    },
    silencio: {
      delayDays: [2, 5], kind: 'staff', ...voz('chiefMechanic'), subject: ['Me preguntaron a mí'],
      body: ['Los muchachos me preguntaron si te vas. Les dije que no sé, que es la verdad, y que mientras tanto hay que cambiar un embrague, que también.\n\nNo te pido que les prometas nada. Pasá por el box un rato. Que te vean.'],
      next: 'aliados',
    },
    aliados: {
      delayDays: [4, 9], kind: 'decision', ...de('enlace'), subject: ['Una conversación que no tuvimos'],
      body: ['No le escribí esto. En la lista hay dos nombres y uno de los consejeros ya tomó café con uno de ellos. Tenés tres votos seguros, tres en contra y dos que miran la tabla.\n\nA esos dos se los puede convencer con un plan que incluya un sacrificio. Uno grande y visible. En general se sacrifica a alguien. Yo no opino.'],
      choices: [
        op('cabeza', 'Ofrecer un cambio en la cúpula técnica', 'Comprás tiempo con el puesto de otra persona. Los dos votos lo entienden enseguida.', [board(9), fab(-10), uni(-8), rep(-1)], 'reunion'),
        op('propio', 'Poner tu propio contrato como garantía: resultados o te vas sin indemnización', 'Nadie más paga. Le ponés fecha a lo tuyo.', [board(6), pres(8), fab(6), uni(5)], 'reunion', { action: 'ultimatum:75' }),
        op('plan', 'Llevar el plan técnico y ningún sacrificio', 'Es lo que corresponde. No es lo que pidieron.', [board(1), fab(2)], 'reunion'),
      ],
    },
    reunion: {
      delayDays: [12, 22], when: s => directorio(s) >= 34, elseStage: 'finFrio', kind: 'board', ...DIRECT, end: true, outcome: 'la lista de reemplazos volvió al cajón, por ahora', subject: ['Resultado de la reunión'],
      body: ['Por cinco votos contra tres, el directorio ratifica la conducción actual. La lista se conserva.\n\nLe agradecemos la claridad. {dueno} preguntó si es cierto lo de la caja de cartón.'],
      effects: [board(4), pres(-6), leak(-3)],
    },
    finFrio: {
      delayDays: [1, 3], kind: 'staff', ...voz('cabinet'), end: true, outcome: 'el directorio ratificó a nadie y pidió otra reunión', subject: ['Acta de la reunión'],
      body: ['19:05. El acta dice «se tomó conocimiento del plan». No dice «se aprobó». Lo leí cuatro veces buscando un verbo mejor.\n\nTe reservé la semana que viene liviana. Preparé también una carpeta con tus contratos. No significa nada. Me gusta tener carpetas.'],
      effects: [pres(6), leak(5)],
    },
  },
};

const pacto: StorylineDef = {
  id: 'pacto', title: 'Una mano debajo de la mesa', cooldownDays: 600, first: 'acuerdo',
  weight: s => si(temporada(s) && hechas(s) >= 3 && faltan(s) >= 5, 0.9), actors: rival(true),
  stages: {
    acuerdo: {
      delayDays: [1, 5], kind: 'decision', ...REX, subject: ['En {rival} tienen tu mismo problema', 'Dos votos valen más que uno'],
      body: ['En la próxima Comisión se vota el reparto de horas de túnel. La redacción nueva los perjudica a ustedes y a {rival}, y ahí adentro hay alguien que me pidió que te lo haga notar. Son dos votos, y sé de tres equipos más que están mirando qué hace el resto.\n\nLa idea es simple: votan juntos ésta y la siguiente. Nada escrito. Si alguien pregunta, coincidieron por casualidad.'],
      choices: [
        op('aceptar', 'Aceptar el pacto de palabra', 'Más peso en la mesa. Tu voto ya no es del todo tuyo.', [relT(8), pol(5)], 'traicion'),
        op('escrito', 'Aceptar sólo si queda en un correo', 'Protege a los dos y puede hundir a los dos.', [relT(3), pol(3), leak(3)], 'traicion'),
        op('solo', 'Votar por tu cuenta', 'Nadie te debe nada.', [relT(-5), pol(-2), rep(0.5)], 'finSolo'),
      ],
    },
    traicion: {
      delayDays: [16, 28], kind: 'decision', ...de('legales'), urgent: true, subject: ['{rival} votó en contra'],
      body: ['La FIA y la Fórmula 1 ya estaban a favor y les faltaba un equipo. Ese equipo levantó la mano enfrente nuestro sin mirarnos. {^rival} consiguió a cambio una fecha de entrega distinta para algo de su caja de cambios. Tengo la minuta.\n\nLo nuestro sale perjudicado en unas cuantas horas de túnel por período. Y Rex Halloran te espera el jueves para «explicar el contexto».'],
      choices: [
        op('escuchar', 'Ir a escuchar el contexto', 'Puede haber una razón. Las razones casi siempre existen.', [fat(2, 'manager')], 'contexto'),
        op('contar', 'Contar en la próxima reunión de equipos lo que había acordado', 'Pierde {rival} delante de todos los demás. Y queda claro que vos también pactabas.', [relT(-15), pol(-3), rep(0.5)], 'finGuerra'),
        op('anotar', 'No decir nada y guardarlo para cuando sirva', 'Una deuda sin cobrar es una forma de capital.', [relT(-4), pol(4)], 'cobro'),
      ],
    },
    contexto: {
      delayDays: [3, 6], kind: 'decision', ...REX, end: true, outcome: 'el pacto se rompió y el café se enfrió', subject: ['Gracias por venir el jueves'],
      body: ['Te lo cuento como me lo contaron: la caja de cambios los dejaba sin auto en {proximoLugar} y eligieron a su gente. En tu lugar yo estaría igual de furioso. En el de ellos habrías hecho lo mismo, y los dos lo sabemos.\n\nMe dijeron que te deben una. Yo esas cosas las anoto.'],
      choices: [
        op('aceptar', 'Aceptar la deuda', 'Queda abierta una puerta que hoy no da a ningún lado.', [relT(9), pol(4)]),
        op('cerrar', 'Decirle que no hay deuda y que tampoco hay próxima vez', 'Limpio, seco y caro.', [relT(-6), rep(1), fab(1)]),
      ],
    },
    cobro: {
      delayDays: [40, 70], kind: 'decision', ...de('legales'), end: true, outcome: 'la deuda se cobró cuando hacía falta', subject: ['Llegó el momento de {rival}'],
      body: ['{rival} necesita la firma de todos los equipos para homologar tarde un arreglo de seguridad en la caja. La seguridad es real, leí el informe. El apuro es de ellos.\n\nSin nuestra firma no corren tranquilos. Podemos firmar, podemos firmar a cambio de su voto o podemos perder el correo hasta el lunes.'],
      choices: [
        op('firmar', 'Firmar sin pedir nada', 'Con la seguridad no se comercia. La deuda se duplica sola.', [relT(12), rep(2), fia(3)]),
        op('cambio', 'Firmar a cambio de su voto', 'Cobrás exactamente lo que te deben, con un tema que no era para eso.', [pol(8), relT(-3), rep(-1)]),
        op('lunes', 'Perder el correo hasta el lunes', 'Se van a acordar todos, no sólo ellos.', [relT(-14), fia(-6), rep(-2.5)]),
      ],
    },
    finSolo: {
      delayDays: [16, 28], kind: 'fia', from: 'Comisión de F1', fromRole: 'Secretaría', end: true, outcome: 'votaron solos y perdieron solos', subject: ['Resultado de la votación sobre túnel'],
      body: ['La redacción nueva se aprobó con el voto de la FIA, la Fórmula 1 y seis equipos. {rival} votó a favor. {equipo} votó en contra.\n\nEl texto rige desde el próximo período. Se agradece a los presentes su asistencia puntual.'],
      effects: [pol(-1)],
    },
    finGuerra: {
      delayDays: [8, 16], kind: 'press', ...voz('pressChief'), end: true, outcome: 'el pacto se contó en voz alta y nadie más quiso pactar', subject: ['El paddock almuerza con vos en silencio'],
      body: ['Contaste lo del pacto y a la mitad de la sala le pareció valiente. A la misma mitad le pareció que ya no te puede contar nada.\n\nEn {rival} hicieron saber que una charla no es un contrato. Me reí. Después me acordé de qué lado estoy.'],
      effects: [relT(-4), pol(-3), pres(3)],
    },
  },
};

const puerto: StorylineDef = {
  id: 'puerto', title: 'Seis contenedores en un puerto', cooldownDays: 600, first: 'paro',
  weight: s => si(temporada(s) && hechas(s) >= 2 && faltan(s) >= 4 && daysOk(s, 7, 30) && !vaPorRuta(s), 1.2), actors: rival(),
  stages: {
    paro: {
      delayDays: [0, 2], kind: 'decision', ...de('logistica'), urgent: true, expiresDays: 3, subject: ['El puerto está parado', 'El box está en un barco y el barco no entra'],
      body: ['Los portuarios pararon anoche. Seis contenedores nuestros esperan adentro del barco: paredes del garaje, pisos, mesas, cables y la cocina entera. Los autos viajan por avión, así que auto hay. Lo que no hay es dónde ponerlo.\n\nReclaman por un compañero que murió aplastado en marzo. Dicen que hasta que no cambien las grúas no se mueve nada. Les creo.\n\nFaltan {diasGp} días para el {proximoGp}.'],
      choices: [
        op('avion', 'Mandar un juego de reemplazo por avión', 'Llega seguro. El flete cuesta más que las paredes.', [cash(-1.1, 'logistics')], 'llegada'),
        op('esperar', 'Esperar y armar el box con lo que preste el circuito', 'Barato y feo. Los mecánicos van a trabajar entre vallas de obra.', [cash(-0.15, 'logistics'), fab(-3)], az('prestado', 6, 'soltaron', 4)),
        op('gente', 'Ir a hablar con los portuarios', 'Una tarde tuya en un puerto. No controlás nada de lo que pase ahí.', [fat(4, 'manager')], az('mate', 1), { action: 'spendHours:1' }),
      ],
    },
    mate: {
      delayDays: [1, 2], kind: 'staff', ...voz('truckDriver'), subject: ['Lo del puerto'],
      body: ['Te vi hablando con el delegado. Yo a ése lo conozco de los ferris, se llama Anselmo. Me dijo que sos la primera persona de corbata que le pregunta cómo se llamaba el muchacho.\n\nLevantan la mitad de la medida para los contenedores que ya estaban arriba. No por nosotros. Pero entran los nuestros.\n\nVos no llevás corbata nunca. Se lo aclaré.'],
      effects: [rep(1), fab(3)], next: 'pedido',
    },
    pedido: {
      delayDays: [4, 8], kind: 'decision', ...de('logistica'), end: true, outcome: 'el garaje llegó al puerto y alguien preguntó un nombre', subject: ['Un cartel en el alerón'],
      body: ['Anselmo escribió. Pide que en {proximoLugar} el auto lleve, chiquito, el nombre del compañero que murió. No pide un comunicado ni una donación.\n\nEl promotor de la carrera es amigo del dueño del puerto. Ya me llamó, por las dudas.'],
      choices: [
        op('llevar', 'Llevar el nombre', 'Gana una familia. Pierde un almuerzo con el promotor.', [fans(1.5), fab(4), rep(1), pol(-3)]),
        op('privado', 'Escribirle a la familia sin poner nada en el auto', 'Lo saben ellos y vos.', [fab(1)]),
      ],
    },
    llegada: {
      delayDays: [5, 9], kind: 'report', ...de('finanzas'), end: true, outcome: 'las paredes del garaje volaron en primera', subject: ['Paredes con millas'],
      body: ['El flete aéreo de las paredes costó 1,1 millones. Las paredes cuestan 400.000. Hice la cuenta en el ascensor y me bajé en el piso equivocado.\n\nLos contenedores siguen en el puerto. Cuando salgan van a ir directo a la carrera de dentro de seis semanas, sin pasar por casa. Es lo único bueno que encontré.'],
      effects: [fab(1)],
    },
    prestado: {
      delayDays: [6, 10], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'corrieron con un garaje de madera y vallas prestadas', subject: ['El garaje más feo del paddock'],
      body: ['Paredes de aglomerado, una lona azul y las mesas del salón de actos de una escuela. Alguien dibujó ventanas con marcador.\n\n{^rival} nos prestó dos lámparas. Vinieron de otros tres equipos a sacarse fotos. Los tiempos de cambio de motor fueron los de siempre. Te juro que trabajaron mejor.'],
      effects: [uni(6), relT(4), fans(1)],
    },
    soltaron: {
      delayDays: [3, 6], kind: 'staff', ...voz('truckDriver'), end: true, outcome: 'el barco entró a último momento y nadie durmió', subject: ['Salieron a las cuatro de la mañana'],
      body: ['Soltaron los contenedores a las cuatro. Éramos once choferes de cinco equipos en la puerta con los motores prendidos. Salimos en fila, nadie pasó a nadie. No por deporte: por la policía.\n\nEstoy en ruta. No me llames que manejo.'],
      effects: [fab(-1)],
    },
  },
};

const teQuieren: StorylineDef = {
  id: 'te-quieren', title: 'Una servilleta con un número', cooldownDays: 500, first: 'cena',
  weight: s => si(hechas(s) >= 5 && contraMeta(s) >= 1 && directorio(s) >= 55, mercado(s) ? 1.8 : 0.7), actors: rivalMejor,
  stages: {
    cena: {
      delayDays: [1, 5], kind: 'offer', from: 'Ingrid Falkenrath', fromRole: 'Cazatalentos', subject: ['Represento a alguien que lo admira', 'Una cena sin compromiso'],
      body: ['No doy nombres por escrito. Diré que visten otros colores, que terminaron por delante de ustedes el año pasado y que su presidente guarda recortes sobre usted.\n\nCena el jueves en un restaurante con reservados. Si no va, nadie se entera. Si va, hablaremos de {anioProx}.'],
      choices: [
        op('ir', 'Ir a la cena', 'Escuchar no es firmar. En este ambiente se parece bastante.', [leak(5)], 'servilleta'),
        op('no', 'Contestar que no, gracias', 'Una puerta que no se abre. {gabinete} va a sonreír.', [fab(1), rep(0.5)], 'finNo'),
        op('contar', 'Contárselo a {dueno} antes de contestar', 'Honesto. Y también es una forma de pedir aumento.', [board(3)], 'dueno'),
      ],
    },
    servilleta: {
      delayDays: [3, 6], kind: 'decision', from: 'Ingrid Falkenrath', fromRole: 'Cazatalentos', subject: ['Le dejo la servilleta'],
      body: ['El número que anotó el presidente de {rival} en la servilleta es definitivo. Quiso ponerlo él, a mano; es de la vieja escuela.\n\nQuieren una respuesta antes de fin de mes, y quieren que empiece antes de que su equipo actual presente el auto nuevo. Comprenderá por qué.'],
      choices: [
        op('formal', 'Pedir que la oferta sea formal', 'Queda abierta en tu escritorio y en el de nadie más. Si se sabe, se sabe.', [leak(6)], 'seSupo', { action: 'jobOffer' }),
        op('rechazar', 'Devolver la servilleta', 'Gana la gente que trajiste vos. Pierde tu cuenta bancaria.', [uni(3)], 'finNo'),
        op('usar', 'Mostrarle la servilleta a {dueno}', 'Funciona una vez en la vida.', [board(-4), pol(1)], 'dueno'),
      ],
    },
    dueno: {
      delayDays: [2, 5], kind: 'decision', ...DIRECT, subject: ['Sobre su continuidad'],
      body: ['{dueno} aprecia que lo haya planteado. Pregunta qué haría falta para que la conversación no vuelva a repetirse.\n\nRuega que la respuesta no sea sólo un salario.'],
      choices: [
        op('plata', 'Pedir más presupuesto para el auto', 'Lo que pidas se lo van a cobrar en resultados.', [cash(6, 'owner'), pres(6), board(-2)], 'finQueda'),
        op('tiempo', 'Pedir que no te cambien el objetivo por dos años', 'Paciencia por escrito, que es la parte cara.', [board(6), pres(-5)], 'finQueda'),
        op('nada', 'Decir que no hace falta nada', 'Se lo van a acordar. Bien o mal, depende de cómo termine el año.', [board(4), rep(1)], 'finQueda'),
      ],
    },
    seSupo: {
      delayDays: [4, 9], kind: 'decision', ...voz('pressChief'), urgent: true, end: true, outcome: 'te vieron salir de un restaurante y sacaron cuentas', subject: ['Te vieron en el restaurante'],
      body: ['Hay foto. Vos, la señora Falkenrath y un señor de espaldas con una pulsera de {rival}. ¿Quién va a una cena secreta con la pulsera puesta?\n\nMis colegas ya hicieron la cuenta. {piloto1Apellido} me preguntó si tiene que preocuparse. Decime qué le digo.'],
      choices: [
        op('verdad', '«Sí, me ofrecieron trabajo. No contesté.»', 'Todos lo van a respetar y todos van a esperar la respuesta.', [uni(-3), rep(1.5), pres(3), mor(-3, 'both')]),
        op('negar', '«Era una cena con amigos»', 'Los amigos no usan pulsera.', [rep(-2), leak(3), fab(-3)]),
        op('quedo', '«Me ofrecieron trabajo y me quedo»', 'Cierra la puerta en público. La oferta en tu escritorio pasa a ser decorado.', [uni(6), fab(5), mor(4, 'both'), relT(-5)]),
      ],
    },
    finNo: {
      delayDays: [8, 18], kind: 'staff', ...voz('cabinet'), end: true, outcome: 'la servilleta volvió doblada', subject: ['Devolución'],
      body: ['12:15. La señora Falkenrath mandó flores. Tres líneas en la tarjeta. Uno: lamenta la decisión. Dos: la respeta. Tres: su teléfono no cambia.\n\nPuse las flores en Compuestos, que huele a resina.'],
      effects: [fab(2), rep(0.5)],
    },
    finQueda: {
      delayDays: [6, 14], kind: 'staff', ...voz('cook'), end: true, outcome: 'te quedaste y en el comedor ya lo sabían', subject: ['Me enteré de que te quedás'],
      body: ['Yo no sabía que te ibas, eh. Bueno, sabía. Tengo a la gente de administración en la primera mesa y hablan como si la sopa fuera sorda.\n\nHice budín. Es de naranja. No es por nada en especial.'],
      effects: [fab(3), uni(3)],
    },
  },
};

const camaras: StorylineDef = historia({
  id: 'camaras', title: 'La cámara del rincón', cooldownDays: 700, first: 'productora',
  weight: s => si(temporada(s) && hechas(s) >= 1 && faltan(s) >= 7 && !s.flags['world:ev.camara-fabrica'], 0.9), actors: titular(), // la otra productora ya vino: no se repite
  stages: {
    productora: {
      delayDays: [1, 5], kind: 'decision', ...voz('pressChief'), subject: ['Quieren filmarnos la temporada entera', 'Una serie sobre {equipo}'],
      body: ['Una productora quiere hacer ocho capítulos sobre {equipo}. Tres personas, dos cámaras y un micrófono con forma de gato muerto, adentro de todo hasta fin de año. Pagan 2,5 millones y nos muestran cada capítulo antes de emitirlo. «Mostrar» no es «consultar»: lo subrayé.\n\nLa directora se llama Milagros Ferreyra. Hizo un documental sobre un submarino. Le pregunté qué tenía de parecido y me dijo «el olor».'],
      choices: [
        op('todo', 'Aceptar, con acceso total', 'Plata, hinchas nuevos y nadie a salvo.', [cash(2.5, 'sponsor'), fans(2), leak(5)], 'primeraEscena'),
        op('limites', 'Aceptar, sin reuniones técnicas ni directorio', 'Menos plata y menos verdad.', [cash(1.6, 'sponsor'), fans(1), leak(1)], 'primeraEscena'),
        op('no', 'Decir que no', 'Tranquilidad. Los hinchas van a ver el capítulo de otro.', [fab(1), fans(-0.5)], 'finOtro'),
      ],
    },
    primeraEscena: {
      delayDays: [16, 26], kind: 'decision', from: 'Milagros Ferreyra', fromRole: 'Directora de la serie', subject: ['Le muestro algo antes de que lo vea otro'],
      body: ['Capítulo dos. {pilotoApellido} sale del auto en {ultimoLugar}, entra al camión, cree que no hay cámara y se queda sentad{g:piloto|o|a} con el casco puesto cinco minutos y cuarenta segundos. No hace nada. Es la mejor escena que filmé en diez años.\n\nEl contrato me deja usarla. Le pregunto igual, porque después usted va a tener que mirarle la cara y yo no.'],
      choices: [
        op('usar', 'Que la use', 'Gana la serie y ganan los que creen que son robots. Pierde quien pensó que estaba en soledad.', [fans(3), relD(-10), mor(-6, D)], 'emision'),
        op('preguntar', 'Que se lo pregunte ella a {pilotoApellido}', 'La decisión va a donde corresponde. Puede perder su mejor escena.', [relD(5), fans(1)], az('emision', 5, 'cortada', 5)),
        op('cortar', 'Pedirle que la corte', 'Es un favor. Ella también va a pedir uno.', [relD(3), pres(2)], 'cortada'),
      ],
    },
    cortada: {
      delayDays: [20, 34], kind: 'decision', from: 'Milagros Ferreyra', fromRole: 'Directora de la serie', subject: ['El favor'],
      body: ['Corté la escena del casco. Ahora me falta un final para el capítulo cinco.\n\nQuiero filmar una discusión de verdad entre usted y alguien de su equipo. No una actuada: de ésas tengo cuarenta. Avíseme cuando esté por pasar. Sé que usted sabe cuándo están por pasar.'],
      choices: [
        op('avisar', 'Avisarle antes de la próxima discusión fuerte', 'Un trato es un trato. La otra persona no va a saber que hay cámara.', [fab(-6), uni(-6), fans(2)], 'emision'),
        op('vos', 'Ofrecerle una entrevista tuya, sin límite de preguntas', 'El que queda en foco sos vos.', [fans(1.5), rep(1), fat(4, 'manager')], 'emision'),
      ],
    },
    emision: {
      delayDays: [24, 40], kind: 'press', ...de('digital'), end: true, outcome: 'la serie mostró cómo son cuando creen que nadie mira', subject: ['Se estrenó'],
      body: ['Capítulo uno, 6 millones de reproducciones en tres días. Lo más compartido no es una carrera: es {cocinero} retando a un ingeniero por dejar la mitad del plato.\n\nHay remeras. No las hicimos nosotros. ¿Las hacemos nosotros?'],
      effects: [fans(3), spon(4), cash(0.4, 'sponsor')],
    },
    finOtro: {
      delayDays: [40, 60], kind: 'press', ...de('digital'), end: true, outcome: 'la serie se hizo en otro garaje', subject: ['La serie la hizo otro equipo'],
      body: ['Salió. El villano del capítulo tres somos nosotros: un plano de nuestro muro, música de violonchelo y {pilotoApellido} mirando un monitor. Estaba mirando el clima.\n\nNo podemos quejarnos. Bueno, podemos. Pero da más vistas.'],
      effects: [fans(-1), pres(2)],
    },
  },
}, siguenLosDos);

const canilla: StorylineDef = historia({
  id: 'canilla', title: 'Gotas en la pared', cooldownDays: 480, first: 'texto',
  weight: s => (s.climate.leaks > 45 ? 3 : s.climate.leaks > 30 ? 1.3 : 0), actors: titular(),
  stages: {
    texto: {
      delayDays: [1, 3], kind: 'press', ...voz('pressChief'), subject: ['Citaron la reunión del lunes, palabra por palabra', 'Hay una canilla abierta'],
      body: ['Salió publicado, entre comillas, lo que dijiste el lunes sobre {pilotoApellido}. No el sentido: las palabras. Incluida la que usaste para el alerón.\n\nEn esa sala había nueve personas. Conmigo diez. Empezá por mí si querés, me ofende menos que si me salteás.'],
      choices: [
        op('trampa', 'Dar a cada uno una versión distinta de un dato y ver cuál sale', 'Se llama trampa canaria y casi siempre funciona. Si se enteran, son nueve personas que saben que dudaste.', [uni(-3), fat(3, 'manager')], az('hallado', 7, 'enterados', 3)),
        op('hablar', 'Reunir a los nueve y pedir que levante la mano', 'Nadie va a levantar la mano. Quizás alguien golpee la puerta después.', [uni(2), pres(1)], az('puerta', 5, 'sigueGota', 5)),
        op('achicar', 'Hacer las reuniones de a tres', 'Se corta la filtración y se corta también la conversación.', [leak(-10), dev(-2), uni(-4)], 'finTres'),
      ],
    },
    hallado: {
      delayDays: [8, 14], kind: 'decision', ...voz('cabinet'), subject: ['Salió «21 kilos»'],
      body: ['8:05. La nota de hoy dice que el auto está 21 kilos pasado de peso. A cada persona le habías dado una cifra diferente. La de 21 es Gonzalo Iriarte, de Planificación.\n\nTres líneas más. Uno: lleva doce años acá. Dos: no cobró nada, el periodista es su cuñado. Tres: su mujer está internada desde julio y el cuñado es quien cuida a los chicos. No sé si querías saber la tercera.'],
      choices: [
        op('echar', 'Despedirlo', 'Gana la confidencialidad. Pierde un hombre que ya venía perdiendo.', [leak(-16), fab(-7), uni(-2)], 'finEchado'),
        op('correr', 'Cambiarlo de puesto, sin acceso a nada sensible', 'Se queda con el sueldo y con la vergüenza. Los otros ocho van a hacer preguntas.', [leak(-12), fab(-1)], 'finCorrido'),
        op('licencia', 'Darle licencia paga hasta que la familia esté mejor', 'Gana Iriarte. Para el resto, el que filtró se fue a casa cobrando.', [leak(-12), cash(-0.06, 'salStaff'), fab(3), uni(-3)], 'finLicencia'),
      ],
    },
    enterados: {
      delayDays: [6, 12], kind: 'staff', ...voz('telemetry'), subject: ['Dato: comparamos los números'],
      body: ['Dato: en el almuerzo alguien dijo «21 kilos» y otro dijo «no, 17» y otro dijo «a mí me dijo 24». Nos quedamos callados un rato. Somos ingenieros, tardamos cuatro segundos en entender.\n\nNo me enojé. Me puse a pensar si yo era el sospechoso principal. ¿Era?'],
      effects: [uni(-8), fab(-5)], next: 'sigueGota',
    },
    puerta: {
      delayDays: [1, 3], kind: 'decision', from: 'Gonzalo Iriarte', fromRole: 'Planificación', subject: ['Fui yo'],
      body: ['No sé cómo se empieza una carta así. Hablo con mi cuñado todas las noches porque está cuidando a mis hijos. Me pregunta cómo me fue. Le cuento. Él trabaja de contar.\n\nNo cobré. No pensé. Las dos cosas son peores juntas. Le dejo mi credencial en el sobre. Si me la devuelve, no se va a arrepentir. Si no, lo entiendo.'],
      choices: [
        op('devolver', 'Devolverle la credencial', 'Gana quien tuvo el coraje de escribir. Le estás creyendo a alguien que ya habló de más.', [leak(-10), fab(4), uni(2)], 'finCorrido'),
        op('aceptar', 'Aceptar la credencial', 'Gana la regla. En el equipo van a saber que confesar no sirve.', [leak(-14), fab(-6)], 'finEchado'),
      ],
    },
    sigueGota: {
      delayDays: [10, 18], kind: 'decision', ...voz('pressChief'), subject: ['Otra gota'],
      body: ['Ahora publicaron el orden de las mejoras hasta {proximoLugar}. Está bien, salvo que pusieron una de más. Eso me hace pensar que la fuente no entiende de aerodinámica o que nos está ayudando.\n\nPuedo hablar con el periodista. No me va a dar el nombre. Me puede decir, por la cara, si estamos cerca.'],
      choices: [
        op('periodista', 'Que hable con el periodista', 'Le vas a tener que dar algo a cambio.', [leak(-8), pres(1)], 'finTres'),
        op('mentir', 'Filtrar vos algo falso para desorientar', 'Confunde a los rivales. La próxima verdad tampoco te la creen.', [leak(-3), rep(-1), pol(-2)], 'finTres'),
      ],
    },
    finEchado: {
      delayDays: [12, 22], kind: 'staff', ...voz('cook'), end: true, outcome: 'encontraron al que hablaba y nadie se alegró', subject: ['La silla de Gonzalo'],
      body: ['En Planificación juntaron plata para Gonzalo. Me dejaron el sobre a mí porque nadie quería que lo vieras.\n\nTe lo cuento igual. Puse veinte.'],
      effects: [fab(-2)],
    },
    finCorrido: {
      delayDays: [14, 26], kind: 'staff', ...voz('truckDriver'), end: true, outcome: 'el que hablaba de más ahora cuenta cajas', subject: ['Hay uno nuevo en el depósito'],
      body: ['Iriarte cuenta cajas conmigo. Las cuenta bien. En dos semanas encontró un gato hidráulico que dábamos por perdido desde Bakú.\n\nNo habla mucho. Ahora no habla nada, para ser justos.'],
      effects: [fab(2), leak(-3)],
    },
    finLicencia: {
      delayDays: [26, 44], kind: 'staff', from: 'Gonzalo Iriarte', fromRole: 'Planificación', end: true, outcome: 'el que filtraba volvió a su casa hasta que su casa estuvo en orden', subject: ['Volvemos el lunes'],
      body: ['Le dieron el alta. Está flaca y de mal humor, que según el médico es buena señal.\n\nMi cuñado me pidió que le diga que no va a escribir más sobre {equipo}. Pidió pasar a tenis. Yo vuelvo el lunes si el puesto sigue.'],
      effects: [fab(4), uni(3), rep(0.5)],
    },
    finTres: {
      delayDays: [14, 24], kind: 'staff', ...voz('tunnel'), end: true, outcome: 'cerraron la canilla y se quedaron sin agua', subject: ['Me enteré por un gráfico ajeno'],
      body: ['Desde que las reuniones son de a tres, nadie filtra nada. Tampoco se enteran de nada los que tienen que enterarse. Pasé cuatro días corriendo una maqueta que Diseño ya había descartado.\n\nCuatro días de túnel. Con margen de error: cuatro días.'],
      effects: [dev(-4), leak(-4), fab(-2)],
    },
  },
}, siguenLosDos);

const planillas: StorylineDef = {
  id: 'planillas', title: 'El consejero Achterberg', cooldownDays: 900, first: 'indicador',
  weight: s => si(temporada(s) && hechas(s) >= 3 && faltan(s) >= 6, contraMeta(s) < 0 ? 1.4 : 0.6), actors: titular(),
  stages: {
    indicador: {
      delayDays: [1, 5], kind: 'board', from: 'Leopold Achterberg', fromRole: 'Consejero', subject: ['Costo por punto', 'Me presento, con una planilla'],
      body: ['Soy el nuevo consejero. Vengo de una aerolínea que perdía plata y dejó de perderla.\n\nNo sé de carreras y prefiero decirlo yo. Sé de costos: cada punto de {equipo} cuesta hoy varios millones, y el tercer rubro que más crece son las piezas que se fabrican y no se usan. ¿Es normal? Si es normal, explíqueme. Si no lo es, explíqueme igual.\n\nAdjunto 41 indicadores. Me gustaría recibirlos los lunes.'],
      choices: [
        op('invitar', 'Invitarlo una semana a la fábrica, con casco', 'Una semana de preguntas. Puede salir un aliado o puede salir un indicador 42.', [fat(4, 'manager')], 'fabrica'),
        op('cinco', 'Mandarle cinco indicadores que sirvan', 'Trabajo para Finanzas. Va a preguntar por los otros 36.', [board(1)], 'lunes'),
        op('ignorar', 'Contestarle que en F1 las cosas no se miden así', 'Tiene un voto. Y te hizo una pregunta educada.', [board(-4)], 'lunes'),
      ],
    },
    fabrica: {
      delayDays: [6, 11], kind: 'staff', ...voz('composites'), subject: ['El señor de la aerolínea'],
      body: ['Vino a las seis, que ya me cayó bien. Preguntó por qué el mismo molde espera dos veces en la fila: una para el horno y otra para la inspección. Le dije que siempre fue así.\n\nSe quedó callado y después dijo «mi abuelo también decía eso, y vendía velas». Me quedé pensando. Moví la inspección. Ganamos once horas por pieza.'],
      effects: [dev(4), board(3), fab(1)], next: 'propuesta',
    },
    lunes: {
      delayDays: [12, 20], kind: 'report', ...de('finanzas'), subject: ['Tres personas llenan la planilla de Achterberg'],
      body: ['Tengo tres personas full time contestando indicadores. Una de ellas calculó el costo de calcular los indicadores y lo agregó como indicador.\n\nEl hombre no es tonto. Encontró que pagamos dos veces el mismo depósito en Róterdam desde 2023. Me dolió, porque lo firmo yo.'],
      effects: [cash(0.3, 'other_in')], next: 'propuesta',
    },
    propuesta: {
      delayDays: [10, 18], kind: 'decision', from: 'Leopold Achterberg', fromRole: 'Consejero', subject: ['Propuesta para la reunión del directorio'],
      body: ['Voy a proponer que el 15 % del presupuesto de desarrollo quede retenido y se libere cuando cada mejora demuestre en pista lo que prometió. En la aerolínea lo hacíamos con las rutas.\n\n{dt} me explicó durante cuarenta minutos por qué es un disparate. Los primeros treinta me convencieron. Me gustaría saber qué opina usted antes de votarlo.'],
      choices: [
        op('apoyar', 'Apoyarlo, con un 5 % en lugar de 15', 'Disciplina para todos y un consejero de tu lado. Los que inventan van a inventar con miedo.', [board(6), fab(-5), dev(-2), cash(1.2, 'development')], 'finAliado'),
        op('oponer', 'Oponerte: si sólo se paga lo seguro, sólo van a proponer lo seguro', 'Gana quien arriesga. Achterberg vota igual, y toma nota.', [board(-4), fab(6), dev(3)], 'finOpuesto'),
      ],
    },
    finAliado: {
      delayDays: [24, 40], kind: 'staff', ...voz('tunnel'), end: true, outcome: 'el consejero de las planillas terminó votando a favor', subject: ['Cinco por ciento'],
      body: ['Con la retención, cada propuesta llega con la cuenta hecha y con el margen escrito. Hace años que pido eso.\n\nTambién llegan menos propuestas. En octubre pasado hubo catorce ideas en el buzón. En este mes, seis. Pongo los dos números juntos porque van juntos.'],
      effects: [dev(1), board(1)],
    },
    finOpuesto: {
      delayDays: [24, 40], kind: 'board', from: 'Leopold Achterberg', fromRole: 'Consejero', end: true, outcome: 'un consejero perdió una votación y pidió un casco', subject: ['Perdí la votación'],
      body: ['Cuatro a tres. No me ocurre seguido y le confieso que resultó instructivo.\n\nEstuve en {ultimoLugar}, atrás del garaje, con auriculares. {pilotoApellido} terminó: {pilotoUltima}. Me descubrí gritando por algo que no figura en ninguna de mis 41 columnas. Quisiera el casco que usé en la fábrica, si no es inventariable.'],
      effects: [board(4), fab(2)],
    },
  },
};

export const PODER: StorylineDef[] = [logo, enVenta, tope, rumorPuesto, pacto, puerto, teQuieren, camaras, canilla, planillas];
