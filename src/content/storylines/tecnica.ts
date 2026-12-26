/** Historias de fábrica: gente que duda, piezas al límite, túneles que no coinciden y agua donde no va. */
import { AERO, DISENO, DT, MOTOR, RENDI, RIVAL, STF, de, voz } from '../cast';
import { alLimite, choqueUltima, contraMeta, dia, entre, esNuestro, faltan, hay, hechas, historia, isShutdown, junto, mes, motor, motorCliente, nadie, noCorrelaciona, player, proyectos, puesto, rival, rivalMejor, si, temporada } from '../cond';
import { S, atr, az, board, cash, dev, fab, fans, fat, fia, flag, inst, leak, legal, mor, op, pol, pres, relT, rep, uni } from '../fx';
import type { StorylineDef } from '../types';

const tentado: StorylineDef = historia({
  id: 'dt-tentado', title: 'Una casa con jardín en otra ciudad', cooldownDays: 600, first: 'reloj',
  weight: s => { const t = player(s), p = t.staff.map(x => s.staff[x]).find(x => x?.role === 'technicalDirector'); return !p || p.next || !p.contract ? 0 : p.contract.until <= s.year + 1 || p.morale < 55 ? 1.8 : 0.4; },
  actors: junto(puesto('technicalDirector'), rival()),
  stages: {
    reloj: {
      delayDays: [1, 4], kind: 'staff', ...voz('cabinet'), subject: ['{staff} pidió tres tardes libres', 'Una llamada con prefijo de {sedeRival}'],
      body: ['9:10. Tres líneas. Uno: {staff} pidió tres jueves seguidos a la tarde. Dos: nunca había pedido un jueves. Tres: la recepcionista de {rival} me preguntó, muy amable, cuál es el mejor hotel cerca de {sede}.\n\nNo saco conclusiones. Te las dejo servidas.',
        '18:20. Por la central entró un llamado para {staff} desde {sedeRival}. No dejaron mensaje. Volvieron a llamar tres veces y a la cuarta preguntaron por el celular.\n\nSi me preguntás qué haría yo: hablaría antes del viernes.'],
      choices: [
        op('preguntar', 'Preguntarle de frente a {staff}', 'Vas a saber la verdad. También va a saber que te preocupa.', [fab(2, S)], 'franco', { action: 'spendHours:1' }),
        op('rival', 'Llamar a {jefeRival} y decirle que lo sabés', 'Marca la cancha. Puede acelerar lo que querés frenar.', [relT(-6), pol(-2)], 'franco'),
        op('nada', 'No hacer nada: tiene contrato', 'Un contrato retiene a la persona. A las ganas, no.', [], az('oferta', 6, 'seCayo', 4)),
      ],
    },
    franco: {
      delayDays: [1, 3], kind: 'staff', ...STF, subject: ['Prefiero que lo sepas por mí'],
      body: ['Sí, me llamaron de {rival}. Me ofrecen un equipo de diseño que elegiría yo, hoja en blanco, y cinco años. Fui a ver el edificio.\n\nNo es por la plata. Acá la última decisión técnica la toman tres reuniones. Allá la tomaría yo. Todavía no dije que sí.'],
      next: 'oferta',
    },
    oferta: {
      delayDays: [5, 10], kind: 'decision', ...de('legales'), expiresDays: 6, subject: ['{staff} tiene un contrato sobre la mesa'],
      body: ['{rival} hizo la oferta formal. {staff} nos la mostró, que es más de lo que hace la mayoría.\n\nSi se va, hay preaviso obligatorio: hasta doce meses en su casa, cobrando de nosotros, sin poder tocar un plano. Nos protege del traspaso de ideas y no nos diseña ni un tornillo.\n\nLa contraoferta la tenés que definir vos.'],
      choices: [
        op('poder', 'Darle la última palabra técnica, por escrito', 'Gana {staff}. Pierden peso Aerodinámica y Diseño, y también vos.', [fab(14, S), fab(-3), uni(-3)], 'seQueda', { action: 'retainStaff' }),
        op('plata', 'Igualar la plata y dejar todo lo demás como está', 'Compra tiempo. La queja no era por plata.', [cash(-1.2, 'salStaff'), fab(3, S)], az('seQuedaTibio', 6, 'seVa', 4), { action: 'retainStaff' }),
        op('puerta', 'Desearle suerte y activar el preaviso', 'Nadie queda de rehén. Diseño pierde la cabeza por unos meses.', [rep(1), dev(-5), fab(-4)], 'seVa'),
      ],
    },
    seCayo: {
      delayDays: [14, 24], kind: 'staff', ...STF, end: true, outcome: 'la oferta se enfrió y la conversación nunca ocurrió', subject: ['Ya que nadie preguntó'],
      body: ['Hace unas semanas tuve una oferta de {rival}. Dije que no. Tengo el auto {anioProx} a medio dibujar en {sede} y me pareció una razón mejor que un organigrama.\n\nMe llamó la atención que no me preguntaras. Se notó que lo sabías.'],
      effects: [fab(-6, S), leak(2)],
    },
    seQueda: {
      delayDays: [20, 34], kind: 'staff', ...AERO, subject: ['La última palabra'],
      body: ['Desde que {staff} decide solo, las reuniones duran la mitad. Ayer cerró la discusión del alerón delantero en nueve minutos. Llevábamos tres semanas.\n\nEligió la opción que no era la mía. Si dentro de un mes tiene razón, me callo. Te aviso para que quede asentado que hoy no me callé.'],
      effects: [dev(5)], next: az('finBien', 6, 'finSolo', 4),
    },
    seQuedaTibio: {
      delayDays: [24, 40], kind: 'staff', ...STF, end: true, outcome: 'se quedó por la plata y siguió mirando por la ventana', subject: ['Balance'],
      body: ['Estoy bien pago y el trabajo es el mismo. Te lo digo porque la vez pasada valoraste que te hablara claro: {rival} me mandó una tarjeta para mi cumpleaños.\n\nNo contesté. La guardé.'],
      effects: [fab(-3, S)],
    },
    seVa: {
      delayDays: [3, 7], kind: 'decision', ...voz('cabinet'), urgent: true, subject: ['{staff} deja su credencial'],
      body: ['17:30. Firmado: {staff} se va a {rival} después del preaviso. Sistemas cortó los accesos a las 17:31.\n\nQueda el sillón. Hay dos personas de la casa que lo quieren y ninguna es amiga de la otra. Afuera hay gente mejor, más cara y con su propio preaviso.'],
      choices: [
        op('casa', 'Subir a alguien de la casa', 'Conoce el auto y arranca mañana. Le falta espalda.', [fab(4), uni(2), dev(-2)], 'finCasa', { action: 'staffLeaves, promoteInternal:technicalDirector' }),
        op('mercado', 'Dejar el puesto vacante y salir al mercado', 'Mejor nombre, más tarde. Mientras tanto nadie ordena.', [dev(-6), uni(-3)], 'finMercado', { action: 'staffLeaves' }),
      ],
    },
    finBien: {
      delayDays: [24, 40], kind: 'staff', ...voz('tunnel'), end: true, outcome: 'alguien pudo decidir y las reuniones se acortaron', subject: ['Reuniones de nueve minutos'],
      body: ['Desde que decide una sola persona repetimos menos corridas por capricho y más por duda. Es la proporción correcta.\n\n{staff} se equivocó dos veces y lo dijo antes que yo. Con margen de error incluido.'],
      effects: [dev(6), fab(3)],
    },
    finSolo: {
      delayDays: [24, 40], kind: 'staff', ...DISENO, end: true, outcome: 'decidió una sola persona y las demás dejaron de opinar', subject: ['Ya no discutimos'],
      body: ['Antes discutíamos demasiado. Ahora llega el plano aprobado y lo dibujamos. Es cómodo.\n\nEl miércoles vi un error en la fijación del piso y tardé un día en decirlo, porque ya nadie pregunta. Lo corregimos. No me gustó haber tardado.'],
      effects: [uni(-5), dev(-3), fab(-2)],
    },
    finCasa: {
      delayDays: [26, 40], kind: 'staff', ...DT, end: true, outcome: 'el sillón quedó en casa', subject: ['Primer mes'],
      body: ['Moví el escritorio de lugar porque daba la espalda a la sala. Fue lo primero. Lo segundo fue leer todo lo que había quedado a medias: once ideas, tres buenas.\n\nVoy a necesitar que me banques cuando la primera salga mal.'],
      effects: [dev(4), fab(3)],
    },
    finMercado: {
      delayDays: [26, 40], kind: 'staff', ...voz('composites'), end: true, outcome: 'el puesto quedó vacío más tiempo del pensado', subject: ['¿Quién firma?'],
      body: ['Tengo dos versiones del mismo soporte y ninguna está firmada. Hice las dos. La mitad del trabajo de esta semana es basura cara.\n\nNo pido un genio. Pido una firma.'],
      effects: [dev(-3), fab(-3)],
    },
  },
}, (s, a) => !!a.staff && (esNuestro(s, a) || !!s.staff[a.staff]?.next));

