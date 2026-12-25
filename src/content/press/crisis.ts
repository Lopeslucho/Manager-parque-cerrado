/** Cuando el equipo está en problemas y la sala se llena. */
import { board, fab, fans, fat, flag, leak, mor, pres, rep, spon, uni } from '../fx';
import { A, B, C, E, H, p, type Pregunta } from './_kit';

export const CRISIS: Pregunta[] = [
  p('c-renuncia', 'crisis', '', 'chicana vespertino', 9, ['Son {pos}.º y les pedían ser {meta}.º. ¿Pensó en dar un paso al costado?', '{hechas|carrera|carreras} y {puntos|punto|puntos}. ¿Es usted la persona indicada para arreglar esto?'], [
    C('No. Lo que hay que arreglar lo conozco mejor que nadie, porque lo rompí yo.', '{jefe}: «Lo que hay que arreglar lo rompí yo»', rep(1), board(1), pres(-1)),
    H('Lo pensé un domingo a la noche. El lunes había que hacer cosas y las hice.', '{jefe} pensó en irse «un domingo a la noche»', rep(1.5), fans(1), board(-3)),
    B('Ni un minuto. Vuelvan en octubre.', '{jefe} no se va: «Vuelvan en octubre»', pres(4), fans(1), mor(2)),
    E('Eso no me lo tiene que preguntar a mí.', '{jefe} le pasó la pregunta al directorio', board(-4), pres(3)),
  ]),
  p('c-fabrica', 'crisis', '', 'horquilla vespertino', 7, 'Hay gente en {sede} que se pregunta si va a tener trabajo en enero. ¿Qué le contesta?', [
    C('Que sí. Y que si eso cambia, se enteran por mí antes que por ustedes.', '{jefe} le habló a la fábrica: «Se enteran por mí»', fab(5), flag('said.jobs', 1), board(-1)),
    H('Que no lo sé. Les dije eso mismo el martes, en el comedor.', '{jefe}, en el comedor de {sede}: «No lo sé»', rep(1.5), fab(-3)),
    E('Es un tema interno.', '{jefe} no despejó las dudas de la fábrica', fab(-6), pres(2)),
  ]),
  p('c-auto-malo', 'crisis', '', 'carga tercera', 7, 'El {chasis} no mejora. ¿Se corrige o se tira?', [
    C('Se corrige. El problema está ubicado y es más chico de lo que parece desde afuera.', '{equipo} dice que el {chasis} se corrige', fab(2), pres(-1)),
    H('La base está mal. Lo que hagamos este año es para aprender qué no hacer.', '{jefe}: la base del {chasis} «está mal»', rep(1), fab(-3), mor(-4), flag('said.nextYear', 1)),
    B('En tres carreras es otro auto.', '{jefe}: en tres carreras el {chasis} «es otro auto»', pres(5), fans(1.5), board(1), fab(-1)),
  ]),
  p('c-directorio', 'crisis', '', 'chicana balance', 8, '¿Cuándo fue la última vez que el directorio llamó para felicitar?', [
    C('Llaman para preguntar, que es lo que tienen que hacer.', '{jefe} y los llamados del directorio', board(3), pres(-1)),
    H('No me acuerdo, y eso contesta la pregunta.', '{jefe}: «No me acuerdo, y eso contesta la pregunta»', rep(0.5), fans(1.5), board(-4)),
    B('Van a llamar pronto.', '{jefe} espera un llamado del directorio «pronto»', pres(3), board(1)),
  ], 'sinDirectorio'),
  p('c-pilotos', 'crisis', '', 'chicana horquilla', 6, '¿{piloto1Apellido} y {piloto2Apellido} todavía creen en este proyecto?', [
    C('Pregúntenles. Ayer se quedaron hasta las once mirando datos.', '{jefe}: los pilotos «se quedaron hasta las once»', mor(3), pres(-1)),
    H('Creen en la gente. En el auto, cada vez menos, y no los culpo.', '{jefe}: los pilotos creen «cada vez menos» en el auto', rep(1), mor(1), fab(-3)),
    B('El que no crea tiene la puerta abierta.', '{jefe} a sus pilotos: «La puerta está abierta»', mor(-7), board(2), fans(0.5), uni(-3)),
  ]),
  p('c-filtraciones', 'crisis', '', 'chicana', 5, 'Sabemos lo que se habló en la reunión del lunes. ¿Le preocupa quién lo cuenta?', [
    C('Me preocupa más que tengan razón en lo que cuentan.', '{jefe}, sobre las filtraciones: «Me preocupa que tengan razón»', rep(1), fans(1)),
    B('Voy a encontrar quién es.', '{jefe} va a buscar al que filtra', leak(-6), fab(-4), uni(-3)),
    E('En las reuniones de los lunes se habla del fin de semana.', '{jefe} no se dio por enterado de la filtración', pres(1), leak(1)),
  ]),
  p('c-patrocinadores', 'crisis', '', 'balance', 6, '¿Algún patrocinador pidió que saquen su nombre del auto?', [
    C('No. Piden resultados, igual que ustedes.', '{equipo} asegura que sus marcas se quedan', spon(3), pres(-1)),
    H('Uno preguntó cuánto le costaría. Le dije la verdad: mucho.', '{jefe} contó que una marca preguntó cuánto le cuesta irse', rep(0.5), spon(-5), fans(1), leak(2)),
    E('Los contratos son confidenciales.', '{jefe} se amparó en la confidencialidad', spon(-1), pres(1)),
  ]),
  p('c-arbitros', 'crisis', '', 'corde vespertino', 4, 'Con este presente, ¿siente que los árbitros del deporte los miran distinto que a los grandes?', [
    C('Los comisarios miran autos. Los nuestros se ven más cuando se cruzan.', '{jefe} no acusa a los comisarios', rep(0.5), pres(-1)),
    A('Sí. Y no soy el único que lo dice, soy el único que lo dice acá.', '{jefe}: «Soy el único que lo dice acá»', fans(2.5), pres(2), { type: 'relFIA', value: -6 }),
    H('En la duda, puede ser. Pero hoy no es nuestro problema principal.', '{jefe}: los comisarios «no son el problema principal»', rep(1)),
  ], 'pos>=7'),
  p('c-dormir', 'crisis', '', 'horquilla goma', 5, 'Trae cara de no haber dormido. ¿Quién le dice que pare?', [
    C('Mi gabinete, que me apaga la luz de la oficina.', 'A {jefe} le apagan la luz de la oficina', fat(-4, 'manager'), fans(1)),
    H('Nadie, y es un error. Se lo digo a todos y no lo hago yo.', '{jefe}: «Es un error y no lo corrijo»', rep(1), fans(1), fat(-2, 'manager')),
    B('Duermo cuando sumamos puntos.', '«Duermo cuando sumamos puntos»', fans(1.5), fat(3, 'manager'), pres(2)),
  ]),
  p('c-culpa', 'crisis', '', 'chicana row', 6, 'Si tuviera que poner un solo nombre al lado de este mal momento, ¿cuál pone?', [
    C('El mío. Es para lo que me pagan.', '{jefe} puso su propio nombre', rep(2), fab(5), mor(2), board(-1)),
    H('Ninguno. Hay una decisión de noviembre que tomamos entre seis, y ahí empezó todo.', 'La decisión de noviembre que persigue a {equipo}', rep(0.5), fab(-1)),
    A('El del que redactó la mitad de este reglamento.', '{jefe} le echó la culpa al reglamento', fans(1), { type: 'relFIA', value: -5 }, pres(1)),
  ]),
  p('c-ocho-carreras', 'crisis', '', 'tercera previa', 6, 'Quedan {faltan} carreras. ¿Qué tendría que pasar en la próxima para que considere que cambió algo?', [
    C('Terminar con los dos autos y entender por qué terminamos donde terminamos.', '{equipo} pide poco: «Terminar y entender»', pres(-3), mor(1)),
    B('Sumar con los dos.', '{jefe} se puso una vara: «Sumar con los dos»', pres(4), mor(1), flag('said.win', 0.5)),
    H('Que en una curva, una sola, seamos los mejores. Hoy no tenemos ninguna.', '{jefe}: «Hoy no tenemos ninguna curva»', rep(1), fab(-2)),
  ], 'faltan>=2'),
];
