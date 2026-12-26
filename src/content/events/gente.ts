/** Sucesos de la gente que no maneja: sueldos, oficios, errores, llegadas y despedidas. */
import { DT, RENDI, STF, de, voz } from '../cast';
import { apurados, daysOk, directorio, entre, faltan, hay, nadie, proyectos, puesto, rival, sequia, si, temporada } from '../cond';
import { board, cash, conf, dev, fab, fat, inst, leak, legal, mor, op, pit, pol, pres, relT, rep, uni } from '../fx';
import type { EventDef } from '../types';
import { cierra, con, deja, enCurso, enTaller, ev, tras } from './_kit';

const obra = { actors: nadie, vars: enCurso };
export const GENTE: EventDef[] = [
  ev('planilla-sueldos', s => si(faltan(s) > 0, 0.9), de('personal'), 'decision', ['La planilla de sueldos salió de paseo', 'Todos saben cuánto gana el de al lado'],
    'El archivo con los sueldos de {equipo} estuvo once minutos en una carpeta compartida. Lo abrieron 64 personas. A esta hora, digamos 700.\n\nHay dos soldadores con el mismo oficio y 9.000 dólares de diferencia. Hay una analista que gana más que su jefe y no lo sabía ninguno de los dos. Tengo una fila en la puerta y todavía no dije nada.',
    { cd: 2200, expiresDays: 4, choices: [
      op('bandas', 'Publicar una escala por oficio y que se discuta con números', 'Ordena todo. Quien quede arriba de la escala va a sentir que le bajaste el precio.', [fab(4), uni(2), cash(-0.6, 'salEngineers'), deja('planilla', 1)]),
      op('emparejar', 'Emparejar a los de abajo, uno por uno y en silencio', 'Resuelve los casos que gritan. Los que no gritan se van a enterar igual.', [cash(-0.9, 'salEngineers'), fab(2), deja('planilla', 2)]),
      op('nada', 'Pedir disculpas por la filtración y no tocar nada', 'Es lo que hacen casi todos. Se pasa, o se guarda.', [fab(-6), uni(-3), leak(-3)])] }),
  ev('planilla-escala', s => si(tras(s, 'planilla', 1, 120), 5), de('personal'), 'info', 'La escala de sueldos, medio año después',
    'Un número: en {sede} renunciaron cuatro personas desde que publicamos la escala. El año anterior, en los mismos meses, once.\n\nDe esas cuatro, dos eran muy buenas. Se fueron porque la escala tenía un techo y otro equipo no. Una me lo explicó dibujando la escala en el reverso de un recibo y saltando la última línea con el dedo.', { effects: [fab(4), dev(-1), cierra('planilla')] }),
  ev('planilla-goteo', s => si(tras(s, 'planilla', 2, 60), 5), de('personal'), 'decision', 'Vuelve la planilla, con otra letra',
    'Los arreglos en silencio duraron lo que dura un almuerzo. Ahora hay en {sede} una lista nueva, hecha a mano, con quiénes recibieron aumento y quiénes no. Está pegada en el baño de la nave 2 y tiene mejor ortografía que la nuestra.\n\nMe preguntan cuál fue el criterio. Fue quién vino a quejarse.',
    { choices: [op('decirlo', 'Reconocerlo y armar una escala ahora', 'Tarde y más cara. Al menos es la misma para todos.', [cash(-0.7, 'salEngineers'), fab(3), rep(-0.5), cierra('planilla')]), op('aguantar', 'Sacar la lista del baño y seguir', 'Van a encontrar otro baño.', [fab(-5), uni(-4), cierra('planilla')])] }),

  ev('aprendices', s => si(entre(s, 4, 8), 0.9), de('produccion'), 'decision', ['Doce lugares para aprender el oficio', 'La escuela técnica de {sede} mandó una carta'],
    'La escuela técnica de {sede} ofrece alumnos de diecisiete y dieciocho años para aprender mecanizado y laminado. Un año entero acá, con sueldo de aprendiz.\n\nUn aprendiz rompe cosas los primeros tres meses, molesta los tres siguientes y sirve los últimos seis. Después se queda veinte años o se va a la aeronáutica. {^mecanico} empezó así, y todavía guarda la primera pieza que arruinó.',
    { cd: 1500, choices: [
      op('doce', 'Tomar a los doce', 'Un maestro de taller deja la máquina para enseñar todo el año.', [cash(-0.4, 'salStaff'), dev(-2), fab(3), deja('aprendices', 1)]),
      op('dos', 'Tomar a dos, los mejores', 'Casi no se nota. Ni ahora ni después.', [cash(-0.07, 'salStaff'), fab(1), deja('aprendices', 2)]),
      op('no', 'Este año no', 'El taller está justo. El año que viene también va a estar justo.', [fab(-1)])] }),
  ev('aprendiz-junta', s => si(tras(s, 'aprendices', 1, 300, 900), 4), de('produccion'), 'info', 'La que rompió la fresa grande',
    'Milena Kos entró con los doce aprendices y en la primera semana rompió una fresa de 1.100 dólares. Lloró en el depósito de aceites.\n\nEsta semana propuso mecanizar los insertos de {chasis} al revés, desde adentro. Son nueve minutos menos por pieza y no se marca la cara buena. Lo probé tres veces para encontrarle la trampa y no tiene. De los doce quedan siete. Me los quedo a todos.', { effects: [inst('factory', 8), dev(3), fab(4), cierra('aprendices')] }),

  ev('oferta-modelista', s => si(temporada(s) && proyectos(s) > 0, 1.2), RENDI, 'decision', ['{rival} quiere a quien mejor entiende las gomas', 'Una oferta que no podemos igualar'],
    'Ana Roldán hace el modelo de neumáticos que usamos en cada carrera. {rival} le ofreció el doble y un puesto con gente a cargo. Vino a contármelo antes de contestar, que ya es bastante.\n\nNo quiere irse. Tampoco quiere pasarse la vida siendo la mejor en un escritorio del fondo. Tiene hasta el viernes.',
    { actors: rival(true), choices: [
      op('plata', 'Igualar la oferta', 'Se queda. Y otros tres van a averiguar cómo se consigue una oferta de {rival}.', [cash(-0.35, 'salEngineers'), fab(-1), deja('modelista', 1)]),
      op('cargo', 'Darle un equipo de cuatro personas, sin igualar la plata', 'Es lo que pidió. Va a calcular menos y dirigir más, y nadie sabe si le sale.', [cash(-0.2, 'salEngineers'), dev(-1.5), fab(2), deja('modelista', 2)]),
      op('soltar', 'Desearle suerte', 'El modelo queda. Quien lo entiende, no.', [dev(-3), relT(3), fab(-2)])] }),
  ev('modelista-equipo', s => si(tras(s, 'modelista', 2, 110), 5), RENDI, 'info', 'El grupo de Ana Roldán entregó algo',
    'Los primeros dos meses fueron un desastre amable: tenía cuatro personas y seguía haciendo todo sola. Al tercero le escondí el acceso al servidor.\n\nHoy el grupo presentó un modelo que estima la caída de la goma con una vuelta y media de error. El anterior tenía tres. Lo hizo quien menos hablaba en las reuniones. Lo estrenamos en {proximoLugar}.', { effects: [dev(4), conf(2), cierra('modelista')] }),
  ev('modelista-plata', s => si(tras(s, 'modelista', 1, 90), 4), RENDI, 'decision', 'Tres ofertas de afuera en una semana',
    'Desde que igualamos lo de Ana llegaron tres ingenieros con cartas de otros equipos. Una es de {rival}. Otra tiene fecha de ayer y el papel todavía está tibio. La tercera es de una empresa de drones que no figura en ningún lado.\n\nLos tres trabajan bien. Ninguno es Ana.',
    { actors: rival(), choices: [op('no', 'No igualar a nadie más', 'Alguno se va a ir para no quedar mal.', [dev(-2), fab(-2), cierra('modelista')]), op('todos', 'Igualar a los tres', 'La cuarta carta ya se está imprimiendo.', [cash(-0.8, 'salEngineers'), fab(1), uni(-2), cierra('modelista')])] }),

  ev('error-confesado', s => si(temporada(s) && enTaller(s), 1.5), de('calidad'), 'decision', ['Alguien vino a confesar un error que nadie había visto', 'El sensor de {ultimoLugar} estaba mal puesto'],
    'Un montador, Aurel Dima, pidió hablar conmigo. En {ultimoLugar} colocó un sensor de altura girado 180 grados. Los datos de esos tres días están espejados y con ellos se decidió la forma de {pieza}.\n\nNadie se había dado cuenta. Si no decía nada, no nos enterábamos nunca. Hay que rehacer una semana de cálculos. En el taller ya se sabe, y están todos esperando qué pasa con Aurel.',
    { ...obra, cd: 1500, choices: [
      op('gracias', 'Agradecerle delante de todo el taller', 'Va a haber quien piense que equivocarse sale gratis.', [dev(-2), fab(4), deja('error', 1)]),
      op('norma', 'Aplicar la sanción que dice el manual: dos semanas sin viajar', 'El manual es claro y vale para todos. También para el próximo que tenga algo que contar.', [dev(-2), legal(1), fab(-2), deja('error', 2)]),
      op('privado', 'Resolverlo en privado y corregir los datos', 'Aurel queda tranquilo. El taller, con la duda.', [dev(-2), fab(1)])] }),
  ev('error-avisado', s => si(tras(s, 'error', 1, 70), 5), de('calidad'), 'info', 'Un aviso a las cinco de la mañana',
    'Una laminadora paró la producción de los triángulos de {chasis} porque «algo le sonó raro» al golpear una pieza con los nudillos. Tenía razón: había una burbuja del tamaño de una moneda adentro. En pista se habría abierto a 280 por hora.\n\nLe pregunté por qué frenó la línea sin pedir permiso. Me contestó: «Con lo de Aurel no pasó nada malo».', { effects: [legal(4), fab(3), conf(2), dev(-1), cierra('error')] }),
  ev('error-tapado', s => si(tras(s, 'error', 2, 70), 5), de('calidad'), 'decision', 'Encontré una reparación que nadie anotó',
    'Un soporte de {chasis} tiene una reparación prolija, casi invisible, sin registro. Alguien lo golpeó, lo arregló y lo devolvió al estante. Fue en los autos que corrieron en {ultimoLugar}.\n\nPregunté turno por turno. Todos miraron el piso. Desde la sanción a Aurel Dima no recibí un solo aviso de error. Antes recibía cuatro por mes. No creo que hayamos dejado de equivocarnos.',
    { choices: [op('perdon', 'Prometer que quien avise en 48 horas no tendrá sanción', 'Aurel va a preguntar por qué a él sí.', [fab(2), legal(3), uni(-1), cierra('error')]), op('control', 'Revisar todo dos veces, con otra firma', 'Seguro, lento y un poco triste.', [cash(-0.18, 'manufacture'), dev(-3), legal(4), cierra('error')])] }),

  ev('parto-gato', s => si(temporada(s) && daysOk(s, 4, 9), 1), voz('chiefMechanic'), 'decision', 'El del gato delantero va a ser padre',
    'La fecha del bebé de Bastian es el domingo de {proximoLugar}. Es el hombre del gato delantero, 0,2 segundos parejos, no falla nunca. Me dijo que viaja igual. Me lo dijo mirando para otro lado.\n\nEl suplente es bueno levantando y lento bajando. Lo puedo entrenar tres tardes. No le voy a pedir a Bastian que elija. Se lo pido a vos.',
    { cd: 1500, choices: [
      op('casa', 'Que se quede en casa', 'Tres tardes de práctica para el otro y a cruzar los dedos en cada parada.', [pit(-2), fab(6), uni(2)]),
      op('viaja', 'Que viaje y tenga un avión listo', 'La plata compra asientos, no horas. Puede llegar tarde.', [cash(-0.09, 'logistics'), pres(2), fab(1)]),
      con(op('decide', 'Que decida Bastian, y respetar lo que diga', 'Suena bien. Le devolvés el peso.', [fab(1), uni(-1)]), 'Se quedó. Tardó un día entero en decidirlo y no durmió. La próxima decidilo vos y le ahorrás el día.')] }),

  ev('ultimo-que-sabe', s => si(proyectos(s) > 0, 0.8), voz('composites'), 'decision', ['Se jubila el único que sabe hacer la columna de dirección', 'Lo que tiene Werner en las manos'],
    'Werner lamina la columna de dirección desde hace 26 años. No hay instructivo. Hay uno, pero lo escribió él y al final dice «hasta que se sienta bien». Se va en sesenta días, en plena preparación de {pieza}.\n\nIntentamos con dos personas buenísimas. Las piezas pasan la inspección y rompen al 80 por ciento de lo que rompen las suyas. Él no sabe explicar qué hace distinto. Lo mira, y le parece obvio.',
    { cd: 2200, vars: enCurso, actors: nadie, choices: [
      op('quedate', 'Pagarle muy bien un año más', 'Pide la mitad de los días y que nadie lo mire. El problema se corre un año.', [cash(-0.22, 'salStaff'), fab(1), deja('werner', 1)]),
      op('sombra', 'Dos aprendices pegados a él los sesenta días, sin producir nada más', 'Se atrasa todo lo demás de Compuestos.', [dev(-3), fab(2), deja('werner', 2)]),
      op('rediseno', 'Rediseñar la columna para que no dependa de nadie', 'Diseño agradece el desafío. Werner lo va a tomar como lo que es.', [cash(-0.4, 'development'), dev(-1, 'nextCar'), fab(-3)])] }),
  ev('werner-otra-vez', s => si(tras(s, 'werner', 1, 300, 800), 4), voz('composites'), 'decision', 'Werner se va de nuevo',
    'Pasó el año. Werner trajo una torta y la misma carta de renuncia, con la fecha corregida a mano. Seguimos sin saber hacer la columna de {chasis}.\n\nEsta vez no acepta plata. Dice que tiene un barco. Dice también que podría venir los martes, si alguien lo va a buscar a la estación.',
    { choices: [op('martes', 'Los martes, y mandar un auto a buscarlo', 'Cincuenta martes. Alcanza, si se aprovechan.', [cash(-0.05, 'salStaff'), dev(-1), fab(2), cierra('werner')]), op('barco', 'Dejarlo ir y resolverlo adentro', 'Va a costar tres columnas rotas en el banco. O cinco.', [dev(-3), legal(-2), cierra('werner')])] }),
  ev('werner-manos', s => si(tras(s, 'werner', 2, 90), 4), voz('composites'), 'info', 'Rompió al 104 por ciento',
    'La columna que laminó Joss, una de las sombras de Werner, rompió hoy en el banco. Hubo que ponerle más carga que a las originales.\n\nEl secreto era el pulgar: Werner tibia la fibra con el pulgar antes de doblar la esquina. En 26 años nadie se lo había visto hacer y a él no se le ocurrió contarlo. Va en los autos de {proximoLugar}. Le mandé una foto. Contestó con otra, de un pez.', { effects: [legal(3), fab(4), dev(1), cierra('werner')] }),

  ev('newton-libra', s => si(faltan(s) > 2, 0.7), de('calidad'), 'decision', 'Cuarenta y tres nacionalidades y un torque mal entendido',
    'En {sede} trabajan personas de 43 países. El jueves alguien ajustó una rueda de prueba a 74 newton metro en vez de 74 libras pie, porque en su manual anterior era así. La rueda no se salió. Casi.\n\nPropongo unificar todo en fichas con foto y número, sin palabras. Son cuatro meses de trabajo para tres personas que hoy hacen otra cosa.',
    { cd: 1500, choices: [op('fichas', 'Hacer las fichas de todo', 'Cuatro meses. Después, cualquiera puede reemplazar a cualquiera.', [cash(-0.12, 'salStaff'), dev(-2), legal(4), pit(1)]), op('criticas', 'Sólo las treinta tareas críticas', 'Rápido. La tarea treinta y uno va a pasar algún día.', [dev(-0.5), legal(2)]), op('curso', 'Un curso obligatorio de dos horas', 'Lo van a firmar todos. Lo va a escuchar la mitad.', [fab(-1), legal(0.5)])] }),

  ev('charla-diapositivas', s => si(hay(s, 'technicalDirector') && entre(s, 1, 6), 0.6), STF, 'staff', 'Una charla en la universidad, con diapositivas',
    'Me invitaron a dar la clase de cierre en una universidad cerca de {sede}. Trescientos estudiantes. Quiero mostrar cómo pensamos un auto, no cómo es el auto.\n\nLegales revisó las diapositivas y tachó 31 de 40. Las nueve que quedan incluyen la portada y la que dice «¿Preguntas?».',
    { actors: puesto('technicalDirector'), cd: 1100, choices: [op('entera', 'Que muestre lo que quiera, bajo su criterio', 'Trescientos teléfonos. Alguno va a trabajar en {rival} en dos años.', [leak(4), rep(2), fab(2)]), op('legales', 'Las nueve de Legales', 'Una charla breve.', [rep(0.5), fab(-1)]), op('viejo', 'Que cuente entero un auto de hace cinco años', 'Es historia, y se puede mostrar. A quien da la charla le gusta menos.', [rep(1.5), fab(1)])] }),

  ev('ultima-palabra', s => si(temporada(s) && hay(s, 'headPerformance') && hay(s, 'technicalDirector') && sequia(s) > 1, 1.2), RENDI, 'decision', ['¿Quién manda los viernes?', 'Una puesta a punto y dos firmas'],
    'En {ultimoLugar} pedí subir el auto dos milímetros después de la primera práctica. {^dt} pidió dejarlo, para no perder la comparación con la pieza nueva. Discutimos cuarenta minutos en el camión con los pilotos esperando afuera.\n\nLos dos teníamos un motivo. Lo que no teníamos era quién decide. Necesito que quede escrito antes de {proximoLugar}.',
    { cd: 900, choices: [op('pista', 'En el circuito decide Rendimiento', 'Mejores viernes. La fábrica va a aprender menos de cada pieza.', [conf(3), dev(-2), fab(-1)]), op('tecnica', 'Decide la Dirección técnica, siempre', 'Una sola cabeza para el auto. Los pilotos van a tener que esperar.', [dev(2), conf(-2)]), con(op('vos', 'Que te llamen a vos cuando no haya acuerdo', 'Nadie pierde la cara. Vas a pasar los viernes contestando sobre milímetros.', [fat(6, 'manager'), uni(3)]), 'Primer viernes, tres llamadas. En la tercera ya estaban de acuerdo y querían saber si vos también.')] }),

  ev('dos-dias-casa', s => si(proyectos(s) > 1 && !entre(s, 12, 1), 0.7), de('simulacion'), 'decision', 'Veintidós personas quieren calcular desde su casa',
    'Mi grupo pide dos días por semana en casa. Los cálculos corren en el servidor igual. Tres vienen de hoteles, porque alquilar en {sede} está imposible.\n\nProducción ya avisó que una fresadora no entra en un departamento, y que si mi gente se queda en pantuflas, ellos quieren algo a cambio.',
    { cd: 1500, choices: [op('si', 'Dos días en casa para quien pueda', 'El taller mira. Y hay datos que van a viajar en mochilas.', [dev(2), leak(3), uni(-3), fab(1)]), op('no', 'Todos en la fábrica', 'La mitad de las buenas ideas aparece en la fila del café. Vas a perder a alguno.', [uni(2), dev(-1), fab(-2)]), op('turnos', 'Dos días en casa, y para el taller viernes hasta el mediodía', 'Parejo. Se achica la semana de todos.', [fab(5), dev(-2)])] }),

  ev('pendrive', s => si(temporada(s), 0.8), de('legales'), 'decision', ['Lo que trajo el nuevo en el bolsillo', 'Un pendrive que no debería estar acá'],
    'Gaspard Lemaire empezó el lunes en Diseño. Viene de {rival}. Hoy dejó sobre mi escritorio un pendrive y dijo, textual: «Lo encontré en la mochila. No lo abrí. Pensé que tenía que dárselo a alguien».\n\nSi avisamos a {rival}, abrimos una investigación en nuestra propia casa. Si no avisamos y aparece, la investigación la abren otros. No recomiendo saber qué contiene.',
    { actors: rival(true), cd: 2200, urgent: true, expiresDays: 3, choices: [
      op('avisar', 'Mandarlo precintado a {rival}, con una nota', 'Correcto e incómodo. La FIA se va a enterar por el camino.', [relT(6), rep(1), pres(3), leak(-2)]),
      op('destruir', 'Destruirlo ante escribano y no decir nada', 'Quedan un acta y dos personas que saben.', [pres(1), deja('pendrive', 1, '$team')]),
      op('mirar', 'Preguntarle a Gaspard, sin abrirlo, de qué se acuerda', 'Lo que tiene en la cabeza es de él. Eso dicen los que terminan en un tribunal.', [dev(4), legal(-3), leak(2), deja('pendrive', 2, '$team')])] }),
  ev('pendrive-vuelve', s => si(tras(s, 'pendrive', 1, 80, 500) || tras(s, 'pendrive', 2, 60, 500), 3.5), de('legales'), 'fia', 'La carta que no queríamos recibir',
    'Llegó una carta de los abogados de {rival}. Hicieron un inventario y les falta un pendrive. Preguntan, con mucha cortesía, si Gaspard Lemaire trajo algo a {sede}.\n\nHay un registro de lo que pasó. Hay también una forma de contestar que no es mentira y tampoco es la respuesta. Las dos cartas están escritas. Falta la firma.',
    { actors: s => { const k = Object.keys(s.flags).find((f) => f.startsWith('guion.pendrive.') && Number(s.flags[f]) > 0); return k ? { team: k.slice('guion.pendrive.'.length) } : null; }, expiresDays: 5, choices: [
      op('verdad', 'Contar todo, con el acta', 'Tarde es mejor que nunca, y peor que en su momento.', [relT(-4), rep(-1.5), pol(-3), cierra('pendrive', '$team')]),
      op('vuelta', 'Firmar la otra carta', 'Se termina acá, si Gaspard no cambia de trabajo otra vez.', [legal(-3), pres(4), leak(2), cierra('pendrive', '$team')]),
      op('entregar', 'Presentarte vos en la FIA antes que ellos', 'Te va a costar. Elegís el momento y las palabras.', [cash(-0.5, 'fines'), rep(1), board(-3), relT(2), cierra('pendrive', '$team')])] }),

  ev('sindicato-cafe', s => si(directorio(s) > 20, 0.6), voz('cook'), 'decision', 'Sacaron la máquina de café de la nave 2',
    'Finanzas cambió la máquina de la nave 2 por una que cobra. Son 40 centavos. No es la plata: es que ahora hay que ir a buscar monedas y volver, y en esa vuelta se cruza gente que hace años no se cruzaba para quejarse junta.\n\nEl jueves hicieron 214 cafés. Me contaron en la cocina, uno por uno, lo que piensan de {equipo}.',
    { cd: 1500, choices: [op('gratis', 'Devolver la gratis en todas las naves', 'Graciela te va a mostrar cuánto sale en un año. Es bastante.', [cash(-0.09, 'salStaff'), fab(4)]), con(op('cocina', 'Mandar el café desde la cocina, a las diez y a las cuatro', 'Se junta todo el mundo dos veces por día. Eso tiene su lado bueno y su lado malo.', [fab(3), uni(3), dev(-1)]), 'El primer día fui con el carro y tardé dos horas en volver. Me dieron tres quejas, una idea buena y una receta.'), op('dejar', 'Dejarla: son 40 centavos', 'Es cierto que son 40 centavos.', [fab(-3), cash(0.03)])] }),

  ev('horas-invisibles', s => si(apurados(s) > 0 || proyectos(s) > 2, 1), de('personal'), 'decision', 'Nadie anota las horas que trabaja',
    'Crucé las entradas del estacionamiento de {sede} con las planillas. Entre lo que la gente anota y lo que la gente está hay 2.300 horas este mes. No reclaman. Las esconden, para que no los manden a casa.\n\nSi las reconozco, tengo que pagarlas y entran en el tope de gastos. Si no las reconozco, un día alguien las va a sumar por nosotros.',
    { cd: 1100, choices: [op('pagar', 'Pagarlas todas', 'Lo justo, con efecto en el tope.', [cash(-0.7, 'salEngineers'), fab(6)]), op('cortar', 'Apagar las luces a las ocho', 'Se trabaja menos. Lo que no se llega a hacer se va a notar.', [dev(-4), fab(3), uni(1)]), op('silencio', 'Dejarlo como está', 'Rinde. Hasta que alguien pregunte.', [dev(1), legal(-2), fab(-2), deja('horas', 1)])] }),
  ev('horas-inspeccion', s => si(tras(s, 'horas', 1, 100, 600), 3.5), de('fiaCap'), 'fia', 'Consulta sobre horas trabajadas y no declaradas',
    'En la revisión de los gastos informados por {equipo} se observa una diferencia entre los accesos registrados al edificio y las horas imputadas a ingeniería.\n\nSe solicita una explicación en un plazo de diez días hábiles. Una declaración voluntaria será considerada favorablemente.',
    { expiresDays: 10, choices: [op('declarar', 'Declararlas y pagar', 'Se cierra con una multa y con la gente enterada de que tenía razón.', [cash(-1.3, 'fines'), fab(2), rep(-1), cierra('horas')]), op('discutir', 'Contestar que nadie las pidió', 'Es cierto. La FIA va a preguntar quién las aceptó.', [legal(-3), pol(-3), fab(-4), cierra('horas')])] }),

  ev('dibujo-dt', s => si(hay(s, 'technicalDirector'), 0.5), DT, 'info', 'Quien riega las plantas me corrigió un dibujo',
    'Dejé en la pizarra el esquema de la suspensión del auto {anioProx}. A la mañana había una flecha agregada con marcador verde y un signo de pregunta.\n\nLa flecha tenía razón: había dibujado un brazo que no se podía montar sin sacar el motor. Pregunté en todo el piso. Fue Otilia, de la empresa que cuida las plantas. Trabajó treinta años montando ascensores. La invité a la próxima revisión y me contestó que cobra por hora.', { cd: 2200, effects: [dev(2, 'nextCar'), fab(2)] }),
];