const pieza: StorylineDef = {
  id: 'pieza-gris', title: 'Una pieza color gris', cooldownDays: 500, first: 'pasillo',
  weight: s => si(temporada(s) && hechas(s) >= 2 && faltan(s) >= 6 && proyectos(s) > 0, (alLimite(s)?.legality ?? 80) < 60 ? 2 : 0.9), actors: rival(true),
  stages: {
    pasillo: {
      delayDays: [1, 4], kind: 'decision', ...AERO, subject: ['Hay algo que quiero mostrarte en persona', 'No lo mando por correo'],
      body: ['Encontramos cómo hacer que el borde del piso se apoye un par de milímetros más a alta velocidad. En el banco de la FIA la pieza no se mueve: el ensayo carga en vertical y nuestra pieza cede en diagonal.\n\nSon casi dos décimas. El artículo dice «rígidamente solidario». Yo digo que en el ensayo es rígido. Alguien va a decir otra cosa.\n\nMe gustaría que lo decidas vos antes de que se entere más gente.'],
      choices: [
        op('consultar', 'Consultar a la FIA antes de fabricarla', 'Respuesta segura y para todos: si la aprueban, la leen los once.', [fia(6), dev(-2)], az('aprobada', 4, 'negada', 6)),
        op('montar', 'Fabricarla y montarla sin decir nada', 'Tiempo ahora. Un ojo entrenado la ve en la primera repetición.', [dev(6), legal(-15), leak(4), cash(-0.6, 'manufacture')], 'miradas'),
        op('cajon', 'Guardarla en un cajón', 'Dormís tranquilo. Aerodinámica, no.', [fab(-4), legal(4)], 'cajon'),
      ],
    },
    aprobada: {
      delayDays: [9, 15], kind: 'fia', ...de('fiaTecnica'), subject: ['Respuesta a su consulta sobre el borde del piso'],
      body: ['Consideramos que el diseño presentado cumple con la redacción actual del artículo. La aclaración se distribuye hoy a todos los competidores.\n\nEl grupo de trabajo técnico revisará la redacción para la próxima temporada.'],
      effects: [dev(5), fia(2)], next: 'finAclarada',
    },
    negada: {
      delayDays: [9, 15], kind: 'fia', ...de('fiaTecnica'), subject: ['Consulta 0417: borde del piso'],
      body: ['El diseño presentado no se considera conforme al espíritu ni a la letra del artículo. Agradecemos la consulta previa.\n\nLes informamos que otros dos competidores presentaron conceptos comparables. Los tres recibieron la misma respuesta.'],
      effects: [fia(4), fab(-2)], next: 'finPrudencia',
    },
    miradas: {
      delayDays: [12, 20], kind: 'decision', ...DT, urgent: true, expiresDays: 5, subject: ['Un fotógrafo de {rival} pasó cuarenta minutos en nuestra puerta'],
      body: ['En {ultimoLugar} nos sacaron fotos del piso desde tres ángulos. {jefeRival} fue a hablar con el delegado técnico y salió sin sonreír, que es como sale cuando le dijeron «lo miramos».\n\nPodemos ir nosotros primero y explicar la pieza con nuestros ensayos. Podemos esperar la protesta y defenderla. O sacarla el viernes a la mañana y poner cara de nada.'],
      choices: [
        op('explicar', 'Ir a la FIA con los planos bajo el brazo', 'Llegás primero, que siempre ayuda. Les ahorrás el trabajo de encontrarla.', [fia(3), legal(5)], az('directiva', 7, 'finZafa', 3), { action: 'selfReport' }),
        op('defender', 'Esperar la protesta y pelearla', 'Si el ensayo te da la razón, la pieza vale doble. Si no, se cae la carrera entera.', [pres(6)], 'juicio', { action: 'investigate:floor' }),
        op('sacar', 'Desmontarla ya', 'Se pierde el tiempo de vuelta y nadie puede probar nada.', [fab(-3), relT(2)], 'finPrudencia', { action: 'withdrawPart' }),
      ],
    },
    juicio: {
      delayDays: [12, 16], kind: 'staff', ...de('legales'), subject: ['Tres horas con los comisarios'],
      body: ['Llevé el certificado del ensayo, el plano y a la persona que lo diseñó, que contestó siempre la verdad y a veces de más. {rival} llevó un video con una línea dibujada encima.\n\nMe preguntaron tres veces si sabíamos que la pieza cedía en diagonal. Dije que la pieza cumple el ensayo. Es cierto. También es una respuesta de abogada.'],
      next: 'finJuicio',
    },
    directiva: {
      delayDays: [6, 12], kind: 'fia', ...de('fiaTecnica'), subject: ['Directiva técnica: ensayo diagonal del borde del piso'],
      body: ['A partir del próximo Gran Premio se agrega una carga a 45 grados sobre el borde del piso, con una deflexión máxima de dos milímetros.\n\nLa directiva se emite sin mencionar a ningún competidor.'],
      action: 'directive', effects: [relT(-3), fab(-3)], next: 'finDirectiva',
    },
    cajon: {
      delayDays: [35, 60], kind: 'decision', ...AERO, end: true, outcome: 'la pieza durmió en un cajón hasta que la estrenó otro', subject: ['¿Te acordás del cajón?'],
      body: ['{rival} estrenó en {ultimoLugar} un borde de piso que cede en diagonal. Lo reconocí en la segunda vuelta de la práctica, desde el sillón de mi casa.\n\nTodavía nadie dijo nada. Nosotros sabemos exactamente qué mirar, porque lo dibujamos antes.'],
      choices: [
        op('protestar', 'Protestar con nuestro propio dibujo como prueba', 'Pega donde duele. {rival} no lo va a olvidar.', [relT(-12), fia(2)], null, { action: 'protest' }),
        op('copiar', 'Sacar el nuestro del cajón', 'Llegás segundo a tu propia idea.', [dev(6), legal(-8), fab(4), cash(-0.6, 'manufacture')]),
        op('avisar', 'Avisar a la FIA en voz baja, sin firmar', 'Sin pelea visible. En este ambiente las voces bajas se reconocen igual.', [fia(4), pol(-3), fab(-1)]),
      ],
    },
    finAclarada: {
      delayDays: [20, 32], kind: 'report', ...RENDI, end: true, outcome: 'la pieza fue legal para todos y la ventaja duró tres carreras', subject: ['Ya la tienen siete'],
      body: ['Fuimos los primeros en montar el borde nuevo y sacamos algo más de una décima durante tres fechas. En {ultimoLugar} ya lo llevaban siete equipos.\n\nEl más lindo es el de {rival}. Me duele decirlo.'],
      effects: [dev(2), rep(1)],
    },
    finPrudencia: {
      delayDays: [20, 30], kind: 'staff', ...voz('tunnel'), end: true, outcome: 'el tiempo de vuelta se buscó por otro lado', subject: ['Lo que aprendimos del borde'],
      body: ['El borde que no se puede usar nos enseñó cómo se mueve el aire ahí atrás. Hicimos seis corridas con una versión rígida y recuperamos más o menos la mitad, con un margen que no me da vergüenza.\n\nLa mitad legal, digamos.'],
      effects: [dev(4), legal(6)],
    },
    finZafa: {
      delayDays: [8, 14], kind: 'fia', ...de('fiaTecnica'), end: true, outcome: 'la explicación convenció y la pieza siguió en el auto', subject: ['Sin observaciones'],
      body: ['Revisada la documentación, el delegado técnico no encuentra motivos para objetar la pieza en su configuración actual. Cualquier modificación deberá informarse antes de su uso.'],
      effects: [legal(8), rep(1), fab(4), relT(-4)],
    },
    finDirectiva: {
      delayDays: [16, 26], kind: 'staff', ...AERO, end: true, outcome: 'una directiva técnica se llevó la pieza sin nombrar a nadie', subject: ['Dos milímetros'],
      body: ['El ensayo nuevo mide exactamente lo que hacíamos nosotros. No nombraron a nadie. No hacía falta: en la reunión técnica todos miraron para nuestro lado.\n\nEl equipo ya está con otra cosa. Sirvió para algo: ahora saben que las consultas también se contestan con reglamentos.'],
      effects: [fab(-2), dev(2)],
    },
    finJuicio: {
      delayDays: [10, 18], kind: 'staff', ...voz('pressChief'), end: true, outcome: 'el paddock discutió la pieza durante un mes', subject: ['Aprendieron la palabra «diagonal»'],
      body: ['Mi panadero me preguntó por la carga en diagonal. Mi panadero. Un mes entero de tapas con flechitas rojas sobre nuestro piso.\n\nNo importa lo que diga el expediente: para la mitad del paddock somos vivos y para la otra mitad, tramposos. Elegí con cuál mitad almorzás.'],
      effects: [rep(-1), pres(3)],
    },
  },
};

