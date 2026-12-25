/** Mitad de año: contratos, versiones y butacas. */
import { board, conf, D, fab, fans, flag, leak, mor, pres, relT, rep, spon, T, uni } from '../fx';
import { A, B, C, E, H, p, type Pregunta } from './_kit';

export const MERCADO: Pregunta[] = [
  p('m-lista', 'silly', '', 'chicana cordolo', 5, '¿Cuántos nombres hay en la lista de {equipo} para {anioProx}?', [
    C('Los dos que ya corren. El resto es papel de diario.', '{jefe}: en la lista «hay dos nombres, los que ya corren»', mor(4), flag('said.driverSafe', 0.5)),
    H('Cinco. Siempre son cinco, incluso cuando no pienso cambiar a nadie.', '{jefe} y su lista de cinco nombres', mor(-3), rep(0.5), leak(1)),
    E('No hago listas.', '{jefe} dice que no hace listas', pres(1)),
  ]),
  p('m-decision', 'silly', '', 'vespertino chicana', 5, '¿Cuándo va a anunciar la dupla del año que viene?', [
    C('Cuando esté firmada. Prefiero llegar tarde y con las dos firmas.', '{equipo} anunciará su dupla «con las dos firmas»', pres(-1)),
    B('Antes del receso.', '{jefe} promete dupla confirmada antes del receso', flag('said.lineup', 1), pres(3), fans(1)),
    H('Depende de alguien que todavía no me contestó.', '{jefe} espera una respuesta para cerrar la dupla', leak(3), mor(-4), rep(0.5)),
  ], 'hechas>=6'),
  p('m-representante', 'silly', 'd', 'chicana row', 6, 'El representante de {pilotoApellido} dijo que quiere «claridad». ¿La tiene?', [
    C('Se la doy a {g:piloto|él|ella}, en mi oficina, y no por los diarios.', '{jefe} le contestó al representante de {pilotoApellido}', mor(1, D), pres(-1)),
    H('Tiene razón en pedirla. Estamos tardando.', '{jefe} admite demoras con {pilotoApellido}', mor(4, D), rep(0.5), board(-1)),
    A('Claridad es una palabra cara cuando la usa un representante.', '{jefe}: «Claridad es una palabra cara»', fans(2), mor(-4, D)),
  ], 'contratoVence'),
  p('m-duelo-butaca', 'silly', 'd', 'tercera chicana', 6, '{pilotoApellido} tiene {pPuntos} puntos y {companeroApellido} {compPuntos}. ¿Con esos números se renueva?', [
    C('Los números son una parte. Trabajo con {g:piloto|él|ella} todos los días y ustedes ven dos horas cada quince días.', '{jefe} pide mirar más allá de los puntos de {pilotoApellido}', mor(5, D), pres(-1)),
    H('Con esos números se discute. No te voy a mentir.', '{jefe}: con los números de {pilotoApellido} «se discute»', mor(-6, D), board(2), rep(0.5)),
    B('Se renueva con lo que va a hacer, no con lo que hizo.', '{jefe} apuesta por {pilotoApellido}', mor(4, D), flag('said.driverSafe', 1), pres(2)),
  ], 'menosPuntos contratoVence'),
  p('m-experiencia', 'silly', '', 'vespertino escalon', 4, 'Para la butaca que se abre: ¿un veterano que no falla o un pibe que puede fallar?', [
    C('Depende del otro auto. Dos de lo mismo no funciona nunca.', '{jefe}: «Dos de lo mismo no funciona»', rep(0.5)),
    B('El pibe. Los errores se arreglan, la velocidad no se compra.', '{jefe} prefiere «al pibe que puede fallar»', fans(1.5), pres(1), mor(-1)),
    H('El veterano, si el año que viene hay reglas nuevas. Necesito a alguien que me diga la verdad del auto.', '{jefe} se inclina por la experiencia', board(1), rep(0.5)),
  ]),
  p('m-tentaron', 'silly', '', 'chicana', 5, 'Se escribió que otro equipo lo llamó a usted, no a un piloto. ¿Atendió?', [
    C('Atiendo siempre. Después corto.', '{jefe}: «Atiendo siempre, después corto»', fans(1), board(-1), pres(1)),
    B('Tengo trabajo acá para rato.', '{jefe} se queda en {equipo}', fab(4), board(2), pres(-1)),
    E('Hoy no hablo de mí.', '{jefe} no aclaró si lo llamaron', board(-3), fab(-2), leak(1)),
  ], 'pos<=5 hechas>=6'),
  p('m-rival-piloto', 'silly', 't', 'cordolo corde', 4, 'En {rival} están buscando piloto. ¿Le preocupa que miren para su box?', [
    C('Miran para todos lados, es lo que hay que hacer. Los contratos están para eso.', '{jefe}, sobre {rival}: «Miran para todos lados»', pres(-1), relT(1, T)),
    B('Que miren. Los míos leyeron la tabla.', '{jefe}: mis pilotos «leyeron la tabla»', fans(1), relT(-3, T), mor(2)),
    H('Un poco. Pagan muy bien.', '{jefe} teme la chequera de {rival}', rep(0.5), mor(-1), board(1)),
  ], 'hechas>=6'),
  p('m-pagador', 'silly season', '', 'balance chicana', 3, '¿Aceptaría un piloto que llegue con un patrocinador bajo el brazo?', [
    C('Si primero trae los tiempos, el patrocinador es una buena noticia.', '{jefe}: primero los tiempos, después la plata', spon(1), rep(0.5)),
    H('Sí. Hay años en los que esa plata paga el alerón de los dos.', '{jefe} admite que correría con un piloto que paga', board(2), rep(-0.5), mor(-1)),
    B('No. Acá se entra por la puerta del cronómetro.', '{equipo}: «Se entra por la puerta del cronómetro»', flag('said.payDriver', -1), fans(2), board(-1)),
  ]),
  p('m-reserva', 'silly', '', 'escalon previa', 4, '{reserva} espera sin correr. ¿Qué le dice cuando ve que se arman las duplas?', [
    C('Que siga viniendo al simulador. Cuando se necesite a alguien, se va a necesitar en dos horas.', '{equipo} le pide paciencia a su reserva', pres(-1)),
    H('Que busque. Yo también buscaría.', '{jefe} al reserva: «Yo también buscaría»', rep(1), leak(1)),
    B('Que tiene una butaca a su nombre. Falta saber en qué año.', 'La butaca «a su nombre» que espera el reserva de {equipo}', fans(0.5), mor(-3)),
  ]),
  p('m-ambiente', 'silly', 'd', 'chicana horquilla', 4, '{pilotoApellido} tiene contrato hasta {contratoHasta}. ¿Esos papeles aguantan un llamado de otro equipo?', [
    C('Aguantan. Los hicimos con calma y sin letra chica.', '{jefe} confía en el contrato de {pilotoApellido}', mor(2, D), flag('said.driverSafe', 1)),
    H('Un contrato te da tiempo para convencerlo de que se quede. Nada más.', '{jefe}: un contrato «te da tiempo, nada más»', rep(1), conf(1, D)),
    B('Que llamen y ven.', '{jefe} desafía a los que quieran a {pilotoApellido}', fans(1), pres(1), mor(2, D)),
  ], 'contratoHasta pPos<=8'),
  p('m-staff', 'silly', '', 'carga chicana', 4, 'El mercado de ingenieros se mueve más que el de pilotos. ¿Tienen asegurada la continuidad de {dt}?', [
    C('Está trabajando en el auto de {anioProx}. Me parece una buena respuesta.', '{jefe}: {dt} «está trabajando en el auto de {anioProx}»', flag('said.staff', 1), fab(1)),
    B('Nadie va a ofrecerle un proyecto mejor.', '{jefe} no teme perder a {dt}', flag('said.staff', 1), pres(2), fab(1)),
    H('Recibe llamados todos los meses. Uno es mío, para ver cómo anda.', '{jefe}: {dt} «recibe llamados todos los meses»', leak(1), rep(0.5), uni(1)),
  ]),
];
