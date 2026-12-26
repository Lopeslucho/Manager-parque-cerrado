/** Sucesos de la tribuna y de la vida de quien dirige: hinchas, ciudad, homenajes, libros y casa. */
import { COMER, DIRECT, RIVAL, de, voz } from '../cast';
import { contraMeta, crisis, daysOk, diasDesdeCarrera, directorio, entre, faltan, nadie, podio, pos, rival, sequia, si, temporada } from '../cond';
import { board, cash, conf, dev, fab, fans, fat, leak, legal, mor, op, pol, pres, relT, rep, spon, uni } from '../fx';
import type { EventDef, GameState } from '../types';
import { aquel, cierra, con, deja, enCurso, ev, tras } from './_kit';

const nuestro = (s: GameState): number => pos(s), ajeno = (s: GameState, id: string): number => [...s.season.teams].sort((a, b) => b.points - a.points).findIndex((x) => x.id === id) + 1;
const apostado = (s: GameState): string | undefined => { const k = Object.keys(s.flags).find((f) => f.startsWith('guion.apuesta.') && Number(s.flags[f]) > 0); return k?.slice('guion.apuesta.'.length); };
export const AFICION: EventDef[] = [
  ev('bandera-tribuna', s => si(temporada(s) && sequia(s) >= 3 && daysOk(s, 1, 4), 1.8), voz('pressChief'), 'press', ['Una sábana de doce metros en la tribuna', '«Devuelvan el equipo»'],
    'En {proximoLugar} colgaron una sábana de doce metros que dice «DEVUELVAN EL EQUIPO». Está bien pintada, tienen a alguien que sabe. Son los del club más viejo de {equipo}, los que viajan en micro.\n\nSeguridad puede sacarla en diez minutos. Las cámaras, en cinco. También podés cruzar la pista y hablar con ellos. Te van a filmar cuarenta teléfonos y no todos van a ser amables.',
    { cd: 500, choices: [op('cruzar', 'Cruzar y escucharlos', 'Una hora de pie, sin guion. Puede salir muy bien o ser el video del año.', [fans(3), rep(1.5), fat(6, 'manager'), pres(-2)]), op('sacar', 'Pedir que la saquen', 'La sábana desaparece. La foto de la sábana, no.', [fans(-3), spon(2), rep(-1)]), op('dejar', 'Dejarla colgada y no decir nada', 'Los pilotos la van a ver veinte veces por sesión.', [mor(-3), fans(-0.5), pres(2)])] }),

  ev('foro-acierta', s => si(temporada(s) && !!enCurso(s).pieza, 1.2), de('digital'), 'decision', ['En un foro dibujaron {pieza} antes de que exista', 'Usuario: tornillo_flojo'],
    'Un usuario que firma «tornillo_flojo» publicó un dibujo de cómo cree que va a ser {pieza}. Lo miraron tres ingenieros. Se quedaron callados. Le erró a un radio por dos milímetros.\n\nNo hay filtración: lo dedujo de fotos nuestras de {ultimoLugar}. Tiene 31.000 seguidores y, por los horarios en que escribe, trabaja de noche en otra cosa.',
    { actors: nadie, vars: enCurso, cd: 2200, choices: [
      op('contratar', 'Ofrecerle trabajo', 'Alguien que mira así vale mucho. Puede que sólo sepa mirar.', [cash(-0.09, 'salEngineers'), leak(-1), deja('foro', 1)]),
      op('pedir', 'Pedirle por privado que lo baje', 'Lo va a bajar. Y va a saber que acertó.', [leak(3), fans(0.5)]),
      op('mentir', 'Publicar fotos retocadas desde ahora', 'Mucho trabajo para confundir a una persona. Los rivales también miran esas fotos.', [dev(-1), leak(-5), fans(-0.5)])] }),
  ev('foro-escritorio', s => si(tras(s, 'foro', 1, 60, 400), 4.5), de('simulacion'), 'info', 'tornillo_flojo se llama Haruka y tiene dos turnos menos',
    'La persona del foro era Haruka Obi, repositora nocturna en un supermercado. Le dimos un escritorio, dos monitores y las fotos de todos los rivales.\n\nAyer nos explicó, con capturas de {ultimoLugar}, por qué {rival} es tan rápido saliendo de las lentas. Lo comprobamos en el túnel y da. Pidió seguir publicando dibujos, de cualquier equipo menos del nuestro. Le dijimos que sí.', { actors: rival(true), effects: [dev(4), fab(3), fans(1), cierra('foro')] }),

  ev('libro-memorias', s => si(faltan(s) > 0 && s.manager.reputation > 35, 0.8), de('digital'), 'decision', ['Una editorial quiere tu libro', 'Trescientas páginas y un adelanto'],
    'Quieren tus memorias para fin de año. Pagan bien y ponen a quien las escriba: vos hablás, él ordena. Les interesa el capítulo de {equipo}. Usaron la palabra «íntimo» cuatro veces.\n\nEn el paddock se lee todo. Los que aparecen se buscan por orden alfabético y los que no aparecen se ofenden igual.',
    { cd: 2500, choices: [
      op('verdad', 'Contarlo como fue', 'Se va a vender. Vas a comer en mesas más vacías.', [rep(2), fat(5, 'manager'), deja('libro', 1)]),
      op('amable', 'Contarlo con cuidado', 'Un libro correcto. Los hay a montones.', [rep(0.5), fat(4, 'manager'), deja('libro', 2)]),
      op('despues', 'Escribirlo cuando ya no trabajes de esto', 'La editorial va a llamar todos los años.', [pol(1), fab(1)])] }),
  ev('libro-librerias', s => si(tras(s, 'libro', 1, 150, 500), 4), voz('pressChief'), 'press', 'Página 212',
    'El libro salió el martes y ya nadie habla de otra cosa que de la página 212. Es la de la reunión en la que se votó contra {equipo}. Están los nombres.\n\nDos jefes de equipo no saludan. Uno mandó flores. En la fábrica se lo prestan forrado con papel de diario. Vende muchísimo. Te piden una segunda parte.', { effects: [rep(2.5), pol(-7), fans(2), pres(4), cierra('libro')] }),
  ev('libro-mesa', s => si(tras(s, 'libro', 2, 150, 500), 3), voz('pressChief'), 'press', 'Una reseña de cuatro líneas',
    'Salió el libro. La reseña más larga tiene cuatro líneas y usa «agradable» dos veces. Se vendieron 900, de los cuales 200 los compró la fábrica de {sede}.\n\nUn dato: todos los jefes de equipo que aparecen te pidieron uno firmado. No sé de cuántos libros se puede decir eso.', { effects: [rep(0.5), pol(3), fab(1), cierra('libro')] }),

  ev('noches-en-casa', s => si(s.agenda.energy < 60 && faltan(s) > 0, 1.6), voz('cabinet'), 'decision', ['Cuarenta y una noches en lo que va del año', 'Tu casa manda saludos'],
    '21:40. Tres líneas. Uno: desde enero dormiste 41 noches en tu casa. Dos: la valija que está al lado de tu escritorio en {sede} no se desarmó desde {ultimoLugar}. Tres: tenés libre de jueves a sábado, si movemos cuatro reuniones.\n\nNo opino. Dejé los pasajes reservados hasta mañana a las diez.',
    { cd: 330, choices: [op('ir', 'Tres días en casa, con el teléfono apagado', 'Cuatro reuniones se van a hacer sin vos. Alguna va a salir distinta.', [fat(-18, 'manager'), dev(-1), pres(-3)]), op('medio', 'Ir con el teléfono prendido', 'Vas a estar en los dos lugares a medias.', [fat(-7, 'manager')]), op('no', 'Desarmar la valija y quedarte', 'Se trabaja bien en una fábrica vacía. {^gabinete} va a devolver los pasajes sin decir nada.', [dev(1.5), fat(6, 'manager'), fab(-1)])] }),

  ev('imitador', s => si(s.manager.reputation > 30, 0.6), de('digital'), 'decision', 'Hay alguien que te imita mejor que vos',
    'Un actor hace videos con tu voz, tu campera de {equipo} y tu manera de decir «vamos a mirar los datos». El último tiene cuatro millones de vistas. Es muy bueno: {dt} contestó un audio suyo creyendo que eras vos.\n\nLegales tiene lista la carta. Marketing tiene lista otra idea.',
    { cd: 2500, choices: [op('carta', 'Mandar la carta', 'Tenés razón. Va a hacer un video con la carta.', [fans(-1.5), rep(-1)]), op('invitar', 'Invitarlo a {proximoLugar} y grabar algo juntos', 'Hay que saber reírse. En un mal domingo, ese video vuelve.', [fans(2.5), rep(0.5), spon(3), pres(1)]), op('nada', 'No hacer nada', 'Se cansará. O no.', [fans(0.5)])] }),

  ev('pantalla-plaza', s => si(temporada(s) && daysOk(s, 4, 12), 0.7), de('edificio'), 'decision', 'La plaza de {sede} quiere una pantalla el domingo',
    'La intendencia me paró en la panadería. Quieren pasar el {gp} en la plaza, con pantalla grande. Ponen la luz y las sillas. Piden que {equipo} ponga la pantalla y mande a alguien.\n\nHay otra cosa que no dijeron y yo sí: en marzo votan si nos dejan ampliar el estacionamiento.',
    { cd: 700, choices: [op('todo', 'Pantalla, auto de exhibición y mecánicos firmando', 'Un domingo menos para seis personas que tienen pocos.', [cash(-0.06, 'marketing'), fans(2), fab(-1), rep(1), pol(1)]), op('pantalla', 'Sólo la pantalla', 'Cumplido. Van a preguntar por el auto.', [cash(-0.025, 'marketing'), fans(1)]), op('no', 'Decir que no llegamos', 'En la panadería va a haber silencio un par de semanas.', [fans(-1), pol(-1)])] }),

  ev('subasta-trucha', s => si(temporada(s) && diasDesdeCarrera(s) < 12, 0.6), de('legales'), 'decision', 'Setenta gorras firmadas por alguien que no sos vos',
    'En una subasta benéfica se vendieron setenta gorras de {equipo} «firmadas por la jefatura». La firma no es la tuya. Es mejor. Recaudaron 28.000 dólares para un hospital.\n\nLos compradores no lo saben. El hospital tampoco. Sé quién las hizo: trabaja en nuestro depósito y su letra figura en tres remitos.',
    { cd: 2500, choices: [op('firmar', 'Firmar setenta gorras y cambiarlas, una por una', 'Discreto. Vas a tener que practicar la firma falsa.', [fat(4, 'manager'), rep(1), cash(-0.004)]), op('echar', 'Despedir a quien falsificó', 'Correcto. Sus compañeros saben que la plata fue entera al hospital.', [fab(-6), legal(2)]), op('hablar', 'Hablar con él y ponerlo a organizar la próxima, con firmas de verdad', 'Hay quien va a decir que acá falsificar tiene premio.', [fab(3), uni(-1), fans(1)])] }),

  ev('apuesta-cocina', s => si(temporada(s) && faltan(s) >= 6 && faltan(s) <= 16, 1), RIVAL, 'decision', ['Una apuesta entre equipos', 'El que termina atrás cocina'],
    'Tu gente y la mía andan discutiendo desde {ultimoLugar} quién termina adelante. Hoy ustedes son {pos}.º. Propongo resolverlo como corresponde: el equipo que quede atrás en diciembre le cocina al otro, en su fábrica, con delantal y con los jefes sirviendo.\n\nY que se transmita, a beneficio. Avisame, así practico.',
    { actors: rival(true), cd: 700, choices: [op('si', 'Aceptar', 'Seiscientas personas pendientes de un puesto. Eso empuja, y también pesa.', [relT(5), fans(1.5), pres(2), uni(3), deja('apuesta', 1, '$team')]), op('no', 'Decir que no hay tiempo para esto', 'Es cierto. {^cocinero} ya había elegido el menú.', [relT(-1), fab(-2)])] }),
  ev('apuesta-ganada', s => { const q = apostado(s); return si(!!q && faltan(s) === 0 && nuestro(s) < ajeno(s, q!), 8); }, voz('cook'), 'info', 'Hoy no cociné',
    'Vinieron de {rival} con cuarenta kilos de carne y un delantal bordado. Su jefatura sirvió 640 platos y se quemó dos veces. No es fácil llevar cuatro a la vez.\n\nLa carne estaba seca. Nadie lo dijo. Se juntaron 90.000 dólares para el hospital y la gente de {equipo} se fue a casa a las once de la noche, cantando. Me dejaron el delantal.', { actors: aquel('apuesta', 'team'), effects: [fab(7), fans(2), relT(5), rep(1), cierra('apuesta', '$team')] }),
  ev('apuesta-perdida', s => { const q = apostado(s); return si(!!q && faltan(s) === 0 && nuestro(s) > ajeno(s, q!), 8); }, voz('cook'), 'info', 'Seiscientos platos en casa ajena',
    'Fuimos a {sedeRival}. Hice tortilla, que no falla. A vos te tocó servir la mesa de los ingenieros de {rival} y lo hiciste bien, salvo por la sopa.\n\nEn el micro de vuelta nadie habló hasta la mitad del viaje. Después {mecanico} dijo que la cocina de ellos es más chica que la nuestra, y con eso alcanzó para reírse un poco.', { actors: aquel('apuesta', 'team'), effects: [uni(4), fans(1.5), relT(7), fab(-2), cierra('apuesta', '$team')] }),

  ev('entradas-populares', s => si(entre(s, 11, 2), 0.7), COMER, 'decision', 'Cuánto sale una gorra',
    'La gorra de {equipo} cuesta 48 dólares. Fabricarla, siete. Un club de hinchas publicó las dos cifras una al lado de la otra y ahora la foto la tiene todo el mundo.\n\nSi la bajamos a 25 vendemos más y ganamos menos. Si no la tocamos, la tienda sigue pagando dos sueldos de ingeniería. Una marca me preguntó si pensamos «abaratar la imagen».',
    { cd: 1500, choices: [op('bajar', 'Bajarla a 25', 'Más gorras en la tribuna y menos plata en enero.', [cash(-0.6, 'merch'), fans(3), spon(-2)]), op('dejar', 'Dejarla en 48', 'La foto se va a olvidar. Quien no la pudo comprar, no.', [fans(-1.5)]), op('dos', 'Hacer una de 15 y una de 90', 'La de 15 se nota. Que se note es parte del problema.', [cash(0.2, 'merch'), fans(1), uni(-1)])] }),

  ev('estatua', s => si(podio(s) && diasDesdeCarrera(s) <= 8, 1), voz('pressChief'), 'press', 'La ciudad quiere darte la llave',
    'Después del podio de {ultimoLugar}, la intendencia de {sede} quiere entregarte la llave de la ciudad. Hay acto, banda y un discurso de cuarenta minutos que no es tuyo.\n\nEs el mismo día que la reunión del auto {anioProx}. {^dt} dice que podemos moverla. Lo dijo sin levantar la cabeza del plano.',
    { cd: 1500, choices: [op('acto', 'Ir al acto', 'Una llave que no abre nada y una ciudad contenta.', [fans(2), rep(1.5), dev(-1, 'nextCar')]), op('reunion', 'Ir a la reunión y mandar a alguien del taller a recibirla', 'La intendencia esperaba otra cara. El taller, no.', [fab(5), dev(1, 'nextCar'), fans(-0.5)]), op('mudar', 'Hacer el acto en la fábrica, media hora', 'Banda incluida. Nadie va a poder trabajar mientras toca la banda.', [fab(2), fans(1), dev(-1)])] }),

  ev('pasillo-despues', s => si(crisis(s) || contraMeta(s) < -1, 1), voz('chiefMechanic'), 'decision', 'Los muchachos preguntan si sabés',
    'Después de {ultimoLugar} nadie dijo nada en el camión. Eso es peor que los gritos. Los muchachos arman el auto igual de bien, pero ya no preguntan para qué.\n\nNo quieren un discurso. El último lo dio un gerente y todavía lo imitan. Quieren saber si vos sabés qué está mal. Si no sabés, también.',
    { cd: 400, choices: [op('nose', 'Bajar al taller y decirles que todavía no lo sabés', 'Hay a quien le tranquiliza y hay a quien le asusta.', [uni(5), fab(2), pres(1), mor(-1)]), op('plan', 'Mostrarles el plan completo, con fechas', 'Si una fecha no se cumple, la van a tener anotada.', [fab(4), uni(2), leak(3), pres(2)]), op('trabajo', 'Pedirles que confíen y sigan', 'Lo van a hacer. Cada vez con menos ganas.', [fab(-3), uni(-2)])] }),

  ev('carta-anonima-directorio', s => si(directorio(s) < 55 && temporada(s), 1.2), DIRECT, 'board', 'Una carta sin firma sobre tu gestión',
    'El directorio recibió una carta anónima de cuatro páginas sobre cómo se dirige {equipo}. Contiene dos datos ciertos, tres falsos y uno que sólo conocen seis personas.\n\n{^dueno} no le da importancia. Quiso que lo supieras hoy y por nosotros.',
    { cd: 1100, choices: [op('mostrar', 'Pedir la carta y contestarla punto por punto', 'Queda todo claro. También los dos datos ciertos.', [board(3), pres(3)]), op('buscar', 'Averiguar quién la escribió', 'Son seis personas. Cuando termines van a ser seis menos amigas.', [leak(-6), uni(-6), fab(-2)]), op('romper', 'Agradecer y no pedirla', 'Muestra seguridad. O que ya sabías lo que decía.', [board(-1), uni(2)])] }),

  ev('clase-abierta', s => si(entre(s, 3, 6) || entre(s, 9, 11), 0.6), voz('telemetry'), 'info', 'Dato: 61 personas quieren mi trabajo',
    'Dato: fui a contar qué hago a un curso de programación de {sede}. Esperaba doce personas y vinieron 61. Perdón por no avisar antes que iba.\n\nMe preguntaron si hace falta saber de autos. Dije la verdad, que yo aprendí a manejar el año pasado y rayé el portón. Dos trajeron un programa que ordena nuestras vueltas públicas mejor que el nuestro. Les pedí el código. Me lo dieron.', { cd: 1500, effects: [dev(1.5), fans(0.5)] }),

  ev('tatuaje', s => si(podio(s) || contraMeta(s) >= 1, 0.7), de('digital'), 'info', 'Se tatuó tu cara',
    'Un hincha de {proximoLugar} se tatuó tu cara en la pantorrilla. Debajo dice «VAMOS A MIRAR LOS DATOS», en gótico. Lo consultamos con tres personas y ninguna te reconoció: una dijo que era un cantante de tango y otra, un tío suyo.\n\nMandó la foto preguntando si puede venir a la fábrica. Le dije que sí. Conviene que te vayas preparando para mirarla con cariño.', { cd: 2500, effects: [fans(0.5), mor(1)] }),

  ev('silencio-tribuna', s => si(temporada(s) && diasDesdeCarrera(s) <= 6 && sequia(s) >= 2, 1), voz('truckDriver'), 'decision', 'Me pararon en el peaje para darme una carta',
    'El del peaje de la ruta 9 me vio la campera de {equipo} y me hizo bajar. Pensé que era por las luces. Me dio una carta para vos, tres hojas a mano. Dice que nos sigue desde los siete años y que éste es el primero en que apaga la televisión antes del final.\n\nNo insulta. Hace cuentas: las paradas, las estrategias, todo. La leí en la banquina, perdón. En la hoja dos tiene razón.',
    { cd: 1100, choices: [op('contestar', 'Contestarle a mano', 'Media noche. No cambia ningún resultado.', [fat(4, 'manager'), fans(1), fab(2)]), op('estrategia', 'Pasarle la hoja dos a Estrategia', 'Les va a caer mal que venga de un peaje. Es la pregunta que nadie hizo.', [conf(2), uni(-2), dev(1)]), op('guardar', 'Guardarla en el cajón', 'Hay cartas que se guardan para diciembre.', [pres(1)])] }),
];
