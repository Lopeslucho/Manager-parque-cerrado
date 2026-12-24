/** Historias del box: pilotos que no se hablan, mecánicos al límite, herramientas que se heredan. */
import { BOXES, DEPOR, PIL, PIL2, STF, de, voz } from '../cast';
import { binomio, contraMeta, esNuestro, faltan, hechas, historia, junto, nadie, pareja, paradaLenta, pilotos, player, relacion, si, siguenLosDos, temporada, titular } from '../cond';
import { D, D2, S, az, board, cash, conf, fab, fat, leak, mates, mor, op, pit, pres, relD, rep, uni } from '../fx';
import type { StorylineDef } from '../types';

const dosLados = historia({
  id: 'dos-lados', title: 'Dos lados del garaje', cooldownDays: 500, first: 'herramientas',
  weight: s => (temporada(s) && hechas(s) >= 3 && faltan(s) >= 4 && pilotos(s).length === 2 ? (relacion(s) < -15 ? 3 : relacion(s) < 10 ? 1.4 : 0) : 0), actors: pareja,
  stages: {
    herramientas: {
      delayDays: [1, 3], kind: 'staff', ...voz('chiefMechanic'), subject: ['Dejaron de prestarse las herramientas', 'Una línea de cinta en el piso'],
      body: ['Desde {ultimoGp} los del auto de {pilotoApellido} y los del auto de {companeroApellido} desayunan en mesas distintas. Ayer uno pidió una llave dinamométrica y le contestaron que usara la suya.\n\nNo es grave todavía. En dos carreras sí. Los pilotos no se miran y los muchachos copian.',
        'Alguien pegó cinta gris en el medio del garaje. De un lado {pilotoApellido}, del otro {companeroApellido}. Lo hicieron en broma. El problema es que nadie la cruza.\n\nVi esto en 2007, en otro equipo. Perdieron el campeonato por un punto.'],
      choices: [
        op('juntos', 'Sentar a los dos en tu oficina, juntos', 'Se dicen todo de una vez. Puede salir bien o quedar dicho para siempre.', [pres(2)], az('cara', 6, 'portazo', 4), { action: 'spendHours:1' }),
        op('separados', 'Hablar con cada uno por separado', 'Más lento. Cada uno va a querer saber qué te dijo el otro.', [relD(2), relD(2, D2), fat(3, 'manager')], 'datos'),
        op('cinta', 'Arrancar la cinta y decirles a los mecánicos que se terminó', 'Resuelve lo que se ve. Los pilotos siguen igual.', [uni(4), fab(1)], 'datos'),
      ],
    },
    cara: {
      delayDays: [1, 2], kind: 'driver', ...PIL, subject: ['Lo que hablamos'],
      body: ['Fue incómodo y sirvió. {companeroApellido} me dijo cosas que yo no sabía que hacía. Yo le dije otras.\n\nNo vamos a irnos de vacaciones, pero si me deja un auto de ancho yo se lo dejo también. Avisá vos en el box, que a mí no me creen.'],
      effects: [mates(10), uni(5)], next: 'datos',
    },
    portazo: {
      delayDays: [1, 2], kind: 'driver', ...PIL2, subject: ['No me sientes más en esa mesa'],
      body: ['Vine a hablar y {pilotoApellido} trajo una lista. Con vueltas y con curvas. Así no se conversa, así se declara.\n\nVoy a correr para el equipo. Para el otro lado del garaje no me pidas nada.'],
      effects: [mates(-10), mor(-4, D2), uni(-4)], next: 'datos',
    },
    datos: {
      delayDays: [7, 14], kind: 'decision', ...de('simulacion'), subject: ['{companeroApellido} pide que no se compartan sus datos'],
      body: ['Llegó el pedido por escrito: que la telemetría de {companeroApellido} no la vea el otro lado hasta después de la clasificación. Dice que descubre líneas el viernes y el sábado las tiene copiadas.\n\nTiene un punto. También es cierto que con los datos abiertos los dos ganamos dos décimas entre viernes y sábado, y que {pilotoApellido} ya se enteró.'],
      choices: [
        op('abiertos', 'Datos abiertos para los dos, siempre', 'Gana el equipo. Pierde quien descubre primero.', [relD(-5, D2), mor(-3, D2), uni(2)], 'toque'),
        op('sabado', 'Se abren recién después de la clasificación', 'Gana {companeroApellido}. La puesta a punto del sábado queda más floja en los dos autos.', [relD(5, D2), relD(-4), conf(-2)], 'toque'),
        op('ingenieros', 'Los ven los ingenieros, no los pilotos', 'Nadie queda contento y el trabajo sigue. Depende de que los ingenieros no hablen.', [mates(-2), leak(3)], 'toque'),
      ],
    },
    toque: {
      delayDays: [10, 20], kind: 'decision', ...DEPOR, urgent: true, expiresDays: 4, subject: ['Los dos en la misma curva', '«No me dejó lugar»'],
      body: ['Revisé la cámara de a bordo de {ultimoLugar} tres veces. {pilotoApellido} se tira tarde, {companeroApellido} cierra tarde. No se tocaron por el ancho de una mano. En la reunión dijeron la misma frase los dos, al mismo tiempo: «no me dejó lugar».\n\nLa próxima vez se tocan. Necesito una regla para el domingo y que la firmes vos, no yo.'],
      choices: [
        op('primero', 'Prioridad para {pilotoApellido}, que va mejor en la tabla', 'Orden claro y puntos ordenados. {companeroApellido} va a empezar a mirar otros equipos.', [mor(5), mor(-12, D2), relD(-10, D2), uni(-3)], 'cierreOrden', { action: 'setFirstDriver' }),
        op('libres', 'Corren libres, con una sola regla: no se tocan', 'Los dos lo aceptan. Si se tocan, la regla la rompieron en tu cara.', [mor(3, 'both'), pres(4)], az('cierreLimpio', 6, 'cierreToque', 4), { action: 'freeRacing' }),
        op('banco', 'El que toque al otro mira la carrera siguiente desde el muro', 'Asusta a los dos. Hay que estar dispuesto a cumplirlo.', [mor(-4, 'both'), rep(1), uni(3)], 'cierreMiedo', { action: 'freeRacing' }),
      ],
    },
    cierreOrden: {
      delayDays: [14, 24], kind: 'driver', ...PIL2, end: true, outcome: 'hubo un primer piloto y el otro empezó a mirar la puerta', subject: ['Sobre lo de ser segundo'],
      body: ['Lo cumplí en {ultimoLugar} y lo voy a seguir cumpliendo porque está firmado. Pero quiero que lo sepas por mí: mi representante ya no filtra las llamadas.\n\nNo es una amenaza. Es lo que hace cualquiera cuando le explican cuánto vale.'],
      effects: [relD(-4, D2), leak(3)],
    },
    cierreLimpio: {
      delayDays: [14, 24], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'la tregua aguantó y la cinta del piso no volvió', subject: ['Hoy cruzaron'],
      body: ['Se pasaron dos veces en {ultimoLugar} y se dejaron el lugar las dos. Al volver, uno de los de {pilotoApellido} fue a ayudar con la caja del otro auto. Nadie lo mandó.\n\nTe lo cuento porque sé que cuando sale bien no te enterás.'],
      effects: [mates(12), uni(8), fab(4)],
    },
    cierreToque: {
      delayDays: [14, 24], kind: 'decision', ...DEPOR, urgent: true, expiresDays: 4, end: true, outcome: 'se tocaron igual, y hubo que repartir la culpa', subject: ['Se tocaron'],
      body: ['Pasó. Un alerón delantero y medio piso por una posición que no valía nada. Cada uno presentó su dibujo de la curva en una servilleta y los dos dibujos son distintos.\n\nEl resto del equipo está esperando ver qué hacés con esto. No los pilotos: el resto.'],
      choices: [
        op('multa', 'Que cada uno pague la mitad de los repuestos', 'Queda claro que el carbono cuesta. A ninguno le gusta pagar.', [cash(0.35, 'other_in'), mor(-6, 'both'), fab(4), uni(3)]),
        op('culpable', 'Señalar a {pilotoApellido} como responsable', 'Gana {companeroApellido}, que se siente escuchado. Pierde {pilotoApellido}, delante de todos.', [mor(-10), relD(-8), mor(4, D2), fab(2)]),
        op('puertas', 'Cerrar el tema puertas adentro y que nadie hable', 'La prensa se queda sin nada unos días. El garaje se queda sin respuesta.', [uni(-5), leak(6), pres(3)]),
      ],
    },
    cierreMiedo: {
      delayDays: [14, 24], kind: 'staff', ...voz('telemetry'), end: true, outcome: 'nadie se tocó, y nadie se animó', subject: ['Dato: ya no se pasan'],
      body: ['Dato: en {ultimoLugar} estuvieron 19 vueltas a menos de un segundo y ninguno intentó nada. Antes de la advertencia lo intentaban cada cuatro.\n\nEstá más tranquilo. También está más lento. No sé si eso entraba en la cuenta.'],
      effects: [conf(-4), uni(4), pres(-3)],
    },
  },
}, siguenLosDos);

