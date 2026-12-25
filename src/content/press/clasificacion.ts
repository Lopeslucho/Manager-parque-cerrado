/** Después de clasificar primeros. El motor sólo abre esta rueda con la pole. */
import { D, D2, fab, fans, mor, pres, relT, rep, uni } from '../fx';
import { B, C, E, H, p, type Pregunta } from './_kit';

export const CLASIFICACION: Pregunta[] = [
  p('q-pole', 'quali', '', 'horquilla previa', 6, 'Pole de {poleman} en {poleLugar} por {poleDif}. ¿De dónde salió esa vuelta?', [
    C('De la última salida. Bajó dos grados el asfalto y salimos cuando nadie quería salir.', '{equipo} esperó dos grados y se llevó la pole', fab(3), pres(-2)),
    B('Del auto. Hoy era para nosotros desde el viernes.', '{jefe}: la pole «era para nosotros desde el viernes»', fans(1.5), pres(3), fab(2)),
    H('De un sector que hizo una sola vez en el fin de semana. Que haya sido ahora es para estudiarlo.', 'La vuelta que a {equipo} le salió una sola vez', rep(0.5), mor(2)),
  ]),
  p('q-primera-pole', 'quali', '', 'vespertino horquilla', 12, 'Es la primera pole de {poleman}. ¿Cómo se duerme antes de largar primero por primera vez?', [
    C('Mal, pero en la cama a las diez. Ya le pedí que apague el teléfono.', '{equipo} mandó a dormir a su primera pole', mor(3), pres(-2)),
    B('Que no duerma. Que la disfrute y mañana la defienda.', '{jefe}: «Que la disfrute y mañana la defienda»', mor(5), fans(1.5), pres(3)),
    H('No sé. Yo tampoco voy a dormir.', '{jefe}, antes de largar primero: «Yo tampoco voy a dormir»', fans(1.5), rep(0.5)),
  ], 'primeraPole'),
  p('q-ritmo', 'quali', '', 'tercera carga', 5, 'En una vuelta están adelante. ¿Con el tanque lleno también?', [
    C('Las tandas del viernes fueron buenas. No mejores que las de todos, pero buenas.', '{equipo} confía en su ritmo de carrera', pres(-1)),
    H('Ahí estamos segundos o terceros. Por eso era tan importante largar adelante.', '{jefe} avisa: en carrera «estamos segundos o terceros»', rep(1), mor(-1)),
    B('También. Mañana se van a cansar de ver el auto de atrás.', '{jefe} promete una carrera desde adelante', fans(1.5), pres(4), mor(2)),
    E('Mañana lo vemos.', '{jefe} no habló del ritmo de carrera'),
  ]),
  p('q-largada', 'quali', '', 'tercera horquilla', 4, 'Largan primeros en {poleLugar}. ¿Qué es lo que puede salir mal en los primeros doscientos metros?', [
    C('El embrague, la goma fría y el vecino. Practicamos las tres.', '{equipo} ensayó «el embrague, la goma fría y el vecino»', pres(-1), fab(1)),
    H('Que gastemos la batería de entrada. Nos pasó hace poco.', '{jefe} teme repetir un error de largada', rep(0.5)),
    B('Nada, si hace lo que hizo en los ensayos.', '{jefe}, sobre la largada: «Nada puede salir mal»', pres(3), mor(2)),
  ]),
  p('q-companero', 'quali', 'd', 'chicana previa', 6, '{pilotoApellido} quedó a {detrasQ} de {companeroApellido}, que hizo la pole. ¿Qué le pasó?', [
    C('Tráfico en la última curva. Largando desde ahí, igual puede pelear el podio.', '{jefe} explicó la clasificación de {pilotoApellido}', mor(3, D)),
    H('No encontró la vuelta. Le va a doler esta noche y mañana se le pasa.', '{pilotoApellido} «no encontró la vuelta»', mor(-2, D), rep(0.5)),
    B('Ahora tiene un trabajo: cuidarle la espalda al que larga primero.', '{pilotoApellido} tendrá que «cuidar la espalda»', mor(-6, D), uni(-2), mor(2, D2)),
  ], 'detrasQ clasifico>=2'),
  p('q-rival', 'quali', 't', 'cordolo row', 4, 'En el box de {rival} se preguntan cuánta nafta llevaban en esa vuelta. ¿Qué contesta?', [
    C('Que la nafta la pesa la FIA.', '{jefe}: «La nafta la pesa la FIA»', relT(-1), fans(1)),
    B('Que la foto quedó muy linda.', '«La foto quedó muy linda»', relT(-4), fans(2.5)),
    H('Es lo que preguntaría yo si hubiera quedado atrás.', '{jefe} entiende la pregunta de {rival}', relT(2), rep(0.5)),
  ]),
  p('q-lluvia-manana', 'quali', '', 'horquilla tercera', 3, 'La previsión para la carrera cambió varias veces hoy. ¿La pole vale lo mismo si llueve?', [
    C('Vale por la visibilidad. El que larga primero es el único que ve la pista.', '{jefe}: con lluvia, el primero «es el único que ve la pista»', pres(-1)),
    H('Vale menos. En seco éramos los más rápidos y con agua empezamos de cero.', '{equipo} prefiere una carrera seca', rep(0.5)),
    B('Que llueva, que truene. Largamos primeros.', '«Que llueva, que truene»: {equipo} larga primero', fans(1), pres(2)),
  ]),
  p('q-conversion', 'quali', '', 'vespertino previa', 5, 'Van {poles} poles en el año y {victorias|victoria|victorias}. ¿Por qué se les escapan los domingos?', [
    C('Porque el sábado hay que hacer una vuelta buena y el domingo cincuenta. Estamos trabajando en las otras cuarenta y nueve.', '{equipo} trabaja «en las otras cuarenta y nueve vueltas»', fab(1), pres(-1)),
    H('Nos comemos las gomas de atrás. No es ningún secreto.', '{jefe} reconoce el problema de los domingos', rep(1), mor(-1)),
    B('Mañana me lo volvés a preguntar.', '{jefe} se jugó la respuesta para mañana', pres(4), fans(0.5)),
  ], 'poles>=3 victorias'),
];