const correlacion: StorylineDef = {
  id: 'correlacion', title: 'El túnel dice que sí', cooldownDays: 480, first: 'nota',
  weight: s => si(temporada(s) && hechas(s) >= 3, noCorrelaciona(s) >= 2 ? 3.5 : noCorrelaciona(s) === 1 ? 1.4 : 0), actors: nadie,
  stages: {
    nota: {
      delayDays: [1, 3], kind: 'report', ...de('simulacion'), subject: ['Tres respuestas a la misma pregunta', 'Los números no se hablan entre sí'],
      body: ['El túnel dice que el piso da carga. El CFD dice lo mismo. La pista de {ultimoLugar} dice que no. Dos contra uno, y el que tiene razón es el uno.\n\nLo que perdimos no es una pieza: es la vara con la que medimos todas. Si seguimos diseñando así, vamos a llenar el camión de piezas excelentes que no sirven.'],
      choices: [
        op('parar', 'Parar el desarrollo dos semanas y buscar la causa', 'Se atrasan los proyectos. Lo que venga después va a ser cierto.', [fab(-1), atr(-4)], 'greta', { action: 'delayProjects:14' }),
        op('pista', 'Usar los viernes de laboratorio, con rastrillos y parafina', 'Los pilotos pierden prácticas. Los datos son de verdad.', [mor(-3, 'both'), dev(-2)], 'rastrillos'),
        op('seguir', 'Seguir: puede ser una pieza mala y nada más', 'No se pierde tiempo. O se pierde todo junto, más adelante.', [dev(3)], az('segunda', 7, 'finSuerte', 3)),
      ],
    },
    greta: {
      delayDays: [10, 16], kind: 'decision', ...voz('tunnel'), subject: ['Creo que es el suelo'],
      body: ['Corrimos once veces la misma configuración. La maqueta repite bien, con una diferencia que cabe en mi margen. Así que no es la maqueta.\n\nEs la cinta que simula el piso de la pista. A baja altura se levanta uno o dos milímetros y nos regala carga que no existe. Cambiarla son siete semanas y mucha plata. También puedo restar el error a mano, con una cuenta. La cuenta es buena. No es perfecta.'],
      choices: [
        op('cinta', 'Cambiar la cinta entera', 'Caro y lento. El túnel vuelve a decir la verdad.', [cash(-1.8, 'facilities'), inst('windTunnel', 20), dev(-3)], 'finCinta'),
        op('cuenta', 'Corregir con la cuenta de {tunelera}', 'Barato. Se apoya en una persona y en su cuaderno.', [dev(3), fab(2)], 'finCuenta'),
      ],
    },
    rastrillos: {
      delayDays: [12, 18], kind: 'report', ...RENDI, subject: ['Lo que vio la parafina'],
      body: ['En {ultimoLugar} hicimos cuatro tandas a velocidad constante con los rastrillos atrás de las ruedas. El auto parecía un tendedero. La parafina muestra el aire despegándose veinte centímetros antes de donde lo despega el túnel.\n\n{piloto1} preguntó si además de pasear podía manejar. Con razón.'],
      effects: [dev(4)], next: 'greta',
    },
    segunda: {
      delayDays: [18, 28], kind: 'decision', ...DT, urgent: true, subject: ['Volvió a pasar'],
      body: ['La pieza siguiente tampoco funciona. Gastamos en dos meses lo que cuesta arreglar el túnel y tenemos dos cajas de carbono sin uso.\n\nLa gente de aerodinámica dejó de festejar cuando el número da bien. Es el peor síntoma que vi hasta ahora.'],
      choices: [
        op('volver', 'Volver a la especificación de principio de año y medir desde cero', 'Da vergüenza y funciona. El auto retrocede un rato.', [dev(-6), fab(1), pres(3)], 'greta'),
        op('afuera', 'Pagar horas en un túnel ajeno para comparar', 'Sale caro y cuenta en el cupo. Es una segunda opinión.', [cash(-0.9, 'development'), atr(-6)], 'finAfuera'),
      ],
    },
    finSuerte: {
      delayDays: [20, 30], kind: 'staff', ...voz('telemetry'), end: true, outcome: 'era una pieza mala y nada más, o eso dijeron', subject: ['Dato: esta vez coincidió'],
      body: ['Dato: la pieza que siguió dio lo que decía el túnel. Todos respiraron. Alguien dijo: «¿Vieron? Era una pieza mala».\n\nYo hice la cuenta: con la cantidad de piezas que probamos, que una coincida por casualidad es bastante probable. No lo dije en voz alta. Te lo escribo.'],
      effects: [dev(3)],
    },
    finCinta: {
      delayDays: [38, 55], kind: 'staff', ...voz('tunnel'), end: true, outcome: 'cambiaron el suelo del túnel y volvieron a creerle', subject: ['Cinta nueva'],
      body: ['Quedó. Corrí la configuración de {ultimoLugar} y dio lo que dio la pista, con un error que podría enmarcar.\n\nVinieron los de aerodinámica a ver el gráfico. Se quedaron parados sin hablar. Uno trajo medialunas. Pasaron siete semanas y no me discutieron el gasto ni una vez.'],
      effects: [dev(8), fab(4), inst('windTunnel', 8)],
    },
    finCuenta: {
      delayDays: [30, 45], kind: 'staff', ...de('simulacion'), end: true, outcome: 'una cuenta hecha a mano sostuvo el desarrollo del año', subject: ['El cuaderno de {tunelera}'],
      body: ['La corrección funciona. Las dos últimas piezas dieron lo previsto, un poco menos. La cuenta entra en media página y la entiende una sola persona.\n\nLe pedí que la documente. Me dijo que está documentada, y señaló el cuaderno. Tengo miedo de ese cuaderno.'],
      effects: [dev(6)],
    },
    finAfuera: {
      delayDays: [24, 36], kind: 'report', ...de('simulacion'), end: true, outcome: 'hizo falta un túnel ajeno para entender el propio', subject: ['La segunda opinión'],
      body: ['El túnel alquilado coincide con la pista. El nuestro, no. Ya sabemos cuánto y dónde: a menos de 25 milímetros del suelo nos inventa carga.\n\nCon eso alcanza para corregir lo que queda del año. El arreglo de fondo va a aparecer en el presupuesto que viene, con mi firma y un signo de pregunta.'],
      effects: [dev(5), fab(1)],
    },
  },
};