const mudos: StorylineDef = historia({
  id: 'mudos', title: 'El canal abierto', cooldownDays: 420, first: 'radio',
  weight: s => si(temporada(s) && hechas(s) >= 2 && faltan(s) >= 4, pilotos(s).some(d => d.confidence < 48 || d.morale < 48) ? 2 : 0.5), actors: binomio,
  stages: {
    radio: {
      delayDays: [1, 4], kind: 'staff', ...voz('telemetry'), subject: ['Dato: 41 segundos sin contestar', 'Dato: la radio de {pilotoApellido}'],
      body: ['Dato: en {ultimoLugar}, {staff} le habló cinco veces seguidas a {pilotoApellido} y la respuesta tardó 41 segundos. Pensé que era el equipo de radio. Lo probé. Anda perfecto.\n\nNo se están hablando. Me pareció que tenía que decírselo a alguien y no sabía a quién.',
        'Escuché todas las comunicaciones de {ultimoLugar} buscando otra cosa. {staff} y {pilotoApellido} usaron 212 palabras en dos horas. El año pasado eran unas novecientas.\n\nEn la reunión del domingo se sentaron en puntas distintas. Perdón si no me corresponde.'],
      choices: [
        op('staff', 'Preguntarle primero a {staff}', 'Vas a tener una versión. Falta la otra.', [fat(2, 'manager')], 'ingeniero'),
        op('piloto', 'Preguntarle primero a {pilotoApellido}', 'Vas a tener una versión. {staff} se va a enterar de que empezaste por ahí.', [fab(-3, S)], 'habla'),
        op('esperar', 'Son adultos: darles dos carreras', 'Puede acomodarse solo. O convertirse en costumbre.', [], az('ingeniero', 5, 'solos', 5)),
      ],
    },
    ingeniero: {
      delayDays: [2, 5], kind: 'staff', ...STF, subject: ['Ya que preguntás'],
      body: ['Le pido que cuide la goma y me contesta «ya sé». Le digo la diferencia y me contesta «ya vi». Entonces dejé de decírsela.\n\nLa semana de {ultimoGp} me enteré por el simulador de que había probado una puesta a punto que yo no había visto nunca. La armó por su cuenta. Funcionaba, encima.'],
      next: 'decision',
    },
    habla: {
      delayDays: [2, 5], kind: 'driver', ...PIL, subject: ['Lo de la radio'],
      body: ['Habla en las frenadas. Se lo pedí tres veces: en la recta, no en la frenada. Me contesta que en la recta ya es tarde.\n\nNo es una mala persona ni trabaja mal. Es que me pone más nervios{g:piloto|o|a} escuchar la radio que escuchar un ruido en el motor.'],
      next: 'decision',
    },
    decision: {
      delayDays: [3, 7], kind: 'decision', ...DEPOR, subject: ['Qué hacemos con {staff} y {pilotoApellido}'],
      body: ['Hablé con los dos por mi lado. Los dos tienen razón y ninguno lo va a decir.\n\nPodemos cambiar a {staff} de auto, que es prolijo y humilla un poco. Podemos encerrarlos dos días en el simulador con la radio puesta hasta que se pongan de acuerdo en tres palabras. O podemos poner a un tercero que hable en carrera, y {staff} se queda con los datos.'],
      choices: [
        op('cambio', 'Intercambiar los ingenieros de los dos autos', 'Pierden los cuatro un par de carreras de costumbre. {companeroApellido} no pidió nada de esto.', [fab(-6, S), mor(-3, D2), conf(-4, 'both'), relD(4)], 'finCambio', { action: 'swapEngineers' }),
        op('simulador', 'Dos días de simulador con la radio abierta', 'Es lo más caro en horas y lo único que ataca el problema.', [fat(6), fab(2, S)], az('finPalabras', 7, 'finRoto', 3)),
        op('tercero', 'Que en carrera le hable otra persona', 'Gana {pilotoApellido}. Pierde {staff}, delante de todo el muro.', [relD(6), conf(3), fab(-12, S), uni(-3)], 'finTercero'),
      ],
    },
    solos: {
      delayDays: [16, 26], kind: 'staff', ...STF, end: true, outcome: 'se arreglaron solos, a su manera', subject: ['Por si alguien te fue con el cuento'],
      body: ['Lo de {pilotoApellido} se habló. Fue en el estacionamiento de {ultimoLugar}, cuarenta minutos, sin micrófono. Quedamos en que yo cuento y {g:piloto|él|ella} decide.\n\nGracias por no meterte. En serio.'],
      effects: [relD(5), fab(6, S), conf(4)],
    },
    finCambio: {
      delayDays: [18, 28], kind: 'driver', ...PIL2, end: true, outcome: 'los ingenieros cambiaron de auto y nadie agradeció', subject: ['Yo no había pedido cambiar'],
      body: ['Entiendo por qué lo hiciste. Pero lo que funcionaba de mi lado del garaje se usó para arreglar el otro. Tardamos tres viernes en volver a entendernos con la radio.\n\nLa próxima vez, por lo menos, contámelo antes de que esté decidido.'],
      effects: [relD(-3, D2), conf(3)],
    },
    finPalabras: {
      delayDays: [12, 22], kind: 'staff', ...voz('telemetry'), end: true, outcome: 'inventaron un idioma de tres palabras', subject: ['Dato: tres palabras'],
      body: ['Dato: ahora usan «verde», «papel» y «Tito». Verde es que todo bien. Papel es que la goma se terminó. Nadie sabe quién es Tito, pero cuando {staff} dice «Tito», {pilotoApellido} se ríe y levanta el pie medio segundo.\n\nEl ritmo mejoró. Lo medí. No sé qué poner en la columna de causa.'],
      effects: [conf(9), relD(6), fab(8, S), uni(3)],
    },
    finRoto: {
      delayDays: [6, 12], kind: 'decision', ...STF, end: true, outcome: 'el simulador sólo sirvió para confirmarlo', subject: ['Prefiero dar un paso al costado'],
      body: ['Fueron dos días. En el segundo ya nos contestábamos bien porque nos estaban mirando.\n\nNo quiero que un domingo se pierda una carrera por esto. Puedo pasar a la fábrica y mirar los dos autos desde la sala de operaciones. Es mi idea, no me la sugirió nadie.'],
      choices: [
        op('aceptar', 'Aceptar y pasar a {staff} a la sala de operaciones', 'Gana la calma. Pierde experiencia el muro.', [fab(-4, S), relD(4), conf(2), pit(-0.5)], null, { action: 'swapEngineers' }),
        op('negar', 'Pedirle que se quede hasta fin de año', 'Le estás pidiendo un favor y lo sabe.', [fab(4, S), conf(-3), mor(-3)]),
      ],
    },
    finTercero: {
      delayDays: [12, 22], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'habló otra voz por la radio y una silla quedó corrida', subject: ['La silla de {staff}'],
      body: ['{staff} sigue viniendo primero y se va último. Se sienta un lugar más atrás en el muro, con los auriculares puestos y sin micrófono.\n\n{pilotoApellido} anda mejor. Eso también es verdad. Vos sabrás.'],
      effects: [conf(4), fab(-3)],
    },
  },
}, (s, a) => siguenLosDos(s, a) && esNuestro(s, a));

