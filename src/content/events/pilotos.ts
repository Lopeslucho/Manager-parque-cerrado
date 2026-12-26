/** Sucesos de los pilotos: entrenamientos, butacas, cascos, radios y pedidos. Sólo situaciones deportivas o de trabajo. */
import { COMER, DEPOR, PIL, RENDI, de, voz } from '../cast';
import { choqueUltima, contraMeta, diasDesdeCarrera, diasGp, edad, entre, faltan, hechas, pareja, pilotos, player, podio, proximaEs, relacion, sequia, si, temporada, titular, ultima, ultimaEn, vuelvePorRuta } from '../cond';
import { D, D2, board, cash, conf, dev, fab, fans, fat, fia, inst, mates, mor, op, pit, pres, relD, rep, spon, uni } from '../fx';
import type { Driver, GameState } from '../../core/types/game';
import type { EventDef } from '../types';
import { con, ev } from './_kit';

const uno = { actors: titular() };
const ganador = (s: GameState): string | undefined => ultima(s).find(c => c.status === 'finished' && c.pos === 1)?.driverId;
const sancion = (d: Driver | undefined): number => (d?.penaltyPoints ?? []).reduce((a, p) => a + p.points, 0);
const redondo = (d: Driver): boolean => d.career.starts >= 47 && d.career.starts % 50 >= 47;