const concepto: StorylineDef = {
  id: 'concepto', title: 'Dos autos en la misma pizarra', cooldownDays: 320, first: 'pizarra',
  weight: s => si(entre(s, 5, 9) && hay(s, 'headAero') && hay(s, 'chiefDesigner'), 1.6), actors: nadie,
  stages: {
    pizarra: {
      delayDays: [1, 4], kind: 'decision', ...DT, subject: ['{jefeAero} y {disenador} no se ponen de acuerdo', 'Tengo dos autos {anioProx} en la misma pizarra'],
      body: ['{jefeAero} quiere pontones chicos y mucho piso: techo más alto, refrigeración justa, nada de margen si hace calor. {disenador} quiere un auto que ande bien en veinte circuitos y no en ocho.\n\nLos dos trajeron números. Los dos números son buenos. Lo que no se puede es promediarlos: un auto a mitad de camino hereda los defectos de ambos.\n\nVos no tenés que saber cuál es mejor. Tenés que decidir a quién le damos el auto.'],
      choices: [
        op('aero', 'El auto es de {jefeAero}', 'Techo más alto y más formas de equivocarse. {disenador} va a trabajar en algo en lo que no cree.', [dev(6, 'nextCar'), fab(-3), flag('historia.concepto', 1)], 'quemado'),
        op('diseno', 'El auto es de {disenador}', 'Un auto que perdona. {jefeAero} va a sentir que le cortaste las alas, y es literal.', [dev(4, 'nextCar'), fab(-2), flag('historia.concepto', 2)], 'tibio'),
        op('dos', 'Seguir los dos caminos seis semanas más', 'Se decide con más datos y con la mitad de la gente en cada uno.', [dev(-3), cash(-0.8, 'development')], 'seisSemanas'),
      ],
    },
    seisSemanas: {
      delayDays: [36, 44], kind: 'decision', ...DT, urgent: true, subject: ['Seis semanas después'],
      body: ['Los dos avanzaron. {jefeAero} ganó en el túnel por un punto y medio. {disenador} ganó en el simulador, porque a los pilotos el otro auto les da miedo en frenada.\n\nLa sala se partió en dos. Hay gente que almuerza según qué maqueta defiende. Hoy es el último día en que la decisión no cuesta plazos.'],
      choices: [
        op('aero', 'Pontones chicos, todo al piso', 'Le ponés la firma al auto difícil.', [dev(5, 'nextCar'), uni(-2), flag('historia.concepto', 1)], 'quemado'),
        op('diseno', 'El auto que anda en todos lados', 'Le ponés la firma al auto razonable.', [dev(4, 'nextCar'), uni(-2), flag('historia.concepto', 2)], 'tibio'),
      ],
    },
    quemado: {
      delayDays: [24, 38], kind: 'staff', ...DISENO, subject: ['Un radiador no se convence con argumentos'],
      body: ['Hice lo que se decidió. Los pontones entran, el radiador también, si alguien me asegura que en {anioProx} no va a hacer más de 33 grados.\n\nDejé dibujada una salida de aire más grande, por si acaso. Está en la carpeta «plan B». No la llamé «te lo dije» porque soy una persona educada.'],
      choices: [
        op('planB', 'Pagar ya el molde del plan B', 'Un seguro que a {jefeAero} le suena a desconfianza.', [cash(-0.4, 'development'), fab(1), dev(-1, 'nextCar')], 'finSeguro'),
        op('confiar', 'Confiar en la cuenta y seguir', 'Más tiempo para afinar el auto. Sin red.', [dev(3, 'nextCar')], 'finSinRed'),
      ],
    },
    tibio: {
      delayDays: [24, 38], kind: 'staff', ...AERO, subject: ['Sobre el auto razonable'],
      body: ['Va a ser un buen auto. Lo digo sin ironía. Va a terminar carreras y a calentar las gomas y nadie lo va a poner de fondo de pantalla.\n\nMe quedé con tres ideas que no entran en este concepto. Me gustaría seguir trabajándolas los viernes a la tarde, con dos personas. Sin molestar.'],
      choices: [
        op('viernes', 'Darle los viernes y las dos personas', 'Mantiene viva una idea y a quien la tuvo.', [fab(4), dev(-1, 'nextCar')], 'finViernes'),
        op('foco', 'No: todos en el mismo auto', 'Más manos en lo que se va a correr.', [dev(3, 'nextCar'), fab(-3)], 'finFoco'),
      ],
    },
    finSeguro: {
      delayDays: [20, 34], kind: 'staff', ...voz('composites'), end: true, outcome: 'eligieron el auto difícil y pagaron un seguro', subject: ['El molde que nadie quiere mirar'],
      body: ['El molde del plan B está terminado y tapado con una lona al fondo de mi sala. {jefeAero} pasó y preguntó qué era. Le dije «una mesa».\n\nEspero que se quede de mesa.'],
      effects: [dev(2, 'nextCar')],
    },
    finSinRed: {
      delayDays: [20, 34], kind: 'staff', ...voz('tunnel'), end: true, outcome: 'eligieron el auto difícil y no miraron para abajo', subject: ['La maqueta nueva'],
      body: ['La maqueta {anioProx} genera carga desde velocidades en las que la vieja todavía bostezaba. También la pierde de golpe si la inclino medio grado de más.\n\nEs un auto con carácter. Uso la palabra a propósito.'],
      effects: [dev(4, 'nextCar')],
    },
    finViernes: {
      delayDays: [24, 40], kind: 'staff', ...DT, end: true, outcome: 'el auto razonable tuvo un taller secreto los viernes', subject: ['El grupo de los viernes'],
      body: ['Eran dos personas. Ahora son siete, y nadie les pidió que se quedaran. De ahí salió la forma del conducto de freno que vamos a usar en {anioProx}, que no tiene nada que ver con lo que estaban buscando.\n\nNo se lo cuentes a Finanzas.'],
      effects: [dev(5, 'nextCar'), fab(3)],
    },
    finFoco: {
      delayDays: [24, 40], kind: 'staff', ...voz('telemetry'), end: true, outcome: 'todos empujaron el mismo auto y las ideas sueltas se quedaron sin mesa', subject: ['Dato: vamos adelantados'],
      body: ['Dato: el auto {anioProx} va nueve días adelante del plan. Nunca había visto un número positivo en esa casilla y pensé que era un error.\n\n{jefeAero} ya no se queda los viernes. Eso no lo mide nadie, pero yo salgo a esa hora.'],
      effects: [dev(4, 'nextCar'), fab(-1)],
    },
  },
};