const manos: StorylineDef = {
  id: 'manos', title: 'Veinte manos cansadas', cooldownDays: 380, first: 'video',
  weight: s => si(temporada(s) && hechas(s) >= 4 && faltan(s) >= 4, player(s).pit.fatigue > 55 ? 2.6 : player(s).pit.fatigue > 40 || paradaLenta(s) > 4 ? 1.2 : 0), actors: nadie,
  stages: {
    video: {
      delayDays: [1, 3], kind: 'report', ...BOXES, subject: ['El video de {ultimoLugar}', 'No es la pistola'],
      body: ['Miré las paradas de {ultimoLugar} cuadro por cuadro. La pistola tarda lo mismo que en marzo. Lo que tarda es la mano en soltarla.\n\nTres de los que cambian gomas también arman los autos hasta la medianoche. Otros equipos separaron los dos trabajos hace años. Nosotros los hacemos con la misma gente.'],
      choices: [
        op('separar', 'Contratar seis personas sólo para las paradas', 'Sale plata del tope y tarda en notarse.', [cash(-0.7, 'salEngineers'), fat(-14, 'pit'), pit(1)], 'nuevos'),
        op('rotar', 'Rotar: un fin de semana sí, uno no', 'Descansan todos. Van a parar suplentes en carreras importantes.', [fat(-20, 'pit'), pit(-1.5), fab(3)], 'suplente'),
        op('seguir', 'Seguir así hasta la pausa y pagar un extra', 'La gente agradece la plata. El cuerpo no la cuenta.', [cash(-0.25, 'salStaff'), fat(10, 'pit'), fab(1)], az('muneca', 6, 'aguantan', 4)),
      ],
    },
    nuevos: {
      delayDays: [14, 24], kind: 'staff', ...voz('chiefMechanic'), subject: ['Los nuevos'],
      body: ['Llegaron los seis. Uno remaba, otra viene del rugby, dos eran bomberos. Levantan las gomas como si fueran de telgopor. De mecánica no saben nada.\n\nLos nuestros los miran desde la escalera. No les gusta que alguien haga su parte del domingo sin haberse comido el sábado.'],
      choices: [
        op('mezclar', 'Que entrenen mezclados, viejos y nuevos', 'Más lento al principio. Después nadie distingue quién es quién.', [pit(1), uni(3), fat(4, 'pit')], 'finMixto'),
        op('turno', 'Que los nuevos paren y los viejos descansen', 'Tiempos mejores enseguida. A los viejos les sacaste el único momento en que los filman.', [pit(2.5), fab(-4), uni(-3), fat(-10, 'pit')], 'finTurno'),
      ],
    },
    suplente: {
      delayDays: [10, 18], kind: 'staff', ...voz('truckDriver'), subject: ['Me pidieron que sostenga una goma'],
      body: ['El sábado faltaba uno para la práctica y me llamaron a mí. Puse la rueda, se fue, y el jefe de los mecánicos me dijo que estuve dos décimas mejor que el titular de la semana pasada.\n\nSe lo tomó con humor. El titular, no tanto. Me parece que no quiere descansar más.'],
      choices: [
        op('sostener', 'Mantener la rotación hasta la pausa', 'Frescos y algo torpes.', [fat(-12, 'pit'), fab(2)], 'finMixto'),
        op('titulares', 'Volver a los titulares para las que valen puntos', 'Vuelve el tiempo y vuelve el cansancio.', [pit(1.5), fat(9, 'pit')], 'aguantan'),
      ],
    },
    muneca: {
      delayDays: [8, 16], kind: 'decision', ...de('medica'), urgent: true, subject: ['Una muñeca y dos espaldas'],
      body: ['Tengo al de la delantera izquierda con una tendinitis que se escondió tres semanas, y dos del gato con contracturas que ya no son contracturas.\n\nPuedo infiltrarlo y corre el domingo. Me lo pidió él. Te lo pregunto a vos porque el lunes va a doler el doble, y ese lunes es tuyo también.'],
      choices: [
        op('parar', 'Que paren los tres hasta que estén bien', 'Gana la salud de los tres. Pierde el tiempo de las paradas por unas fechas.', [pit(-2.5), fat(-18, 'pit'), fab(5)], 'finMixto'),
        op('infiltrar', 'Respetar lo que pide el mecánico', 'Gana el domingo. Pierde el que viene atrás del domingo.', [fat(8, 'pit'), fab(-3)], 'finRotura'),
      ],
    },
    aguantan: {
      delayDays: [14, 24], kind: 'report', ...BOXES, end: true, outcome: 'llegaron a la pausa sin quejarse, que no es lo mismo que llegar bien', subject: ['Aguantaron'],
      body: ['Terminamos el tramo sin errores graves. {^ultimoLugar} salió derecho.\n\nEl lunes vinieron cuatro a preguntarme si en otro equipo se viaja menos. Les dije que no sabía. Sí sé.'],
      effects: [fat(5, 'pit'), leak(2), pit(0.5)],
    },
    finMixto: {
      delayDays: [20, 32], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'el plantel de paradas descansó y volvió a confiar en sus manos', subject: ['Ya no miro el reloj'],
      body: ['En la práctica de ayer hicieron quince paradas seguidas y me di cuenta de que no había mirado el cronómetro. Miraba las caras. Estaban bien.\n\nDespués miré el cronómetro. También.'],
      effects: [pit(2.5), fab(3), uni(3)],
    },
    finTurno: {
      delayDays: [18, 28], kind: 'staff', ...voz('cook'), end: true, outcome: 'las paradas mejoraron y se abrió otra mesa en el comedor', subject: ['Otra mesa'],
      body: ['Los de las gomas ahora comen a la una, solos, con proteína pesada en balanza. Los mecánicos a las dos. Antes hacían cola juntos y se robaban el postre.\n\nMe dicen que las paradas son un relojito. Yo te cuento lo del postre.'],
      effects: [pit(1), uni(-2)],
    },
    finRotura: {
      delayDays: [12, 20], kind: 'decision', ...BOXES, end: true, outcome: 'la muñeca se rompió del todo y hubo que contestarle a la familia', subject: ['Se terminó la temporada para él'],
      body: ['El tendón se cortó en la segunda parada del domingo. Llegó a soltar la pistola y avisó con la otra mano, así que el auto salió bien. Lo operan el jueves.\n\nNo te echa la culpa. Preguntó si puede venir igual a las carreras, aunque sea a mirar.'],
      choices: [
        op('viaja', 'Que viaje con nosotros y entrene a su reemplazo', 'Gana él, gana quien aprende. Cuesta una credencial y varios pasajes.', [cash(-0.08, 'logistics'), fab(6), pit(-1), uni(4)]),
        op('casa', 'Mandarlo a casa con sueldo completo hasta que cure', 'Se cuida mejor. Los demás ven una silla vacía.', [cash(-0.05, 'salStaff'), pit(-2), fab(1)]),
      ],
    },
  },
};

