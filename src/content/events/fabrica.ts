/** Sucesos de la fábrica: hornos, moldes, pesos, turnos y vecinos. */
import { AERO, DISENO, DT, RENDI, de, voz } from '../cast';
import { antiguedad, apurados, daysOk, diasGp, entre, faltan, hay, mes, nadie, player, proyectos, si, temporada } from '../cond';
import { board, cash, conf, dev, fab, fans, inst, leak, legal, mor, op, pol, pres, rep, uni } from '../fx';
import type { EventDef } from '../types';
import { con, enCurso, enTaller, ev } from './_kit';

const obra = { actors: nadie, vars: enCurso };
export const FABRICA: EventDef[] = [
  ev('horno-turno', s => si(temporada(s) && enTaller(s), 2), voz('composites'), 'decision', ['Un horno y dos fuegos', 'Esta noche entra una sola cosa al autoclave'],
    ['Tengo listos los repuestos de {proximoLugar} y tengo lista la primera tanda de {pieza}. El autoclave cura una cosa por noche: seis horas subiendo, dos a 175 grados y el resto bajando despacio.\n\nSi entran los repuestos, la mejora se corre un día. Si entra la mejora, viajan con dos alerones contados. Avisame antes de las siete, que después cierro la puerta y no la abre ni el presidente.',
      'Mañana sale el camión y hoy se me juntó todo. {^pieza} o los repuestos de {proximoLugar}: los dos juntos no caben, ya lo probé con cartones.\n\nA mí me da igual cuál. No me da igual que decidan a las once de la noche.'],
    { ...obra, choices: [op('repuestos', 'Los repuestos', 'Viajan tranquilos y la mejora espera.', [dev(-2), conf(1)]), op('mejora', 'La mejora', 'Un día ganado. Si alguien toca un muro, hay que improvisar.', [dev(3), pres(2)]), op('dos', 'Las dos, con turno extra y horno alquilado', 'Se puede. Lo paga Finanzas y lo sufre el turno noche.', [cash(-0.12, 'manufacture'), dev(2), fab(-2)])] }),

  ev('maqueta-dedo', s => si(proyectos(s) > 0 && player(s).atr.runsLeft > 20, 1.2), voz('tunnel'), 'report', 'Se rompió una aleta de la maqueta a las tres de la mañana',
    'En la corrida 14 de {pieza} una aleta de resina de cuatro milímetros se soltó, dio la vuelta entera al circuito del túnel y volvió a pegarle a la maqueta por atrás. Es la primera vez que la veo ir más rápido que el auto.\n\nPerdimos el turno y nos quedan {corridas} corridas en el período. Los datos hasta la corrida 13 sirven; los de la 14 los guardé porque son hermosos y no significan nada.', { ...obra, vars: (s) => ({ ...enCurso(s), corridas: player(s).atr.runsLeft }), effects: [dev(-1.5)] }),

  ev('horno-pizza', s => si(faltan(s) > 0, 0.6), de('calidad'), 'decision', 'Olor a muzzarella en el horno de curado',
    'Durante el control de rutina encontré restos de queso en el horno pequeño de Compuestos. El registro muestra un ciclo de doce minutos a 220 grados, el jueves a las 2:40, con el nombre de pieza «Margarita». Los tres del turno estaban terminando el lote de {proximoLugar} y la cocina ya había cerrado.\n\nEl horno quedó fuera de servicio hasta una limpieza completa. Necesito saber si esto es una falta grave o una falta con atenuantes.',
    { cd: 1200, choices: [op('falta', 'Falta grave: es un horno certificado', 'La regla queda clara. El turno noche va a comer frío y callado.', [fab(-4), dev(-0.5)]), op('cena', 'Limpiar el horno y poner cena caliente para el turno noche', 'Ataca la causa. Es un gasto fijo más.', [cash(-0.05, 'salStaff'), fab(5)]), con(op('margarita', 'Pedir la receta', 'Sunniva no se va a reír.', [fab(3), uni(1)]), 'No me resultó gracioso. Tampoco la encontré mal hecha. El horno vuelve a servicio mañana a las 8.')] }),

  ev('titanio', s => si(enTaller(s), 1.1), de('produccion'), 'decision', ['El titanio llegó sin papeles', 'Doce barras y ningún certificado'],
    'El proveedor entregó las doce barras para los insertos de {pieza}. El material parece correcto; el certificado de la colada, no: corresponde a otro lote. Dicen que el papel bueno llega «en estos días».\n\nPuedo mecanizar ahora y rezar por el correo, o mandar una muestra al laboratorio, que tarda cuatro días. Si mecanizo y el lote está mal, tiramos las barras y las horas.',
    { ...obra, choices: [op('laboratorio', 'Mandar la muestra', 'Cuatro días que no estaban en el plan.', [dev(-2), cash(-0.01, 'manufacture')]), op('mecanizar', 'Mecanizar ya', 'Se gana la semana. El riesgo queda adentro de una pieza que gira.', [dev(2), legal(-2), pres(2)]), op('devolver', 'Devolver el lote y cambiar de proveedor', 'Más caro, y el proveedor nuevo no nos conoce.', [cash(-0.09, 'manufacture'), dev(-1), fab(1)])] }),

  ev('gramos', s => si(temporada(s), 1.3), DISENO, 'decision', ['Faltan bajar 1,8 kilos', 'La balanza no perdona'],
    'El {chasis} salió de {ultimoLugar} con 1,8 kilos por encima de lo que deberíamos pesar. No es una pieza: son cuarenta cositas que engordaron cada una un poquito, como todos en invierno.\n\nLa salida rápida es sacarle pintura y dejar el carbono a la vista. La lenta es rediseñar soportes, uno por uno. Comercial ya me avisó que donde quiero sacar pintura hay un logo.',
    { cd: 300, choices: [op('pintura', 'Sacar pintura', 'Se nota en la balanza y en la foto.', [dev(2), fans(-0.5), { type: 'sponsorSat', value: -4 }]), op('soportes', 'Rediseñar los soportes', 'Mes y medio de dibujar cosas que nadie va a ver.', [dev(-2), dev(1.5, 'nextCar')]), op('dejar', 'Dejarlo así', 'Se corre con lo que pesa.', [mor(-1), fab(1)])] }),

  ev('corte-luz', s => si(proyectos(s) > 1 && player(s).facilities.cfd.condition < 90, 0.8), de('sistemas'), 'report', 'Corte de luz en la sala de cálculo',
    'A las 22:16 se cortó la alimentación de {sede} durante once segundos. Los generadores arrancaron en nueve. En los dos que faltan se cayeron 340 trabajos de cálculo.\n\nRecuperamos la mitad desde los puntos de guardado. El resto hay que lanzarlo otra vez y cuenta contra el cupo, porque a la FIA el corte de luz no le parece un argumento.\n\nBaterías nuevas ya pedidas. Las viejas tenían fecha de 2017; me hago cargo.', { effects: [dev(-1.5), inst('cfd', -4)] }),

  ev('dos-decimas-mm', s => si(temporada(s) && enTaller(s) && diasGp(s) <= 12, 1.6), de('calidad'), 'decision', ['Dos décimas de milímetro', 'No firmé la pieza'],
    'La primera unidad de {pieza} está 0,2 milímetros fuera de plano en el borde de salida. La tolerancia es 0,15. Diseño dice que en pista no se va a notar. Producción dice que rehacerla son cinco días y faltan {diasGp} para el {proximoGp}.\n\nTodos tienen razón menos la regla de medir, que no opina. Mi firma está libre. La suya también sirve.',
    { ...obra, choices: [op('firmar', 'Firmar vos y que viaje', 'La pieza llega. Sunniva guarda copia de todo.', [dev(3), legal(-3)]), op('rehacer', 'Rehacerla', 'No llega a tiempo. Nadie vuelve a pedirle a Calidad que mire para otro lado.', [dev(-3), fab(2), legal(2)])] }),

  ev('visita-escuela', s => si(entre(s, 3, 11) && !(mes(s) === 8), 0.7), voz('cook'), 'info', 'Vinieron treinta chicos de una escuela de {sede}',
    'Comieron fideos y preguntaron de todo. Uno le preguntó a {dt} por qué el auto no tiene limpiaparabrisas. {^dt} se quedó pensando un rato más largo de lo que se piensa para contestarle a un chico.\n\nOtra nena quiso saber quién lava las medias de los mecánicos. Nadie supo. Averigüé: cada uno las suyas.', { cd: 700, effects: [fab(2), fans(0.5)] }),

  ev('estacionamiento', s => si(hay(s, 'headAero') && hay(s, 'chiefDesigner') && faltan(s) > 0 && daysOk(s, 3, 60), 0.5), de('edificio'), 'decision', 'La guerra del lugar número 7',
    'El lugar 7 del estacionamiento de {sede} está al lado de la puerta y es a la sombra. Siempre fue de Diseño. Esta semana Aerodinámica puso un cono. Diseño corrió el cono. Aerodinámica trajo dos conos y calculó, con un software que cuesta una fortuna, que el 7 tiene «mejor flujo de entrada».\n\nHoy, con {diasGp} días por delante hasta {proximoLugar}, los dos jefes de área fueron a medir el cono. Apareció también una cadena. Yo tengo la tenaza. Usted me dice.',
    { cd: 1500, choices: [op('nadie', 'Que el 7 sea para quien llegue primero', 'Van a empezar a llegar a las seis.', [fab(1), dev(0.5)]), op('mes', 'Que lo use cada mes quien haya hecho la mejor pieza', 'Un premio ridículo. Funcionan muy bien los premios ridículos.', [fab(3), dev(1), uni(-1)]), con(op('bici', 'Convertirlo en estacionamiento de bicicletas', 'Los dos bandos quedan unidos contra vos.', [uni(3), fab(-1)]), 'Hecho. Entran nueve bicicletas. Por ahora hay una, y es mía.')] }),

  ev('impresora', s => si(player(s).facilities.factory.level >= 2, 0.5), de('sistemas'), 'info', 'Alguien imprimió un dinosaurio',
    'La impresora de titanio de la nave 2 trabajó tres horas el domingo en un archivo llamado «soporte_final_FINAL_ok». Es un tiranosaurio de once centímetros. Está muy bien resuelto: tiene refuerzos internos y pesa 38 gramos.\n\nEl material vale unos 400 dólares. El dinosaurio apareció hoy arriba del escritorio de {dt}, sin nota. Nadie en {equipo} sabe nada, con una unanimidad que me emociona.', { cd: 1500, effects: [fab(2)] }),

  ev('caja-negra', s => si(proyectos(s) > 1 && player(s).facilities.cfd.level >= 2, 1), de('simulacion'), 'decision', 'Un programa que acierta y no explica',
    'Probamos un modelo que propone formas a partir de todo lo que corrió {equipo} hasta hoy. Le pedimos ideas para {pieza} y devolvió treinta. Veintiséis son absurdas. Cuatro son mejores que las nuestras, y nadie en la sala puede decir por qué.\n\n{jefeAero} no quiere montar nada que no entienda. Yo tampoco, salvo cuando miro el número.',
    { ...obra, cd: 900, choices: [op('usar', 'Fabricar una de las cuatro y medirla', 'Rápido. Si falla, no vamos a saber qué aprender.', [dev(4), fab(-2)]), op('entender', 'Que Aerodinámica desarme una hasta entenderla', 'Lento y nuestro.', [dev(1), dev(2, 'nextCar'), fab(2)]), op('no', 'Dejar el programa para después', 'Se pierde una ventaja que otros quizás no pierdan.', [fab(1)])] }),

  ev('turno-noche', s => si(apurados(s) > 0, 1.8), voz('composites'), 'decision', 'Las chicas del turno noche',
    'Llevan diecinueve noches seguidas laminando {pieza}. Ayer una puso la fibra al revés y se dio cuenta sola, a las cinco, y lloró de bronca. No pasó nada, la capa se despega. Pero yo prefiero tirar una tela y no una persona.\n\nNo piden plata. Piden saber cuándo termina.',
    { ...obra, choices: [op('fecha', 'Ponerle fecha: esta semana es la última', 'La pieza va a tardar algo más.', [dev(-3), fab(6)]), op('plata', 'Pagar doble y terminar el lote', 'Sirve una vez. {^compuestos} dice que no es lo que pidieron.', [cash(-0.15, 'salEngineers'), dev(2), fab(-3)]), op('ir', 'Ir vos a las cinco de la mañana', 'No cura una pieza más rápido. Igual lo van a contar.', [fab(4), { type: 'fatigue', target: 'manager', value: 5 }])] }),

  ev('impacto', s => si(entre(s, 11, 1), 2.4), DISENO, 'decision', ['La trompa {anioProx} no pasó el ensayo de choque', 'Seis por ciento de más'],
    'Era el ensayo frontal, el importante. La trompa frenó el carro en la distancia correcta y con un pico de fuerza un seis por ciento más alto de lo permitido. No pasó. Se deshizo muy lindo, si sirve de algo.\n\nPodemos agregar capas y volver el martes: suma 600 gramos, bien adelante, donde menos los quiero. O rediseñar el cono y volver en tres semanas, con el calendario mirándonos.',
    { cd: 330, choices: [op('capas', 'Agregar capas', 'Pasa casi seguro y pesa para siempre.', [dev(-1, 'nextCar'), cash(-0.15, 'development')]), op('cono', 'Rediseñar el cono', 'Mejor pieza, si llega.', [dev(2, 'nextCar'), cash(-0.35, 'development'), pres(3)])] }),

  ev('espejado', s => si(enTaller(s), 0.7), de('produccion'), 'report', 'Un molde perfecto para el lado equivocado',
    'El molde izquierdo de {pieza} salió impecable. El derecho también salió izquierdo. Alguien espejó el archivo dos veces, una para corregir a quien ya lo había corregido.\n\nTenemos dos izquierdos de exposición. El derecho está listo el jueves. Agregué una flecha pintada en cada bloque, tamaño vaca.', { ...obra, cd: 700, effects: [dev(-2), cash(-0.04, 'manufacture')] }),

  ev('buzon', s => si(faltan(s) > 0, 0.9), voz('tunnel'), 'decision', 'La mejor idea del buzón es de quien limpia el túnel',
    'Yolanda Prieto limpia todas las noches la sección de pruebas de {equipo}. Dejó un papel en el buzón: dice que el polvo se junta siempre en el mismo rincón, detrás de la rueda trasera izquierda de la maqueta, y nunca en el derecho. «Debe ser que ahí el aire se cansa.»\n\nLo medí. Tiene razón. Tenemos una asimetría que nadie había visto porque todos miramos pantallas.',
    { cd: 1500, choices: [op('premio', 'Darle el premio a la mejor idea del año', 'Es lo que dice el reglamento del buzón. Aerodinámica se lleva un golpecito.', [fab(6), dev(2), cash(-0.01, 'salStaff')]), op('callar', 'Corregir la asimetría y mencionarla en privado', 'Se arregla igual. Yolanda se entera de que fue útil.', [dev(2), fab(1)]), con(op('invitar', 'Invitarla a la reunión de aerodinámica de los martes', 'Raro para todos. Puede ser lo mejor del mes.', [fab(4), uni(2), dev(1.5)]), 'Vino con el cuaderno donde anota qué se ensucia. Nos quedamos una hora con ese cuaderno.')] }),

  ev('goteo', s => si(faltan(s) > 0 && antiguedad(s) >= 8, 0.4), de('edificio'), 'info', 'El auto de la recepción pierde aceite',
    'El auto histórico que está en la entrada de {sede} dejó una mancha del tamaño de una pizza. Hace años que no arranca y no debería tener una gota.\n\nPuse una bandeja. La gente que visita se saca fotos con la bandeja. Un proveedor me dijo que le parecía «un detalle precioso».', { cd: 1500, effects: [fans(0.5)] }),

  ev('simulacro', s => si(diasGp(s) > 4, 0.6), de('edificio'), 'info', 'El simulacro de incendio salió mal y bien',
    'Sonó la alarma a las 11. En cuatro minutos había 600 personas en la playa de estacionamiento, que es buen tiempo. Faltaban siete. Estaban en el túnel, en medio de una corrida, y contestaron por el interno que «si es de verdad, avisen».\n\nAnoté sus nombres para la charla de seguridad. {^tunelera} figura primera en la lista y lo discute.', { cd: 700, effects: [fab(1)] }),

  ev('vecinos', s => si(player(s).facilities.factory.level >= 3 || !!player(s).facilities.windTunnel.upgrading, 0.8), de('edificio'), 'decision', 'Los vecinos de {sede} juntaron firmas',
    'Son 214 firmas por el ruido del túnel a la noche. Medí en la casa más cercana: 41 decibeles, legal por uno. La señora de esa casa no discute los decibeles. Dice que lo que no la deja dormir es el momento en que para.\n\nPodríamos poner una pantalla de árboles y acero. O no hacer nada, que estamos en regla.',
    { cd: 1500, choices: [op('pantalla', 'Pagar la pantalla acústica', 'Plata que no hace ir más rápido a nadie.', [cash(-0.45, 'facilities'), rep(1), fans(1)]), op('regla', 'Contestar que cumplimos la norma', 'Es cierto. La intendencia renueva permisos el año que viene.', [rep(-1), pol(-1)]), op('turno', 'Terminar las corridas nocturnas a las once', 'La señora duerme. Tu maqueta también.', [dev(-2), fans(1), rep(0.5)])] }),

  ev('aspiradora', s => si(temporada(s), 0.6), voz('telemetry'), 'info', 'Dato: apareció el sensor de {ultimoLugar}',
    'Dato: el sensor de presión que dimos por perdido en {ultimoLugar} estaba adentro de la aspiradora del garaje. Vale 14.000 dólares y sigue calibrado. La aspiradora vale 90.\n\nPropuse medir la presión de la aspiradora mientras estuvo adentro. Tengo los datos. Son buenísimos.', { cd: 900, effects: [cash(0.014, 'other_in'), fab(1)] }),

  ev('agua-torre', s => si(proyectos(s) > 0 && entre(s, 6, 9), 1), de('sistemas'), 'decision', 'El clúster no aguanta el calor',
    'Hace cuatro días que en {sede} no baja de 34 grados y la sala de cálculo está en 29, que es como 45 para una máquina. Tuve que apagar un tercio de los nodos.\n\nPuedo alquilar dos equipos de frío, ruidosos y carísimos, o dejar un tercio apagado hasta que refresque. También puedo abrir las puertas y poner ventiladores, que es lo que ya hice a escondidas.',
    { cd: 330, choices: [op('alquilar', 'Alquilar el frío', 'Se calcula a toda máquina y se paga por día.', [cash(-0.11, 'facilities'), dev(1)]), op('esperar', 'Trabajar con dos tercios', 'Más lento y en silencio.', [dev(-2)]), op('noche', 'Pasar los cálculos pesados a la madrugada', 'Gratis en plata. Emeka va a dormir con el teléfono en la mano.', [fab(-2), dev(0.5)])] }),

  ev('mesa-luz', s => si(proyectos(s) >= 3, 1.1), DT, 'decision', ['Tres proyectos y dos manos', 'Alguien tiene que esperar'],
    'Tenemos {n} proyectos abiertos y gente para dos. Todos avanzan, ninguno llega. Lo sé porque hoy tres personas distintas me pidieron al mismo dibujante para el mismo jueves.\n\nPrefiero que me digas cuál no es importante. Si te contesto yo, el dueño de ese proyecto me retira el saludo.',
    { actors: nadie, vars: s => ({ n: proyectos(s) }), cd: 250, choices: [op('uno', 'Todo al más adelantado', 'Uno llega. Los otros se enfrían.', [dev(3), fab(-2)]), op('repartir', 'Que sigan los tres, con menos reuniones', 'Nadie se ofende y nadie termina.', [dev(1), fab(1)]), op('gente', 'Contratar dibujantes por tres meses', 'Entran mañana y aprenden dónde está el baño en una semana.', [cash(-0.35, 'salEngineers'), dev(3)])] }),

  ev('ruido-caja', s => si(temporada(s), 0.9), RENDI, 'decision', 'Un ruido en el banco de la caja',
    'En la hora 31 del ensayo, la caja que va a {proximoLugar} hace un «tac» al pasar de sexta a séptima. No pierde aceite, no sube de temperatura y los números dan bien. {^mecanico} le puso la mano encima, cerró los ojos y dijo «no me gusta».\n\nAbrirla son dos días. Si no la abrimos, la usamos con el «tac» adentro.',
    { cd: 300, choices: [op('abrir', 'Abrirla', 'Dos días y quizás nada.', [cash(-0.05, 'manufacture'), fab(2), conf(1)]), op('usar', 'Confiar en los números', 'Los números no tienen manos.', [pres(2), fab(-1)]), op('repuesto', 'Mandar la de repuesto y abrir esta con calma', 'Lo más prudente, hasta que haga falta otra de repuesto.', [cash(-0.08, 'logistics'), pres(1)])] }),

  ev('foto-cuaderno', s => si(proyectos(s) > 0, 0.7), AERO, 'info', 'Un dibujo del vuelo desde {ultimoLugar}',
    'En el vuelo de vuelta de {ultimoLugar} dibujé en la bolsa del avión cómo creo que {rival} hace trabajar el borde del difusor. La azafata la miró con preocupación.\n\nLa pasé a CFD hoy. No es lo que hacen ellos. Es mejor para nosotros: aplicado a {pieza} da un poco más de carga y no molesta atrás. Guardé la bolsa en un folio.', { ...obra, effects: [dev(3)] }),

  ev('orden-escritorio', s => si(faltan(s) > 0, 0.5), voz('cabinet'), 'decision', 'La luz de la oficina de {disenador}',
    '23:15. Tres líneas. Uno: la oficina de Diseño tiene la luz prendida desde el lunes. Dos: adentro hay una bolsa de dormir. Tres: el plano que está en la mesa es el del auto {anioProx} y está fechado hoy, tachado, y hoy, otra vez.\n\nNo es una emergencia. Lo anoto antes de que lo sea.',
    { cd: 700, choices: [op('casa', 'Mandar un auto y que se vaya a dormir', 'Se pierde impulso. Se gana una persona para la semana que viene.', [fab(2), dev(-1, 'nextCar')]), op('comida', 'Mandar comida y dejar que siga', 'Hay noches en que sale algo.', [dev(2, 'nextCar'), fab(-2)])] }),

  ev('auditoria-iso', s => si(entre(s, 2, 10), 0.4), de('calidad'), 'info', 'Aprobamos la auditoría, con una observación',
    'El auditor externo recorrió {sede} durante dos días y encontró una sola irregularidad: en el depósito de resinas hay un cartel que dice «prohibido entrar» y debajo, a mano, «salvo que sepas».\n\nSolicita retirar la segunda parte. Compuestos solicita retirar al auditor.', { cd: 700, effects: [board(1), fab(1)] }),

  ev('proveedor-chico', s => si(faltan(s) > 4, 0.8), de('finanzas'), 'decision', 'Un proveedor de once empleados',
    'Los que nos hacen los tornillos especiales son once personas en un galpón. Los hacen mejor que nadie. Me llamó la dueña: el banco le cerró la línea de crédito y si no le adelantamos seis meses, cierra antes de fin de mes.\n\nEl proveedor grande hace el mismo tornillo, peor y más barato. {^mecanico} dice que con esos se le barren los dedos. Son 380.000 dólares de adelanto.',
    { cd: 1500, choices: [op('adelantar', 'Adelantar los seis meses', 'Si cierran igual, perdimos la plata y los tornillos.', [cash(-0.38, 'manufacture'), fab(3), rep(0.5)]), op('cambiar', 'Pasarse al proveedor grande', 'Ahorro real y tornillos correctos.', [cash(0.1, 'other_in'), fab(-3)]), op('comprar', 'Comprar el galpón con todo adentro', 'Once empleados nuevos y un tornillo propio. Finanzas necesita sentarse.', [cash(-1.4, 'facilityBuild'), dev(2), inst('factory', 5)])] }),

  ev('copia-llave', s => si(s.climate.leaks > 25, 1.1), de('sistemas'), 'decision', 'Una tarjeta entró dos veces y salió una',
    'El martes a las 20:14 la tarjeta de un contratista entró al edificio de Diseño de {sede}, y a las 20:31 entró otra vez sin haber salido. O el contratista atraviesa paredes o hay una copia.\n\nPuedo cambiar todas las tarjetas esta noche: mañana habrá una cola de 600 personas en la puerta y nadie va a trabajar hasta las diez. O sigo esa tarjeta en silencio unos días.',
    { choices: [op('cambiar', 'Cambiar todas las tarjetas', 'Medio día perdido y la puerta cerrada.', [leak(-8), dev(-1), fab(-1)]), op('seguir', 'Seguir la tarjeta', 'Podemos saber quién es. Mientras tanto entra.', [leak(-3), pres(2)])] }),
];