const inundacion: StorylineDef = {
  id: 'inundacion', title: 'Agua en el pozo del autoclave', cooldownDays: 1500, first: 'llamada',
  weight: s => si(proyectos(s) > 0 && player(s).facilities.factory.condition < 80 && (mes(s) >= 9 || mes(s) <= 5), 0.35), actors: rival(),
  stages: {
    llamada: {
      delayDays: [0, 1], kind: 'decision', ...de('edificio'), urgent: true, expiresDays: 2, subject: ['Entró agua en la planta baja'],
      body: ['Son las 4:50 y hay treinta centímetros de agua en la nave de fabricación. Cedió una cámara del desagüe con la lluvia de anoche. Corté la electricidad de ese sector y dejé la del resto.\n\nEl autoclave está seco por poco. Los moldes del estante de abajo, no. Los bomberos tardan una hora. Ya hay catorce empleados en la puerta con botas, y no llamé a ninguno.'],
      choices: [
        op('entrar', 'Que entren a salvar los moldes', 'Se salva trabajo de meses. Es agua, cables y gente cansada.', [fab(3), dev(-3)], az('salvan', 7, 'golpe', 3)),
        op('esperar', 'Que nadie entre hasta que lleguen los bomberos', 'Todos vuelven a casa enteros. Los moldes de abajo se pierden.', [dev(-8), cash(-1.6, 'facilities')], 'carta'),
      ],
    },
    salvan: {
      delayDays: [1, 2], kind: 'staff', ...voz('composites'), subject: ['Salieron todos'],
      body: ['Hicimos una fila y pasamos los moldes de mano en mano, como baldes. Salvamos diecinueve de veintitrés. A las siete paró de llover y nos reímos de nervios.\n\n{cocinero} trajo sopa en ollas de campaña. Había gente de contabilidad con el agua por la rodilla. Eso no lo voy a olvidar.'],
      effects: [fab(6), uni(8), inst('factory', -14), cash(-0.9, 'facilities')], next: 'carta',
    },
    golpe: {
      delayDays: [1, 2], kind: 'decision', ...de('medica'), urgent: true, subject: ['Un hombro y una pregunta'],
      body: ['Uno de los chicos de moldes se resbaló con un molde encima. Hombro roto, seis semanas. Pudo ser la cabeza.\n\nVa a venir una inspección de trabajo y va a preguntar quién autorizó la entrada. Está escrito que fuiste vos. {^compuestos} ya dijo que la idea fue de ella.'],
      choices: [
        op('firmar', 'Decir que la autorizaste vos', 'Pierde tu nombre. Gana quien estuvo en el agua.', [rep(-1.5), board(-2), fab(7), uni(6), inst('factory', -14)], 'carta'),
        op('compartir', 'Presentarlo como una decisión del comité de emergencia', 'Se reparte el peso. En la nave saben cómo fue.', [fab(-5), leak(3), inst('factory', -14)], 'carta'),
      ],
    },
    carta: {
      delayDays: [3, 6], kind: 'decision', ...RIVAL, subject: ['Si necesitan un horno'],
      body: ['Nos enteramos de lo de la planta. En {sedeRival} tenemos un autoclave libre de noche hasta fin de mes. Está a su disposición, sin costo.\n\nMi gente de compuestos conoce a la suya. No me agradezcan: hace un tiempo se nos incendió el taller de pintura y nos ayudó un equipo que ya no existe.'],
      choices: [
        op('aceptar', 'Aceptar el horno', 'Se recuperan los plazos. Tus moldes van a dormir en casa de un rival.', [dev(6), relT(12), leak(3)], 'finHorno'),
        op('agradecer', 'Agradecer y arreglarse con un proveedor', 'Nadie ve tus moldes. Cuesta plata y tarda más.', [cash(-0.8, 'manufacture'), dev(2), relT(4)], 'finProveedor'),
      ],
    },
    finHorno: {
      delayDays: [24, 36], kind: 'staff', ...voz('composites'), end: true, outcome: 'un rival prestó el horno y nadie miró los moldes, casi', subject: ['Noches en {sedeRival}'],
      body: ['Fuimos nueve noches. Nos dejaban la llave y café. Taparon sus propias piezas con sábanas para que no viéramos y nosotros tapamos las nuestras. Parecía una casa cerrada por vacaciones.\n\nEl último día destapamos una cada uno, a propósito. No te voy a decir cuál.'],
      effects: [fab(4), relT(4), inst('factory', 10)],
    },
    finProveedor: {
      delayDays: [24, 36], kind: 'staff', ...de('edificio'), end: true, outcome: 'la planta se secó y el desagüe ahora tiene nombre', subject: ['Planta seca'],
      body: ['Quedó todo como antes, menos la cámara nueva, que quedó mejor. Alguien le pintó una marca en la pared con la fecha y la altura del agua, y abajo escribieron los nombres de los que vinieron esa noche.\n\nYo no la taparía.'],
      effects: [inst('factory', 14), fab(3)],
    },
  },
};