const tuerca: StorylineDef = {
  id: 'tuerca', title: 'La tuerca de atrás a la izquierda', cooldownDays: 450, first: 'lenta',
  weight: s => si(temporada(s) && hechas(s) >= 2 && faltan(s) >= 5, paradaLenta(s) > 5 ? 3 : paradaLenta(s) > 3.6 ? 1.2 : 0), actors: titular(),
  stages: {
    lenta: {
      delayDays: [1, 2], kind: 'report', ...BOXES, subject: ['La parada de {ultimoLugar}, con pinzas', 'Encontré la tuerca'],
      body: ['Guardé la tuerca de {ultimoLugar} en una bolsita. Tiene la rosca comida en el segundo hilo. O entró torcida, o la rosca ya venía mal.\n\nSi entró torcida es de la persona. Si venía mal es del diseño, que se cambió en invierno para ahorrar 90 gramos. El que la puso jura que la sintió entrar derecha.'],
      choices: [
        op('investigar', 'Mandar a medir todas las tuercas del lote', 'Tarda diez días y puede dejar mal parado a Diseño.', [cash(-0.06, 'manufacture')], 'lote'),
        op('practicar', 'Es práctica: cien paradas más por semana', 'Mejora la mano. Si el problema es la rosca, no arregla nada.', [fat(10, 'pit'), pit(1.5)], az('otra', 6, 'finPractica', 4)),
        op('vieja', 'Volver ya a la tuerca del año pasado', 'Más pesada y probada. Diseño se entera por el parte de montaje.', [pit(0.5), fab(-2)], 'finVieja'),
      ],
    },
    lote: {
      delayDays: [9, 13], kind: 'decision', ...de('calidad'), subject: ['Medimos 212 tuercas'],
      body: ['De 212, once tienen la rosca fuera de tolerancia. Son siete micras. Pasaron inspección porque el plano permite ocho.\n\nEl plano está mal, no la pieza. Lo firmó Diseño y lo aprobé yo. La persona de la pistola tenía razón: la sintió entrar derecha porque entró derecha.'],
      choices: [
        op('decirlo', 'Reunir a todos y decir que el error fue del plano', 'Limpia al mecánico delante de todos. Alguien de Diseño va a pasar una mala tarde.', [fab(4), uni(5), pit(1.5), cash(-0.12, 'manufacture')], 'finPlano'),
        op('privado', 'Cambiar el lote y avisarle sólo al mecánico', 'Se arregla sin ruido. El resto sigue creyendo lo que creía.', [pit(1), fab(-1), cash(-0.12, 'manufacture')], 'finSilencio'),
      ],
    },
    otra: {
      delayDays: [12, 20], kind: 'decision', ...voz('chiefMechanic'), urgent: true, expiresDays: 4, subject: ['Otra vez la misma rueda'],
      body: ['En la práctica del viernes se trabó de nuevo. La misma rueda, otro mecánico. Así que no es el mecánico.\n\nEl primero hace dos semanas que se queda practicando solo hasta las nueve. Alguien le tiene que decir que pare.'],
      choices: [
        op('disculpa', 'Ir vos a pedirle disculpas y mandar a medir las piezas', 'Gana él. Pierde quien insistió con la práctica, que también sos vos.', [fab(6), uni(4), cash(-0.12, 'manufacture'), fat(2, 'manager')], 'finPlano'),
        op('orden', 'Cambiar la pieza por la vieja y seguir', 'Rápido y sin conversación.', [pit(0.5), fab(-3)], 'finVieja'),
      ],
    },
    finPractica: {
      delayDays: [16, 26], kind: 'report', ...BOXES, end: true, outcome: 'cien paradas por semana taparon el problema sin encontrarlo', subject: ['No volvió a pasar'],
      body: ['Van tres fines de semana sin errores en esa rueda. O la practicamos hasta que dejó de fallar, o tuvimos suerte con el lote.\n\nGuardé la bolsita con la tuerca igual. No me convence.'],
      effects: [pit(1.5), fat(4, 'pit')],
    },
    finVieja: {
      delayDays: [12, 22], kind: 'staff', ...voz('composites'), end: true, outcome: 'volvió la tuerca pesada y nadie explicó por qué', subject: ['Noventa gramos'],
      body: ['En Diseño pasaron un mes para sacar noventa gramos de esa tuerca. Se enteraron de que volvió la vieja porque la vieron en el auto.\n\nLa tuerca anda bien. Los de Diseño, regular. Una frase a tiempo pesaba menos.'],
      effects: [fab(-2), pit(1)],
    },
    finPlano: {
      delayDays: [10, 20], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'el error era del plano y alguien lo dijo en voz alta', subject: ['El de la pistola'],
      body: ['Desde la reunión camina distinto. Ayer clavó cinco paradas seguidas por debajo de dos con treinta y se fue a comer como si nada.\n\nEl de Diseño que firmó el plano vino al box y preguntó si podía probar la pistola. Se le cayó en el pie. Ahora son amigos.'],
      effects: [pit(3), uni(4), fab(3)],
    },
    finSilencio: {
      delayDays: [14, 24], kind: 'staff', ...voz('telemetry'), end: true, outcome: 'se arregló en silencio y la culpa quedó flotando', subject: ['Dato incómodo'],
      body: ['Dato: el lote nuevo no falló ninguna vez. Dato dos: en el grupo de mensajes del taller todavía le dicen «Rosca» al mecánico de {ultimoLugar}.\n\nÉl se ríe. Yo miré los datos y sé que no fue él, y no sé si tengo que decirlo.'],
      effects: [pit(1.5), fab(-1)],
    },
  },
};

