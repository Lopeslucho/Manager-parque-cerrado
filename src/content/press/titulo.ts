/** Últimas fechas con el campeonato a tiro. */
import { board, D, D2, fab, fans, flag, mates, mor, pres, relT, rep, uni } from '../fx';
import { A, B, C, E, H, p, type Pregunta } from './_kit';

export const TITULO: Pregunta[] = [
  p('ti-lider', 'title', 'd', 'vespertino horquilla', 9, '{pilotoApellido} lidera por {ventajaLider|punto|puntos} con {faltan|carrera|carreras} por correr. ¿Se corre a ganar o a no perder?', [
    C('A sumar. El que sale a no perder termina cuidándose de todo y chocando con el que menos esperaba.', '{equipo} pide a {pilotoApellido} «sumar» y nada más', mor(2, D), pres(-3)),
    B('A ganar. Es la única forma que conoce y no se la voy a cambiar ahora.', '{jefe}: {pilotoApellido} «va a salir a ganar»', mor(4, D), fans(2), pres(4)),
    H('Yo quisiera que salga a no perder. No me va a hacer caso.', '{jefe} y el consejo que {pilotoApellido} no va a seguir', rep(0.5), fans(1), mor(1, D)),
  ], 'pPos=1 ventajaLider'),
  p('ti-persigue', 'title', 'd', 'vespertino tercera', 9, '{pilotoApellido} está a {difLider|punto|puntos} con {faltan|carrera|carreras} por delante. ¿Cuántas tiene que ganar?', [
    C('La que viene. Después hacemos la cuenta de nuevo.', '{equipo} no saca cuentas: «La que viene»', pres(-2), mor(1, D)),
    B('Todas. Y puede.', '{jefe}: {pilotoApellido} «puede ganarlas todas»', flag('said.title', 1), mor(5, D), fans(2), pres(5)),
    H('No depende sólo de {g:piloto|él|ella}. Necesitamos que el otro tenga un domingo malo, y casi no los tuvo.', '{jefe}: el título «no depende sólo de nosotros»', rep(1), mor(-2, D)),
  ], 'difLider<=60 pPos<=3'),
  p('ti-companero-ayuda', 'title', 'd', 'chicana row', 8, 'Si {pilotoApellido} necesita el puesto de {companeroApellido} en la última vuelta, ¿lo va a tener?', [
    C('Eso se habló en agosto, con los dos sentados. No hace falta decirlo por radio.', '{equipo} ya habló en agosto de la ayuda a {pilotoApellido}', uni(3), mates(1), pres(-2)),
    B('Sí.', '{jefe} no dudó: {companeroApellido} ayudará a {pilotoApellido}', board(3), mor(4, D), mor(-5, D2), uni(-1), flag('said.equalStatus', -1)),
    H('No sé si lo haría. Y no sé si yo lo haría en su lugar.', '{jefe} duda de que {companeroApellido} ceda el puesto', rep(1), uni(-3), mor(-2, D)),
  ], 'pPos<=3 compPuntos'),
  p('ti-dijo', 'title', '', 'vespertino chicana', 9, 'A principio de año dijiste «{dijo_title}». ¿Lo tienen pegado en alguna pared de la fábrica?', [
    C('En la mía, no. Los ingenieros sí, y le sacaron una foto a mi cara de ese día.', 'La frase de {jefe} que los ingenieros pegaron en la pared', fab(3), pres(-2)),
    B('Está en la puerta del comedor. Se lee todos los días.', 'La promesa de {jefe}, en la puerta del comedor', fab(3), fans(1.5), pres(3)),
    H('Me arrepentí a la semana. Ahora ya no.', '{jefe} se arrepintió de su frase «a la semana»', rep(1), fans(1)),
  ], 'dijoV_title>0'),
  p('ti-constructores', 'title', '', 'balance previa', 6, 'Quedan {faltan|carrera|carreras} y en constructores la diferencia con {punteroEquipos} es de {difPuntero|punto|puntos}. ¿Cuál de los dos títulos le firman primero?', [
    C('El de constructores lo cobran setecientas personas. El otro lo levanta una.', '{jefe} prefiere el título «que cobran setecientas personas»', fab(5), board(3), mor(-2)),
    H('El de pilotos. Es el que se acuerda la gente, y yo también soy gente.', '{jefe} elige el título de pilotos', rep(0.5), mor(4), board(-1), fans(1)),
    B('Los dos. No me haga elegir a esta altura.', '{jefe} quiere «los dos»', pres(4), fans(1.5)),
  ], 'difPuntero<=90 difPuntero>=1'),
  p('ti-nervios', 'title', 'd', 'horquilla goma', 6, '¿En qué le nota los nervios a {pilotoApellido}?', [
    C('En que pregunta la hora. Nunca le importó la hora.', '{pilotoApellido}, el piloto que ahora pregunta la hora', fans(1), mor(1, D)),
    B('No los tiene. Los tiene el que lo corre de atrás.', '{jefe}: los nervios «los tiene el que lo corre»', mor(3, D), pres(2)),
    H('En la segunda vuelta de cada tanda frena un poco antes. Ya lo hablamos.', '{jefe} detectó los nervios de {pilotoApellido} en la telemetría', rep(0.5), mor(-2, D)),
    E('En nada que le vaya a contar a usted.', '{jefe} se guardó los nervios de {pilotoApellido}', fans(0.5)),
  ], 'pPos<=3'),
  p('ti-rival-juego', 'title', 't', 'cordolo corde', 7, 'En {rival} dicen que la presión la tienen ustedes. ¿Es un cumplido?', [
    C('Es lo que hay que decir en esta época. El año que viene lo diré yo.', '{jefe} conoce el juego de {rival}', relT(1), pres(-1)),
    B('La tenemos. Prefiero esto a mirarlo desde el otro lado.', '{jefe}: «Prefiero esta presión»', fans(1.5), pres(2), mor(1)),
    A('Que se ocupen de los puntos que dejaron en el camino.', '{jefe} le respondió a {rival}', relT(-6), fans(2.5), pres(1)),
  ]),
  p('ti-motor-nuevo', 'title', '', 'carga tercera', 6, 'Con {faltan} fechas, ¿se arriesgan a una sanción por montar un motor fresco?', [
    C('Tenemos un plan desde hace un mes y no lo cambia una tabla.', '{equipo} no cambia su plan de motores', pres(-1)),
    H('Si hay que hacerlo, en una pista donde se pueda pasar. No es ésta.', '{jefe} no descarta una sanción por motor', rep(0.5), pres(1)),
    E('Se van a enterar el viernes, con los documentos.', 'El misterio del motor de {equipo}, hasta el viernes', pres(1)),
  ], 'faltan>=2'),
  p('ti-ultima', 'title', 'd', 'vespertino horquilla', 14, 'Última carrera del año y {pilotoApellido} puede ser campeón. ¿Qué se le dice a alguien en la grilla?', [
    C('Nada. Le doy la mano y me voy rápido, antes de que se me note.', '{jefe}: «Le doy la mano y me voy, antes de que se me note»', mor(3, D), fans(2), rep(1)),
    B('Que lo vaya a buscar.', '«Que lo vaya a buscar»: el mensaje para {pilotoApellido}', mor(5, D), fans(2.5), pres(3)),
    H('Que pase lo que pase el lunes hay asado y está invitado.', 'Pase lo que pase, {pilotoApellido} tiene asado el lunes', mor(6, D), fans(2), pres(-3)),
  ], 'faltan=1 pPos<=3'),
  p('ti-legado', 'title', 'd', 'vespertino corde', 5, '{pilotoApellido} ya sabe lo que es ser campeón. ¿Este título sería distinto?', [
    C('Todos son distintos. En éste, el auto no fue el mejor durante medio año.', '{jefe}: este título de {pilotoApellido} «sería distinto»', mor(3, D), fab(-1)),
    B('Sería el mejor de todos.', '«Sería el mejor de todos»', mor(4, D), fans(1.5), pres(2)),
    H('Para {g:piloto|él|ella}, no sé. Para mí, sí.', '{jefe}: «Para mí sería distinto»', rep(1), fans(0.5)),
  ], 'titulos pPos<=3'),
  p('ti-nunca', 'title', 'd', 'vespertino escalon', 7, '{pilotoApellido} nunca fue campeón. ¿En qué se diferencia de uno que sí lo fue?', [
    C('En que duerme un poco menos. En el auto no encontré ninguna diferencia.', '{jefe}: la diferencia de {pilotoApellido} con un campeón es el sueño', mor(4, D), pres(-1)),
    B('En dos o tres domingos. Es lo que falta.', '{jefe}: a {pilotoApellido} le faltan «dos o tres domingos»', mor(4, D), pres(3), fans(1)),
    H('El campeón sabe qué hacer cuando va perdiendo. {g:piloto|Él|Ella} lo está aprendiendo ahora, delante de todos.', '{pilotoApellido} aprende «delante de todos»', rep(0.5), mor(-1, D)),
  ], '!titulos pPos<=3'),
];