const receso: StorylineDef = {
  id: 'receso', title: 'Una luz prendida en agosto', cooldownDays: 340, first: 'luz',
  weight: s => si(!isShutdown(s) && ((mes(s) === 8 && dia(s) >= 14) || (mes(s) === 9 && dia(s) <= 14)), contraMeta(s) < 0 ? 4 : 2), actors: rival(),
  stages: {
    luz: {
      delayDays: [0, 3], kind: 'decision', ...de('sistemas'), urgent: true, expiresDays: 4, subject: ['Alguien corrió cálculos durante el cierre'],
      body: ['Volvimos y revisé los registros. En los catorce días de cierre obligatorio el clúster de {equipo} tenía que estar apagado. Una noche hubo tres horas de cálculo, repartidas en trabajos chicos con nombre de «mantenimiento».\n\nSe hicieron con el usuario de una persona de aerodinámica. No es una orden de nadie, creo. Es alguien que no pudo parar. El registro queda guardado y la FIA puede pedirlo.'],
      choices: [
        op('informar', 'Avisar vos a la FIA hoy mismo', 'Llegás con la verdad antes de que pregunten. Igual hay consecuencias.', [fia(5), board(-1)], 'aviso'),
        op('cortar', 'Tirar los resultados y arreglarlo puertas adentro', 'Nadie usa lo que se calculó. Queda un registro que alguien puede leer.', [leak(4), pres(3)], az('silencio', 6, 'pregunta', 4)),
        op('mirar', 'Preguntar primero qué daban los cálculos', 'Si ya sabés el resultado, ya no sos ajeno.', [dev(4), leak(6), pres(5)], 'pregunta'),
      ],
    },
    aviso: {
      delayDays: [8, 14], kind: 'fia', ...de('fiaTecnica'), subject: ['Resolución sobre actividad durante el cierre'],
      body: ['Agradecemos la comunicación voluntaria. Se constata una actividad de cálculo restringida durante el período de cierre, limitada en tiempo y sin uso posterior.\n\nSe aplica una reducción menor del cupo aerodinámico del período en curso. El caso queda cerrado.'],
      effects: [atr(-3), fia(3)], next: 'persona',
    },
    silencio: {
      delayDays: [16, 24], kind: 'staff', ...AERO, subject: ['Gracias por no hacer ruido'],
      body: ['La persona de los cálculos me lo contó todo. Tiene 26 años, estaba de vacaciones con la familia y soñó con el borde del alerón. Entró desde la computadora del hotel.\n\nMe pidió que te diga que no lo va a hacer más. También me pidió que te diga que el borde funcionaba.'],
      next: 'persona',
    },
    pregunta: {
      delayDays: [14, 22], kind: 'decision', ...de('fiaTecnica'), urgent: true, expiresDays: 5, subject: ['Pedido de registros del clúster'],
      body: ['En el marco de los controles habituales, solicitamos los registros de uso del sistema de cálculo correspondientes a los catorce días de cierre.\n\nUn competidor señaló que su equipo publicó en redes la foto de un edificio con luces encendidas. Agradecemos respuesta en cinco días.'],
      choices: [
        op('entregar', 'Entregar los registros completos, con una carta', 'La verdad, tarde. Mejor que la verdad encontrada por otro.', [fia(-4), rep(-1), cash(-0.4, 'fines'), atr(-5)], 'persona'),
        op('tecnicismo', 'Entregarlos con el nombre que tienen: «mantenimiento»', 'Puede pasar. Si no pasa, ya no es un error: es una mentira tuya.', [pres(8)], az('persona', 5, 'finMentira', 5)),
      ],
    },
    persona: {
      delayDays: [6, 12], kind: 'decision', ...de('personal'), subject: ['Qué hacemos con quien prendió la máquina'],
      body: ['El reglamento interno me permite sancionarlo. También me permite no hacerlo.\n\nEs de lo mejor que entró en años. Si lo perdonamos, el próximo receso va a haber tres máquinas prendidas. Si lo castigamos, el próximo que sueñe con un alerón se lo va a guardar, o se lo va a contar a otro equipo.'],
      choices: [
        op('sancion', 'Suspensión de dos semanas, sin sueldo', 'Gana la regla. Pierde quien la rompió por entusiasmo.', [fab(-4), uni(1), fia(1)], 'finSancion'),
        op('castigo', 'Que explique el reglamento del cierre a todos los nuevos', 'Gana todo el mundo menos su orgullo.', [fab(3), uni(2)], 'finMaestro'),
      ],
    },
    finSancion: {
      delayDays: [24, 40], kind: 'staff', ...AERO, end: true, outcome: 'la regla se cumplió y el entusiasta aprendió a apagar la luz', subject: ['Volvió'],
      body: ['Volvió de la suspensión puntual y callado. Hace su trabajo. A las seis apaga la pantalla y se va.\n\nEs lo correcto. Antes había que echarlo.'],
      effects: [fab(-2)],
    },
    finMaestro: {
      delayDays: [24, 40], kind: 'staff', ...voz('cabinet'), end: true, outcome: 'el infractor terminó dando la clase de reglamento', subject: ['La charla más concurrida del año'],
      body: ['11:00. La charla obligatoria sobre el cierre tuvo 140 asistentes. El récord anterior era de 12.\n\nMostró su propia pantalla del hotel, con hora y todo. Se rieron con él. Después preguntaron cosas de verdad. En agosto que viene voy a dormir mejor.'],
      effects: [fab(4), uni(4), dev(3)],
    },
    finMentira: {
      delayDays: [10, 16], kind: 'fia', ...de('fiaTecnica'), end: true, outcome: 'la palabra «mantenimiento» costó más que los cálculos', subject: ['Resolución: información inexacta'],
      body: ['El análisis de los archivos muestra geometrías del auto actual. La descripción entregada por el equipo no se corresponde con la actividad realizada.\n\nSe aplica una multa y una reducción del cupo aerodinámico. Se deja constancia de que la falta principal es la inexactitud de la respuesta.'],
      effects: [cash(-1.5, 'fines'), atr(-10), fia(-10), rep(-3), board(-4), pres(6)],
      news: { headline: ['La FIA sanciona a {equipo} por trabajar durante el cierre', 'Una luz prendida en agosto le sale cara a {equipo}'], body: ['La FIA multó a {equipo} y le recortó horas de túnel por usar su sistema de cálculo durante el receso obligatorio. Según la resolución, lo más grave fue la respuesta que dio el equipo cuando le pidieron explicaciones.'], tone: -2, big: true },
    },
  },
};