const torquimetro: StorylineDef = historia({
  id: 'torquimetro', title: 'El último torquímetro', cooldownDays: 1400, first: 'carta',
  weight: s => si(temporada(s) && faltan(s) <= 12 && faltan(s) >= 5, 0.5), actors: junto(titular()),
  stages: {
    carta: {
      delayDays: [1, 4], kind: 'staff', ...DEPOR, subject: ['Uno de los viejos se va a fin de año'],
      body: ['Esteban Kowalczyk, delantera derecha del auto de {pilotoApellido}, me trajo una carta escrita a mano. Se retira después de la última carrera. Tiene 61 años y estuvo en 402 Grandes Premios. No quiere homenaje, no quiere video, no quiere nada.\n\nQuiere que lo reemplace Romina, que lleva dos años con nosotros. Hay otros cuatro que esperan ese lugar desde antes.'],
      choices: [
        op('romina', 'Que Romina empiece a pararse al lado de él', 'Gana Romina y gana el consejo de Kowalczyk. Pierden cuatro que tienen más antigüedad.', [fab(-2), pit(0.5)], 'relevo'),
        op('concurso', 'Que se gane el puesto por tiempos, abierto a todos', 'Es parejo. A Kowalczyk le va a parecer que no lo escuchaste.', [pit(1), fab(1), fat(4, 'pit')], 'tiempos'),
        op('convencer', 'Pedirle un año más', 'Le pedís a alguien cansado que siga porque a vos te sirve.', [fat(2, 'manager')], az('unAnio', 4, 'relevo', 6)),
      ],
    },
    relevo: {
      delayDays: [12, 20], kind: 'staff', ...voz('chiefMechanic'), subject: ['Romina y el viejo'],
      body: ['Practican solos a las siete, antes de que llegue el resto. Él no le habla: le toca el codo cuando lo tiene alto. Ella ya baja el codo antes.\n\nAyer uno de los cuatro que esperaban llegó también a las siete. Se quedó mirando. Hoy vino con guantes.'],
      effects: [pit(1.5), uni(2)], next: 'ultimaVuelta',
    },
    tiempos: {
      delayDays: [12, 20], kind: 'staff', ...BOXES, subject: ['El concurso'],
      body: ['Cincuenta paradas cada uno, con ruido y con gente gritando al lado. Ganó Romina por tres centésimas de promedio y por no fallar ninguna. El segundo falló una y fue el más rápido de todos.\n\nKowalczyk miró desde la puerta. Se fue antes del resultado. Creo que ya lo sabía.'],
      effects: [pit(2), fab(1)], next: 'ultimaVuelta',
    },
    unAnio: {
      delayDays: [6, 12], kind: 'staff', ...DEPOR, end: true, outcome: 'el viejo se quedó un año más porque se lo pidieron', subject: ['Kowalczyk se queda'],
      body: ['Dijo que sí. Tardó una semana y no dio explicaciones. Le devolví la carta y la rompió él.\n\nRomina me preguntó si su lugar seguía siendo su lugar. Le dije que sí, el otro año. Asintió demasiado rápido.'],
      effects: [pit(2), fab(-1), fat(5, 'pit')],
    },
    ultimaVuelta: {
      delayDays: [20, 40], kind: 'decision', ...voz('cabinet'), subject: ['La última de Kowalczyk'],
      body: ['8:15. Tres líneas. Uno: se acerca la última carrera de Kowalczyk y sigue diciendo que no quiere nada. Dos: el taller juntó plata a escondidas para un reloj. Tres: {pilotoApellido} me preguntó si puede llevar su nombre en el casco y no quiere pedírselo a él.'],
      choices: [
        op('casco', 'Que lo lleve en el casco y que se entere al verlo', 'Gana el equipo entero. Pierde el único pedido que hizo él.', [mor(4), fab(6), uni(5), rep(0.5)], 'finCasco'),
        op('respetar', 'Respetar lo que pidió: ni casco ni video', 'Gana él. Pierden los que querían despedirse.', [fab(1), uni(1)], 'finReloj'),
      ],
    },
    finCasco: {
      delayDays: [16, 30], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'Kowalczyk se fue con su nombre pintado en un casco', subject: ['402'],
      body: ['Vio el casco cuando {pilotoApellido} se estaba subiendo. Leyó el nombre, dijo una mala palabra en polaco y se agachó a revisar una rueda que ya había revisado.\n\nEstuvo revisándola un rato largo.'],
      effects: [fab(5), pit(1), uni(4)],
    },
    finReloj: {
      delayDays: [16, 30], kind: 'staff', ...voz('cook'), end: true, outcome: 'Kowalczyk se fue como quería: sin que nadie dijera nada', subject: ['El último plato'],
      body: ['Vino a la cocina cuando ya estaba todo guardado. Me pidió lo mismo de siempre. Comió, lavó el plato, lo puso en su lugar y me dio la mano.\n\nDejó el torquímetro arriba de la mesa con un papel que dice «Romina». Nadie filmó nada. El reloj se lo mandaron por correo.'],
      effects: [fab(3), pit(1.5)],
    },
  },
}, siguenLosDos);

export const GARAJE: StorylineDef[] = [dosLados, mudos, manos, tuerca, torquimetro];
void contraMeta; void board; void D; void cash;