export const PILOTOS: EventDef[] = [
  ev('bici', s => si(temporada(s) && diasGp(s) >= 6 && diasGp(s) <= 14, 0.9), de('preparador'), 'driver', ['{pilotoApellido} se cayó de la bicicleta', 'Un raspón con historia'],
    'Salimos a rodar y en una bajada había arena. {pilotoApellido} tiene la palma izquierda pelada y dolor en la muñeca. La placa dio bien: nada roto.\n\nCon el volante en la mano, el dolor aparece en las curvas largas a la derecha, y {proximoLugar} tiene varias. Podemos cancelar el simulador de esta semana o adaptar el guante y seguir.',
    { ...uno, choices: [op('cancelar', 'Cancelar el simulador', 'Llega con la mano sana y con menos vueltas en la cabeza.', [fat(-5, D), conf(-3, D)]), op('guante', 'Adaptar el guante y seguir', 'No pierde preparación. La muñeca tarda más.', [conf(2, D), fat(6, D)]), op('bici', 'Prohibir la bicicleta en la ruta hasta fin de año', 'Tiene lógica. Es lo que más le gusta hacer.', [relD(-5), mor(-4, D), pres(-1)])] }),

  ev('casco', s => si(temporada(s) && diasGp(s) >= 8, 0.7), COMER, 'decision', 'El casco de {pilotoApellido} para {proximoLugar}',
    'Me mandaron el diseño del casco especial para el {gp}. Es precioso: lo pintó un grafitero de la zona, a mano, en 60 horas. También es verde, y nuestro patrocinador de casco paga por no ser verde. Está en el contrato, anexo B: «salvo autorización».\n\n{pilotoApellido} ya lo publicó. Tiene 400.000 me gusta.',
    { ...uno, choices: [op('usar', 'Que lo use y arreglás vos con la marca', 'Una llamada incómoda y un piloto contento.', [mor(5, D), relD(4), spon(-5), fans(1)]), op('no', 'Casco de siempre', 'El contrato queda intacto. El grafitero viaja igual a ver la carrera.', [mor(-5, D), relD(-4), spon(2)]), op('subasta', 'Usarlo un solo día y después subastarlo', 'A la marca le gusta la palabra «subasta».', [mor(2, D), fans(1.5), rep(0.5), spon(-1)])] }),

  ev('mareo-simulador', s => si(temporada(s) && player(s).facilities.simulator.level <= 3, 0.8), de('simulacion'), 'driver', '{pilotoApellido} se baja del simulador a los cuarenta minutos',
    'No es capricho. La imagen va 18 milésimas atrás del movimiento y hay cabezas que lo notan. {companeroApellido} no siente nada; {pilotoApellido} se baja del color de la pared.\n\nBajar el retraso requiere proyectores nuevos. Mientras tanto le hacemos tandas de diez minutos, que sirven para aprender el circuito y poco más.',
    { ...uno, cd: 900, choices: [op('proyectores', 'Comprar los proyectores', 'Lo agradecen los dos y también quien venga después.', [cash(-0.55, 'facilities'), relD(5), conf(3, D), inst('simulator', 8)]), op('tandas', 'Seguir con tandas cortas', 'Llega a los circuitos con lo justo.', [conf(-3, D)]), op('companero', 'Que el trabajo largo lo haga {companeroApellido}', 'Uno descansa y el otro acumula horas y opinión sobre el auto.', [fat(6, D2), conf(3, D2), relD(-3)])] }),

  ev('pedal', s => si(temporada(s) && hechas(s) >= 1, 1), DEPOR, 'decision', 'Dos milímetros de pedal',
    '{pilotoApellido} dice que el freno de {ultimoLugar} estaba «largo». Lo medimos: es idéntico al de siempre, a la décima de milímetro. Lo volvimos a medir con {pilotoApellido} al lado. Miró el número y dijo «está largo».\n\n{^mecanico} propone una solución: decirle que lo acortamos dos milímetros. Sin tocar nada.',
    { ...uno, choices: [op('mentira', 'Decirle que lo acortaron', 'Puede funcionar. Si se entera, no va a creer ningún número más.', [conf(6, D), uni(-2), relD(-2)]), op('cortar', 'Acortarlo de verdad y que pruebe', 'Un viernes entero corrigiendo algo que estaba bien.', [conf(3, D), fab(-1)]), con(op('datos', 'Buscar con los datos qué cambió', 'Horas de Telemetría para una sensación.', [conf(2, D), dev(-0.5), relD(3)]), 'Encontramos algo. El pedal es igual; las botas, no. El fabricante cambió la suela hace un mes, un milímetro y medio más blanda. {pilotoApellido} no estaba imaginando nada.')] }),

  ev('butaca-molde', s => si(temporada(s) && hechas(s) > 0, 0.6), voz('chiefMechanic'), 'driver', '{pilotoApellido} corrió con la butaca de {companeroApellido}',
    'En la práctica de {ultimoLugar} los muchachos se equivocaron de butaca y {pilotoApellido} dio seis vueltas en la del compañero. No dijo nada hasta que bajó.\n\nBajó y dijo que era más cómoda. Ahora quiere una igual. {companeroApellido} quiere saber quién le tocó la butaca.', { ...uno, cd: 1200, effects: [mates(1), fab(1)] }),

  ev('puntos-licencia', s => si(temporada(s) && pilotos(s).some(d => sancion(d) >= 7), 3), DEPOR, 'decision', '{pilotoApellido} tiene {n} puntos en la superlicencia',
    'Con doce no corre una fecha. Tiene {n}, y los más viejos no vencen hasta dentro de unos meses. No es que maneje sucio: es que siempre llega primero al lugar del problema.\n\nPodemos pedirle que afloje en las luchas rueda a rueda. Los rivales lo van a oler en una vuelta.',
    { actors: titular(d => sancion(d) >= 7), vars: (s, a) => ({ n: sancion(s.drivers[a.driver ?? '']) }), cd: 200, choices: [op('aflojar', 'Pedirle que evite las maniobras al límite', 'Menos riesgo de sanción y menos adelantamientos.', [conf(-5, D), relD(-2)]), op('igual', 'Que corra como siempre', 'Es lo que hace bien. Una más y mira la carrera por televisión.', [conf(3, D), relD(4), pres(4)]), op('comisarios', 'Organizarle una charla con los comisarios, sin sanción de por medio', 'Aprende cómo miran ellos. Le cuesta una mañana y algo de orgullo.', [fia(3), conf(1, D), fat(2, D)])] }),

  ev('radio-insulto', s => si(diasDesdeCarrera(s) <= 5 && sequia(s) >= 1, 1.2), de('comisarios'), 'fia', 'Citación por lenguaje: {pilotoApellido}',
    'Se citó a {pilotoApellido} por una comunicación de radio emitida durante el {ultimoGp}. La transcripción oficial contiene once palabras, de las cuales la transmisión reemplazó siete por un pitido.\n\nLa multa prevista puede suspenderse si realiza una actividad de utilidad para el deporte.',
    { ...uno, choices: [op('multa', 'Pagar la multa y listo', 'Rápido. Queda en el expediente.', [cash(-0.04, 'fines'), fia(-1)]), op('actividad', 'Ofrecer una tarde con comisarios juveniles', '{pilotoApellido} tiene que dar una charla sobre modales.', [fia(3), rep(0.5), fat(3, D)]), op('defender', 'Contestar en público: «corran ustedes a 300 y hablen bajito»', 'Los hinchas aplauden. La FIA escucha.', [fia(-5), fans(1.5), relD(5), mor(3, D)])] }),

  ev('madrugada', s => si(temporada(s) && pilotos(s).some(d => edad(s, d) <= 24), 0.8), de('preparador'), 'driver', 'Las 3:40 de la mañana, versión {pilotoApellido}',
    'El reloj que mide el descanso de {pilotoApellido} marcó actividad hasta las 3:40 en tres noches seguidas. No salió. Está corriendo una carrera virtual de 24 horas con seis desconocidos que no saben quién es.\n\nVan segundos.',
    { actors: titular((d, s) => edad(s, d) <= 24), cd: 700, choices: [op('dormir', 'Que duerma', 'Descansa. Seis desconocidos pierden a su mejor turno.', [fat(-6, D), mor(-3, D)]), op('terminar', 'Que termine la carrera y después duerma dos días', 'Llega con sueño y con una copa imaginaria.', [fat(5, D), mor(6, D), relD(3)]), con(op('publicar', 'Pedirle que lo haga desde la cuenta del equipo, a una hora normal', 'Contenido gratis. Deja de ser un escondite.', [fans(2), mor(-1, D)]), 'Terminaron segundos. Cuando los otros seis supieron quién era, uno escribió: «ah, por eso frenaba tarde».')] }),

  ev('pide-camaras', s => si(relacion(s) < 5 && temporada(s) && hechas(s) > 0, 1.1), RENDI, 'decision', '{pilotoApellido} pide ver las cámaras de {companeroApellido}',
    'No los datos, que ya los comparten: las cámaras. Quiere ver las manos. Dice que en {ultimoLugar} {companeroApellido} hacía algo en la salida de la 7 que en los gráficos no aparece.\n\nLe pregunté a {companeroApellido}. Contestó «que me lo pregunte», que no es sí ni es no.',
    { ...uno, choices: [op('dar', 'Darle las cámaras', 'El trabajo es del equipo. Las manos, bueno, también.', [conf(4, D), relD(-5, D2), mates(-3)]), op('preguntar', 'Que se lo pregunte cara a cara', 'Si sale, sale bien para los dos.', [mates(5), conf(1, D)]), op('ingeniero', 'Que Rendimiento mire y resuma', 'Limpio y a medias.', [conf(2, D)])] }),

  ev('trofeo-taller', s => si(!!ganador(s) && diasDesdeCarrera(s) <= 8, 5), voz('chiefMechanic'), 'driver', 'Lo que hizo {pilotoApellido} con el trofeo',
    'El trofeo de {ultimoLugar} estuvo dos noches en la vitrina. Hoy lo encontré en el banco de trabajo con un cartel: «una semana cada uno, por orden alfabético». Firma {pilotoApellido}.\n\nEl primero es Aguirre, que lo llevó al colegio de los hijos. El último es Zanetti. Zanetti está pidiendo que se use otro criterio.', { actors: (s, r) => titular(d => d.id === ganador(s))(s, r), cd: 300, effects: [fab(6), uni(5), pit(0.5)] }),

  ev('pizzas', s => si(choqueUltima(s) && diasDesdeCarrera(s) <= 6, 2.5), voz('chiefMechanic'), 'driver', ['{pilotoApellido} apareció en el taller', 'Pizza después del golpe'],
    '{pilotoApellido} cayó en el taller sin avisarle a Prensa, con catorce pizzas. Se puso guantes y ayudó a sacar las piedras del radiador que rompió en {ultimoLugar}. Es un trabajo horrible, son como dos mil piedritas.\n\nSacó unas trescientas. Los muchachos ya se olvidaron del enojo. Yo todavía no, pero comí dos porciones.',
    { actors: (s, r) => { const c = ultima(s).find(x => x.damageCost > 0.8 || x.dnfKind === 'crash'); return c ? titular(d => d.id === c.driverId)(s, r) : null; }, cd: 500, effects: [fab(4), uni(3), relD(2)] }),

  ev('coma', s => si(podio(s) && diasDesdeCarrera(s) <= 9, 2), de('legales'), 'decision', 'Una coma en el contrato de {pilotoApellido}',
    'El premio por podio dice «se abonará por cada podio en Gran Premio, en temporada con más de diez puntos». El representante de {pilotoApellido} lee que se paga desde el primero. Finanzas lee que se paga desde que hay más de diez puntos. La culpa la tiene una coma, y la coma la puse yo.\n\nSon 250.000 dólares. Con una coma, un juez se divierte dos años.',
    { actors: (s, r) => { const c = ultima(s).find(x => x.status === 'finished' && x.pos <= 3); return c ? titular(d => d.id === c.driverId)(s, r) : null; }, cd: 1200, choices: [op('pagar', 'Pagarlo sin discutir', 'Caro para una coma, barato para una relación.', [cash(-0.25, 'salDrivers'), relD(7), mor(4, D)]), op('mitad', 'Ofrecer la mitad y corregir el texto', 'Los dos lados ceden y los dos lados lo cuentan.', [cash(-0.125, 'salDrivers'), relD(1)]), op('no', 'Sostener la lectura de Finanzas', 'Tenés dos años de argumentos.', [relD(-9), mor(-6, D), board(1)])] }),

  ev('resistencia', s => si(temporada(s) && entre(s, 4, 6), 0.9), PIL, 'decision', ['¿Me dejás correr una de resistencia?', 'Veinticuatro horas'],
    'Me invitaron a compartir un prototipo en una carrera de 24 horas. No choca con ninguna fecha nuestra: cae en un fin de semana libre después del {proximoGp}. El equipo es serio y el seguro lo pagan ellos.\n\nSé lo que vas a decir. Yo también lo diría. Pero siempre corrí a solas y me gustaría, una vez, entregarle el auto a otra persona y que siga.',
    { actors: titular(d => d.career.starts > 40), cd: 700, choices: [op('si', 'Que vaya', 'Vuelve con ganas o vuelve con una costilla menos.', [mor(9, D), relD(8), fat(8, D), board(-2)]), op('no', 'Que no', 'Está en el contrato, cláusula 9. Lo sabe.', [mor(-6, D), relD(-5)]), op('invierno', 'Decirle que en el receso lo hablan', 'Lo va a anotar.', [relD(3), mor(1, D)])] }),

  ev('sauna', s => si(temporada(s) && proximaEs(s, 'singapore', 'lusail', 'miami', 'mexico', 'sepang'), 2), de('preparador'), 'driver', 'Preparación para el calor de {proximoLugar}',
    'Armé una sauna en el gimnasio con dos estufas y una lona. {pilotoApellido} pedalea ahí adentro 45 minutos por día. En {proximoLugar} va a perder unos tres litros de agua en la carrera; prefiero que el cuerpo se entere antes.\n\n{companeroApellido} dice que ya tiene costumbre y no viene. Le dejé una llave.', { ...uno, cd: 300, effects: [fat(-4, D), conf(2, D)] }),

  ev('arroz', s => si(relacion(s) > 15 && temporada(s) && hechas(s) > 0, 1), voz('cook'), 'driver', '{pilotoApellido} y {companeroApellido} cocinaron',
    'Bueno, «cocinaron». {pilotoApellido} quemó el ajo dos veces y {companeroApellido} puso sal en el lugar donde ya había sal. El arroz quedó como cemento de contacto.\n\nLo comieron igual, de pie, riéndose de la clasificación de {ultimoLugar}. Prohibí que lo hagan otra vez. Que lo hagan otra vez.', { actors: pareja, cd: 700, effects: [mates(6), uni(3), mor(3, 'both')] }),

  ev('embrague', s => si(temporada(s) && diasGp(s) <= 9, 0.6), DEPOR, 'decision', 'Una largada en dos tiempos',
    '{pilotoApellido} quiere probar en {proximoLugar} una largada distinta: soltar el embrague en dos tiempos en vez de uno. En el simulador gana posiciones en cuatro de cada diez. En otras cinco queda igual y en una patina.\n\nDice que con cuatro alcanza.',
    { ...uno, cd: 500, choices: [op('viernes', 'Que la practique el viernes y decidimos', 'Gasta embrague y ordena la discusión.', [conf(3, D), cash(-0.02, 'manufacture')]), op('no', 'La largada de siempre', 'Predecible, para nosotros y para el de atrás.', [conf(-1, D), relD(-2)]), op('confiar', 'Que decida {g:piloto|él|ella} en la grilla', 'Le das toda la responsabilidad en el peor segundo del domingo.', [conf(6, D), pres(2), relD(4)])] }),

  ev('carta-nene', s => si(temporada(s), 0.5), de('digital'), 'press', '{pilotoApellido} contestó una carta a mano',
    'Un chico de once años le escribió a {pilotoApellido} para preguntarle cómo se hace para no tener miedo en la montaña rusa. Le contestó con lapicera: «se tiene, pero mirando la curva que sigue».\n\nLa madre publicó la carta. Nosotros no hicimos nada, que es la mejor estrategia digital que tuvimos en el año.', { ...uno, cd: 1200, effects: [fans(2), mor(1, D)] }),

  ev('sin-confianza', s => si(temporada(s) && hechas(s) >= 4 && pilotos(s).some(d => d.confidence < 40), 2.2), PIL, 'decision', 'No encuentro la vuelta',
    'Voy a decirlo una vez. En {ultimoLugar} hice la misma curva de tres maneras y ninguna era mía. Freno pensando. Antes no pensaba.\n\nNo es el auto, o no es sólo el auto. {companeroApellido} usa el mismo y no le pasa. ¿Tenés alguna idea que no sea «ya va a venir»?',
    { actors: titular(d => d.confidence < 40), cd: 200, choices: [op('viejo', 'Un día de pista con un auto de hace dos años, sin cronómetro', 'Cuesta plata y no mejora ningún número. Justamente.', [cash(-0.3, 'other_out'), conf(10, D), mor(5, D)]), op('datos', 'Mirar cada frenada con Rendimiento', 'Va a encontrar el error. Va a pensar todavía más.', [conf(3, D), fat(3, D)]), op('presion', 'Decirle que el asiento se gana todos los domingos', 'A algunos los despierta.', [conf(-6, D), pres(4), relD(-7)])] }),

  ev('numero', s => si(entre(s, 11, 12), 0.7), PIL, 'decision', 'Quiero cambiar de número',
    'El reglamento ahora permite cambiarlo y quiero hacerlo para {anioProx}. El que tengo me lo dieron porque era el que quedaba. El que quiero es el del karting con el que gané mi primera carrera, con una rueda pinchada, además.\n\n{comercial} me avisó que hay 40.000 gorras impresas.',
    { ...uno, cd: 2500, choices: [op('si', 'Que lo cambie', 'Las gorras se liquidan. El número queda.', [mor(6, D), relD(5), cash(-0.6, 'merch'), fans(1)]), op('despues', 'Pedirle que espere un año', 'Se venden las gorras. El karting puede esperar.', [relD(-3), mor(-2, D)])] }),

  ev('acompanante', s => si(temporada(s) && diasGp(s) <= 10 && hechas(s) > 0 && vuelvePorRuta(s), 1.4), voz('truckDriver'), 'driver', 'Viajó {pilotoApellido} en mi camión',
    'Me pidió venir en el camión desde {ultimoLugar}. Nueve horas. Trajo su almohada. Habló las primeras dos, durmió cuatro y las últimas tres me hizo preguntas sobre el peso de los ejes.\n\nEn la aduana le pidieron el documento y le preguntaron la profesión. Dijo «acompañante».', { ...uno, cd: 1200, effects: [fab(3), mor(3, D), uni(2)] }),

  ev('microfono', s => si(temporada(s) && hechas(s) >= 5, 0.9), voz('pressChief'), 'decision', '{pilotoApellido} se levantó de una entrevista',
    'A la cuarta pregunta sobre {companeroApellido} se sacó el micrófono, lo apoyó con mucha educación en la mesa y se fue. Duró seis minutos de los veinte pactados. El canal quiere emitir los seis.\n\nPuedo ofrecerles otra entrevista a cambio de que no salga. O puedo dejar que salga: la verdad es que las cuatro preguntas eran la misma.',
    { ...uno, cd: 500, choices: [op('cambiar', 'Ofrecer otra entrevista', 'No se emite. {pilotoApellido} tiene que volver a sentarse ahí.', [relD(-4), rep(0.5)]), op('salga', 'Que salga', 'Mitad del público le da la razón. La otra mitad ve un portazo.', [fans(0.5), relD(3), pres(2)]), op('vos', 'Ir vos en su lugar', 'Te van a preguntar por los dos.', [relD(5), fat(4, 'manager')])] }),

  ev('karting-lluvia', s => si(faltan(s) > 0 && diasGp(s) >= 7, 0.6), de('preparador'), 'driver', 'Noventa vueltas bajo la lluvia',
    'Alquilé el kartódromo de {sede} porque llovía. {pilotoApellido} dio 90 vueltas con gomas lisas, sin tiempo ni cámaras. Buscaba la trayectoria del agua, por afuera, por donde nadie pasa.\n\nTerminó con las manos azules y pidió diez más. Un empleado del lugar me preguntó si tenía experiencia.', { ...uno, cd: 600, effects: [conf(5, D), fat(2, D)] }),

  ev('orden-cumplida', s => si(temporada(s) && hechas(s) > 0 && player(s).teamOrders !== 'none' && relacion(s) < 20, 1.2), PIL, 'decision', 'Sobre las órdenes de equipo',
    'En {ultimoLugar} hice lo que está escrito que hay que hacer. Quiero que conste en algún lado, y que cuando la situación sea al revés yo voy a estar escuchando la radio de {companeroApellido} con mucha atención.\n\nSi la regla es para los dos, no tengo nada más que decir. Si no, preferiría enterarme ahora.',
    { ...uno, cd: 260, choices: [op('dos', 'Confirmarle que la regla es para los dos', 'Si el próximo caso llega y no se cumple, este correo vuelve.', [relD(5), mor(2, D), relD(-1, D2)]), op('depende', 'Contestarle que depende de la carrera', 'Es verdad. No es lo que preguntó.', [relD(-5), mor(-3, D)]), op('escrito', 'Poner la regla por escrito y que la firmen los dos', 'Papeles en un deporte de tres segundos.', [mates(3), relD(2), uni(1)])] }),

  ev('sin-agua', s => si(ultimaEn(s, 'singapore', 'lusail', 'miami', 'mexico', 'cota', 'interlagos'), 1.4), de('medica'), 'driver', 'El bidón de {pilotoApellido}',
    'El sistema de agua del auto falló temprano en {ultimoLugar} y {pilotoApellido} no lo dijo por radio hasta que terminó. Se bajó con dos kilos y medio menos y con las pulsaciones en 170.\n\nLe pregunté por qué no avisó. «Porque me iban a hacer parar.» Le expliqué qué les pasa a los riñones. Asintió como asiente quien va a hacer lo mismo la próxima.', { ...uno, cd: 500, effects: [fat(12, D), fab(1)] }),

  ev('numero-redondo', s => si(temporada(s) && pilotos(s).some(redondo), 1.5), COMER, 'driver', 'Los {n} de {pilotoApellido}',
    '{pilotoApellido} está por llegar a {n} Grandes Premios. Preparé una torta con forma de volante, un video y un cartel de seis metros. Me pidió que no haya nada de eso.\n\nCancelé el video y el cartel. La torta ya estaba. Pasó dos veces por al lado, a mirarla.', { actors: titular(redondo), vars: (s, a) => ({ n: Math.ceil((s.drivers[a.driver ?? '']?.career.starts ?? 50) / 50) * 50 }), cd: 700, effects: [fans(1), mor(2, D)] }),

  ev('arriba-de-la-meta', s => si(contraMeta(s) >= 2 && hechas(s) >= 5, 1.4), PIL, 'driver', 'Una cosa que no se dice',
    'Miré la tabla: vamos {pos}.º. A principio de año me dijiste que con {objetivo}.º estábamos conformes y yo te dije que sí con la cabeza y por dentro pensé cualquier cosa.\n\nTenías razón vos y un poco yo también. En {proximoLugar} no levantemos el pie.', { ...uno, cd: 400, effects: [mor(4, D), relD(4), pres(1)] }),

  ev('dos-turnos', s => si(temporada(s) && relacion(s) < 0, 0.8), de('preparador'), 'decision', 'Dos turnos de gimnasio',
    '{pilotoApellido} me pidió pasar su turno a las siete para no cruzarse con {companeroApellido}. {companeroApellido} me pidió lo mismo, a las siete, por la misma razón.\n\nTengo un solo gimnasio y un solo siete de la mañana.',
    { actors: pareja, cd: 500, choices: [op('juntos', 'A las siete los dos, juntos', 'O se matan o se saludan.', [mates(3), mor(-3, 'both')]), op('sorteo', 'Una semana cada uno', 'Administrás el problema.', [mates(-1)]), con(op('escalar', 'Ejercicios de a dos: uno sostiene las pesas del otro', 'Joaquín tiene un sentido del humor particular.', [mates(5), mor(-1, 'both')]), 'Hoy {companeroApellido} sostuvo 90 kilos sobre el pecho de {pilotoApellido} durante cuarenta segundos. Nadie habló. Fue la reunión más productiva del mes.')] }),
];