const cliente: StorylineDef = {
  id: 'cliente', title: 'El hermano menor', cooldownDays: 700, first: 'propuesta',
  weight: s => { const t = player(s); return si(motorCliente(s) && temporada(s) && hechas(s) >= 3 && Object.values(s.teams).some(x => !x.isPlayer && x.pu.pu === t.pu.pu && x.pu.works), 1.3); },
  actors: s => { const t = player(s), w = Object.values(s.teams).find(x => !x.isPlayer && x.pu.pu === t.pu.pu && x.pu.works); return w ? { team: w.id, pu: t.pu.pu } : null; },
  stages: {
    propuesta: {
      delayDays: [1, 5], kind: 'decision', from: '{rival}', fromRole: 'Programa de clientes', subject: ['Una idea para los dos equipos', 'Podemos ayudarnos'],
      body: ['Usamos el mismo motor. Podríamos usar también la misma caja y la misma suspensión trasera, que son transferibles por reglamento. Les ahorramos un año de diseño y varios millones.\n\nA cambio, un trato de vecinos: información fluida, y que en la pista nadie arriesgue de más contra quien le fabrica el motor.\n\nPiénselo. No hay apuro, aunque el lunes sería ideal.'],
      choices: [
        op('todo', 'Aceptar el paquete completo', 'Plata y piezas buenas ya. El auto va a tener la trasera de otro, y su techo.', [cash(3, 'other_in'), dev(6), relT(12), rep(-1), fab(-5)], 'precio'),
        op('caja', 'Aceptar la caja, nada más', 'Ahorro sin apellido ajeno en el auto.', [cash(1.2, 'other_in'), dev(2), relT(3)], 'modo'),
        op('no', 'Rechazarlo: cada uno su auto', 'Más caro y más propio. El motorista tiene memoria.', [relT(-5), fab(4), rep(1)], 'modo'),
      ],
    },
    precio: {
      delayDays: [16, 28], kind: 'decision', ...de('legales'), subject: ['«Nadie arriesgue de más»'],
      body: ['En {ultimoLugar}, su ingeniero le mandó un mensaje al nuestro a doce vueltas del final: «recuerden que tenemos los mismos intereses». {piloto1} venía atacando al auto de ellos.\n\nNo está en el contrato. Está en el tono. Si contestamos algo, queda por escrito.'],
      choices: [
        op('atacar', 'Que sepan que en pista se corre', 'Ganan tus pilotos. Puede perder el motor del año que viene.', [mor(6, 'both'), relT(-10), uni(4)], 'finPropio'),
        op('cuidar', 'Que el ingeniero entienda el mensaje', 'Gana la relación. Pierden los pilotos, y se van a dar cuenta.', [mor(-9, 'both'), relT(8), uni(-5), leak(5)], 'finSatelite'),
      ],
    },
    modo: {
      delayDays: [14, 26], kind: 'decision', ...RENDI, subject: ['El modo que no tenemos'],
      body: ['Comparé los audios de {ultimoLugar}. {rival} usó toda la carrera un mapa de motor que a nosotros no nos mandaron. Es medio punto de potencia en cada recta. El mapa es legal. Que no lo tengamos, no tanto: el reglamento pide el mismo motor y las mismas instrucciones para todos los clientes, y ahí empieza la discusión.\n\nTengo el gráfico. Es un lindo gráfico.'],
      choices: [
        op('privado', 'Mostrárselo a {motorista} en privado', 'Les das la salida elegante.', [pol(-2)], az('finModo', 6, 'finTibio', 4)),
        op('fia', 'Mandárselo a la FIA', 'La regla está de tu lado. El proveedor va a dejar de estarlo.', [fia(3), relT(-12), dev(2)], 'finPropio'),
        op('tapa', 'Que lo encuentre un periodista', 'Presión sin firma. Nadie va a dudar de dónde salió.', [relT(-8), pres(3), leak(5), rep(-1)], 'finModo'),
      ],
    },
    finPropio: {
      delayDays: [22, 36], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'dejaron de ser el hermano menor de nadie', subject: ['El técnico del motor ya no trae galletitas'],
      body: ['El ingeniero que nos asigna {motorista} sigue siendo impecable. Contesta todo por escrito y se va a las seis. Antes traía galletitas.\n\nLos nuestros están contentos igual. El de {rival} pasó por el box y nadie se paró. Eso antes no pasaba.'],
      effects: [fab(4), uni(4), relT(-2)],
    },
    finSatelite: {
      delayDays: [22, 36], kind: 'press', ...voz('pressChief'), end: true, outcome: 'el paddock empezó a llamarlos «el equipo B»', subject: ['Nos pusieron un apodo'],
      body: ['«{rival} B». Lo dijo un comentarista, lo repitió otro, y hoy lo tenía escrito un nene en una gorra. Con marcador.\n\nPuedo desmentirlo todas las semanas. ¿Querés que lo desmienta todas las semanas? Así se instalan los apodos.'],
      effects: [rep(-2, 'team'), rep(-1), pres(4)],
    },
    finModo: {
      delayDays: [14, 24], kind: 'offer', ...MOTOR, end: true, outcome: 'el mapa de motor apareció en el correo sin una palabra', subject: ['Actualización de calibración'],
      body: ['Adjuntamos la calibración 4.2 para su uso a partir del próximo Gran Premio. Incluye el mapa por el que consultaron.\n\nEl archivo había quedado en una casilla que ya nadie revisa.'],
      effects: [mor(4, 'both'), dev(3), relT(-3)],
    },
    finTibio: {
      delayDays: [14, 24], kind: 'offer', ...MOTOR, end: true, outcome: 'el motorista contestó con tres páginas y ninguna respuesta', subject: ['Re: consulta sobre modos'],
      body: ['Valoramos el análisis enviado. Las diferencias observadas responden a condiciones ambientales y a particularidades de instalación. Quedamos a disposición para una visita técnica en el último trimestre.\n\nSaludos cordiales.'],
      effects: [fab(-2), relT(-2)],
    },
  },
};

const motorista: StorylineDef = {
  id: 'motorista', title: 'La fábrica de motores contesta tarde', cooldownDays: 600, first: 'demora',
  weight: s => si(temporada(s) && motorCliente(s) && hechas(s) >= 4 && player(s).pu.until <= s.year + 1, 1.5), actors: junto(motor, rival()),
  stages: {
    demora: {
      delayDays: [1, 5], kind: 'report', ...RENDI, subject: ['La mejora del motor llega «cuando se pueda»', 'Ellos en junio, nosotros en agosto'],
      body: ['{motorista} estrena especificación nueva en {proximoLugar} y nos avisaron que la nuestra se demora. «Un tema de producción.» El reglamento les pide tener al menos una para cada cliente desde el primer día.\n\nEl contrato dice trato igualitario. También dice «en la medida de lo razonable», que es la frase que pone uno cuando ya sabe que no va a cumplir.'],
      choices: [
        op('viajar', 'Ir a verlos en persona', 'Una tarde tuya. Los que arman motores atienden distinto a quien se sube a un avión.', [fat(4, 'manager')], 'banco', { action: 'spendHours:1' }),
        op('abogada', 'Mandar una carta de Ifeoma Adeyemi', 'Queda constancia. Y queda el clima.', [pol(-1)], 'carta'),
        op('buscar', 'Empezar a hablar con otro motorista', 'En este ambiente eso se sabe en dos días. Puede ser justo la idea.', [leak(5)], 'celos'),
      ],
    },
    banco: {
      delayDays: [3, 7], kind: 'staff', ...voz('cabinet'), subject: ['Lo que anotaste en el viaje'],
      body: ['20:40. Pasé en limpio tus notas. Uno: te mostraron el banco de pruebas y había dos motores con nuestra etiqueta, terminados. Dos: la persona que los arma no sabía que estaban demorados. Tres: el director se puso colorado.\n\nEsta última la anoté yo, por tu cara al contarlo.'],
      effects: [relT(3)], next: 'trato',
    },
    carta: {
      delayDays: [6, 11], kind: 'offer', ...MOTOR, subject: ['Respuesta a su nota'],
      body: ['Lamentamos que la situación haya requerido la intervención de su departamento legal. El suministro se ajusta al contrato vigente.\n\nEn cuanto a la renovación, les sugerimos esperar a que se despejen los temas pendientes.'],
      effects: [pres(2)], next: 'trato',
    },
    celos: {
      delayDays: [5, 10], kind: 'offer', ...MOTOR, subject: ['Nos llegaron comentarios'],
      body: ['Supimos por terceros que están evaluando alternativas. Es su derecho y lo respetamos.\n\nNos gustaría conversar antes de que se tome una decisión. Casualmente, se liberó capacidad en la línea de montaje.'],
      next: 'trato',
    },
    trato: {
      delayDays: [6, 12], kind: 'decision', ...de('finanzas'), subject: ['{motorista} puso las condiciones sobre la mesa'],
      body: ['Hay dos papeles. Uno: renovamos por tres años, 1,5 millones más por temporada, y la especificación nueva llega en diez días. El otro: no renovamos nada, la especificación llega cuando llegue y en diciembre somos libres.\n\nYo sé sumar. Lo que no sé es cuánto vale correr dos meses con el motor viejo. Eso preguntáselo a los que se bajan del auto.'],
      choices: [
        op('renovar', 'Firmar tres años y tener el motor ya', 'Motor nuevo pronto y las manos atadas hasta que te olvides por qué firmaste.', [cash(-1.5, 'pu'), dev(4), mor(3, 'both')], 'finFirmado', { action: 'spendHours:1' }),
        op('libre', 'No firmar y aguantar', 'Unas fechas de menos potencia. En diciembre negociás vos.', [mor(-3, 'both'), pol(3), rep(1)], 'finLibre'),
      ],
    },
    finFirmado: {
      delayDays: [14, 24], kind: 'staff', ...voz('chiefMechanic'), end: true, outcome: 'el motor llegó a tiempo y la firma también', subject: ['Motor nuevo'],
      body: ['Llegó en una caja sin raspones, con dos técnicos que preguntan si necesitamos algo. Suena mejor. No sé si anda mejor, pero suena.\n\nEn la tapa alguien había dejado pegada una etiqueta con fecha de hace cinco semanas. La despegué y la guardé.'],
      effects: [dev(2), fab(1)],
    },
    finLibre: {
      delayDays: [30, 45], kind: 'press', ...voz('pressChief'), end: true, outcome: 'aguantaron con el motor viejo para negociar en diciembre', subject: ['Tres motoristas me preguntaron por tu agenda'],
      body: ['Desde que se supo que quedamos libres, los tres jefes de prensa de los otros motoristas me saludan por el nombre. Uno se acordó de mi cumpleaños. Fue en febrero, pero valoro el gesto.\n\nEl de {motorista} también saluda. Con la cabeza.'],
      effects: [pol(3), rep(1)],
    },
  },
};

const grua: StorylineDef = {
  id: 'grua', title: 'El auto en el aire', cooldownDays: 500, first: 'foto',
  weight: s => si(temporada(s) && hechas(s) >= 2 && faltan(s) >= 4 && choqueUltima(s), 2.2), actors: rivalMejor,
  stages: {
    foto: {
      delayDays: [0, 2], kind: 'decision', ...AERO, urgent: true, expiresDays: 3, subject: ['Todo el mundo vio nuestro piso', 'La grúa de {ultimoLugar}'],
      body: ['La grúa de {ultimoLugar} levantó nuestro auto y lo dejó colgado un minuto y medio, girando despacio, en alta definición. Se ve todo: las aletas, el borde, el difusor que nos llevó cinco meses.\n\nEsta mañana los otros equipos tienen la foto ampliada en una pared. Nosotros también tenemos una pared. Y hoy se levantaron tres autos, no uno.'],
      choices: [
        op('mirar', 'Poner a dos personas a estudiar los pisos ajenos', 'Si van a leer el tuyo, leé los de ellos. Son horas que salen de otro lado.', [dev(4), fat(2, 'manager')], 'curva'),
        op('acelerar', 'Adelantar la evolución del piso para que la foto quede vieja', 'Llega antes y más cara. Compuestos se queda sin dormir.', [dev(6), cash(-0.7, 'manufacture'), fab(-4)], 'finVieja'),
        op('grua', 'Pedirle a la FIA que tapen los autos en la grúa', 'Van a decir que sí para el año que viene.', [fia(2), pol(-1)], 'curva'),
      ],
    },
    curva: {
      delayDays: [18, 30], kind: 'decision', ...AERO, subject: ['{rival} trajo una curva conocida'],
      body: ['En los documentos de novedades del viernes, {rival} declaró «optimización del flujo en la salida del piso». Es nuestra curva. Está copiada con tanto respeto que copiaron también un defecto: el escalón que dejamos para que entre un sensor. Ellos no tienen sensor ahí.\n\nCopiar una foto es legal. Lo que me gustaría saber es si fue sólo la foto.'],
      choices: [
        op('reir', 'Mandarles el sensor de regalo, con moño', 'Se ríe el paddock. {jefeRival}, menos.', [rep(2), fans(1.5), relT(-5), fab(4)], 'finSensor'),
        op('auditar', 'Revisar quién entró a esos planos en la fábrica', 'Puede no haber nada. Preguntar ya molesta.', [leak(-6), fab(-3)], 'finAuditoria'),
      ],
    },
    finVieja: {
      delayDays: [18, 28], kind: 'staff', ...voz('composites'), end: true, outcome: 'cuando terminaron de copiar la foto, la pieza ya era otra', subject: ['La foto quedó vieja'],
      body: ['El piso nuevo sale hoy. No se parece al de la grúa salvo en el color. Cuando los demás terminen de copiar aquél, van a tener el auto que nosotros teníamos hace un mes.\n\nMi gente duerme. No me la despiertes.'],
      effects: [dev(3), fab(2)],
    },
    finSensor: {
      delayDays: [8, 16], kind: 'driver', ...RIVAL, end: true, outcome: 'el rival devolvió el sensor montado en una placa', subject: ['Recibimos su paquete'],
      body: ['Muy amable. Lo montamos en una placa de madera y está en la entrada de nuestra sala de aerodinámica, con la leyenda «No copiar sin entender».\n\nMis ingenieros querían devolverlo con un alerón de ustedes que no funcionó. Les expliqué que ustedes ya habían sufrido bastante con ese alerón.'],
      effects: [relT(8), rep(1)],
    },
    finAuditoria: {
      delayDays: [10, 18], kind: 'staff', ...de('sistemas'), end: true, outcome: 'revisaron los accesos y no encontraron nada, salvo caras largas', subject: ['Resultado de la revisión'],
      body: ['Cuarenta y tres personas abrieron esos planos en el último mes. Las cuarenta y tres tenían que abrirlos. No salió ningún archivo.\n\nFue la foto. Ahora hay cuarenta y tres personas que saben que las miramos.'],
      effects: [fab(-3), uni(-2), leak(-4)],
    },
  },
};

export const TECNICA: StorylineDef[] = [tentado, pieza, correlacion, concepto, inundacion, receso, cliente, motorista, grua];
