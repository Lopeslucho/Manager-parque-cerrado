/** Mercado de pilotos y personal, rumores y jefes de equipo. */
import { N, type Banco } from './_kit';

export const MERCADO: Banco = {
  'market.signing': N(0.4, 'fichaje', `
previa ~ {piloto} correrá para {equipo} desde {anio} ~ El equipo confirmó el acuerdo mediante un comunicado. No se informaron las cifras del contrato.
vespertino ~ {equipo} se queda con {piloto} ~ La negociación llevó semanas y terminó con una foto y dos apretones de mano. Empieza en {anio}.
balance ~ Lo que compra {equipo} con {pilotoApellido} ~ Velocidad, por supuesto. También argumentos para la próxima reunión con patrocinadores, que en {anio} van a querer verlo en la puerta de la fábrica.
tercera ~ {pilotoApellido} a {equipo}: ¿encaja? ~ Llega en {anio} a un auto que pide otra manera de frenar. Los primeros meses de simulador van a decir más que los primeros resultados.
horquilla ~ Firmado, sellado y publicado ~ {pilotoApellido} se va a {equipo} en {anio}. Los que decían que era humo, a callar; los que decían que era fijo, también, porque ayer no decían eso.
corde ~ {pilotoApellido} cambia de colores ~ Desde {anio} vestirá los de {equipo}. Hay trajes que tardan en quedar bien.`),
  'market.signing.star': N(0.7, 'fichaje', `
vespertino ~ {piloto} deja {rival} y se va a {equipo} ~ Es el movimiento que ordena todos los demás. Desde {anio}, la mitad del paddock tendrá que recalcular sus planes.
horquilla ~ ¡Bomba! ¡{pilotoApellido} a {equipo}! ~ Lo dijimos como pregunta y ahora lo decimos con signos de exclamación. En {rival} todavía están buscando qué contestar.
balance ~ La firma que mueve el mercado ~ {pilotoApellido} pasa de {rival} a {equipo} en {anio}. Cuando se mueve una pieza así, suben todos los precios de al lado.
previa ~ {piloto} será piloto de {equipo} desde {anio} ~ Dejará {rival} al final de la temporada. Es uno de los movimientos más importantes del mercado.
chicana ~ Anoche se firmó. Esta mañana lo negaban ~ {pilotoApellido} se va de {rival} a {equipo}. Quedan varias reuniones incómodas hasta que termine el año.
tercera ~ Qué gana {equipo} y qué pierde {rival} ~ Entre {pilotoApellido} y el que venga hay, en una vuelta, más diferencia que la que da una evolución grande. En {anio} se va a notar.`, true),
  'market.renewal': N(0.3, 'fichaje', `
previa ~ {piloto} renueva con {equipo} ~ El piloto continuará en el equipo, según el comunicado difundido hoy. La duración del nuevo contrato no fue detallada.
vespertino ~ {piloto} sigue en {equipo} ~ No hubo novela. Las partes querían lo mismo y se tomaron el tiempo necesario para escribirlo.
balance ~ {equipo} asegura a {pilotoApellido} ~ Renovar antes de que se mueva el mercado casi siempre sale más barato. El equipo hizo la cuenta a tiempo.
tercera ~ Por qué le conviene a {equipo} no cambiar ~ {pilotoApellido} conoce el auto, a los ingenieros y las mañas del simulador. Eso vale tiempo de vuelta, aunque no se vea en ninguna planilla.
row ~ {equipo} y {pilotoApellido}, felices, dicen ~ Hubo anillos, metafóricamente. La fecha de la próxima discusión figura en el contrato.`),
  'market.departure': N(-0.2, 'fichaje', `
previa ~ {piloto} dejará {equipo} al final de la temporada ~ Las partes confirmaron que el contrato no será renovado. El equipo no confirmó quién ocupará la butaca.
vespertino ~ Se termina la etapa de {piloto} en {equipo} ~ Quedan carreras por delante y una despedida que se va a ir haciendo de a poco.
tercera ~ Lo que deja {pilotoApellido} en {equipo} ~ Datos, costumbres y un auto que en parte se dibujó con sus comentarios. Al que llegue le va a tocar adaptarse.
horquilla ~ Se va {pilotoApellido} ~ {equipo} lo confirmó. En el box lo saludaron uno por uno, y eso que todavía faltan carreras.
corde ~ {pilotoApellido} y {equipo}, el último tramo ~ Las separaciones acordadas tienen buena letra. Se corre hasta el final con el mismo casco.`),
  'market.sacked': N(-0.5, 'fichaje', `
previa ~ {equipo} rescinde el contrato de {piloto} ~ La decisión fue comunicada hoy por el equipo. El comunicado agradece el trabajo realizado y no da más explicaciones.
vespertino ~ {piloto} se queda sin butaca ~ {equipo} resolvió terminar el vínculo. En este deporte las explicaciones suelen caber en dos renglones, y así fue.
balance ~ Cuánto cuesta decir adiós ~ La salida de {pilotoApellido} de {equipo} tiene una indemnización que no cuenta en el tope de gastos. En la caja sí cuenta.
horquilla ~ Así, de un día para otro ~ {pilotoApellido} ya no es piloto de {equipo}. Desde acá, un abrazo: a nadie le gusta enterarse de estas cosas.
tercera ~ ¿Mejora {equipo} sin {pilotoApellido}? ~ Los tiempos dicen que la diferencia no era tanta. La decisión habla de algo más que tiempos.`),
  'market.swap': N(-0.2, 'fichaje', `
previa ~ {piloto} reemplaza a {saliente} en {equipo} ~ El cambio tiene efecto desde la próxima carrera. El equipo adaptará el asiento y los pedales antes de la primera práctica.
vespertino ~ {equipo} cambia de piloto a mitad de camino ~ Entra {piloto}, sale {saliente}. Es una decisión que se toma poco, porque obliga a tener razón enseguida.
tercera ~ Lo que hereda {pilotoApellido} ~ Un auto puesto a punto para {saliente} y ningún ensayo por delante. {equipo} tendrá que darle un par de carreras antes de juzgar.
chicana ~ Le cambiaron el nombre a la puerta ~ En {equipo} ya no dice {saliente}: dice {pilotoApellido}. El cartel estaba impreso desde hacía días.
horquilla ~ Cambio en {equipo} ~ Sale {saliente}, entra {pilotoApellido}. A uno le deseamos suerte y al otro también, que la va a necesitar más.`),
  'market.rookie': N(0.5, 'joven', `
escalon ~ {pilotoApellido} llega a la Fórmula 1 ~ {equipo} le dio la butaca para {anio}. Es la última puerta de un camino que empieza en el karting y que casi todos dejan antes.
previa ~ {piloto} debutará con {equipo} en {anio} ~ El equipo confirmó que ascenderá a la Fórmula 1. El reglamento le exige contar con la superlicencia de la FIA.
vespertino ~ {equipo} apuesta por {piloto} ~ Podía elegir a alguien con experiencia y prefirió a alguien con futuro. En {anio} se verá cuánto tarda en llegar.
tercera ~ Qué se le puede pedir a {pilotoApellido} en su primer año ~ Que termine carreras, que no pierda más de tres décimas con su compañero y que en la segunda mitad pierda menos. {equipo} debería firmar eso.
horquilla ~ ¡Tenemos debutante! ~ {pilotoApellido} se sube al auto de {equipo} en {anio}. Desde ahora no hay categoría a la que volver a pedir consejo.`),
  'market.debut': N(0.4, 'joven', `
vespertino ~ {piloto} debuta en {lugar} ~ Con el auto de {equipo} y una lista larga de cosas que no hay que olvidarse. La primera es respirar.
previa ~ Debut de {piloto} en la Fórmula 1 ~ El piloto de {equipo} disputará su primera carrera en {lugar}. Ya completó las pruebas de asiento y las sesiones de simulador.
escalon ~ Hoy corre {pilotoApellido} ~ En {lugar} y con {equipo}. Los que siguieron cada tanda en las categorías chicas van a verla de pie.
horquilla ~ Primera largada para {pilotoApellido} ~ Si en {lugar} se le escapa un segundo en el embrague, sepan disculpar. Lo raro sería que no se notara.
tercera ~ Qué mirar en el debut de {pilotoApellido} ~ El ritmo de la segunda tanda. Una vuelta rápida la hace cualquiera de los que llegan hasta acá.`),
  'market.retirement': N(0.2, 'despedida', `
vespertino ~ {piloto} anuncia su retiro ~ Se va después de {n} carreras. Lo dijo con pocas palabras, y en el paddock hubo un rato de silencio que decía el resto.
previa ~ {piloto} se retirará de la Fórmula 1 ~ El piloto disputó {n} grandes premios en la categoría. No adelantó a qué se dedicará.
corde ~ {pilotoApellido} baja del auto ~ {n} largadas. Irse en el momento elegido es un lujo que pocos se dieron.
horquilla ~ Gracias, {pilotoApellido} ~ {n} carreras y en todas nos hiciste mirar la pantalla. Cuando quieras venir a la radio, hay café.
tercera ~ {n} carreras de {pilotoApellido}, en pocas líneas ~ Mejor el domingo que el sábado, mejor con goma gastada que con goma nueva. Los ingenieros lo van a extrañar más que las estadísticas.
cordolo ~ El último saludo de {pilotoApellido} ~ {n} grandes premios. La tribuna no distingue de equipos cuando se trata de aplaudir a alguien que se va.`),
  'market.comeback': N(0.5, 'fichaje', `
previa ~ {piloto} regresa a la Fórmula 1 ~ Lo hará con {equipo}, según confirmó el equipo. Llevaba tiempo sin ser titular en la categoría.
vespertino ~ {piloto} vuelve ~ {equipo} le abrió la puerta. Los regresos son una mezcla de hambre y de cuentas pendientes, y no siempre se sabe en qué proporción.
horquilla ~ ¿Saben quién vuelve? ~ {pilotoApellido}, con {equipo}. Guardó el casco en un lugar de donde fuera fácil sacarlo.
tercera ~ Qué cambió mientras {pilotoApellido} no estaba ~ Los autos, las gomas y la cantidad de botones. {equipo} le armó un programa de simulador que asusta.
corde ~ {pilotoApellido}, segunda parte ~ Hay carreras que no terminan donde dice la estadística. {equipo} le da un capítulo más.`),
  'market.broken': N(-0.4, 'fichaje', `
previa ~ Se cayó el acuerdo entre {piloto} y {equipo} ~ Las conversaciones terminaron sin firma. Ninguna de las partes informó los motivos.
chicana ~ Estaban por firmar y no firmaron ~ {pilotoApellido} y {equipo} se levantaron de la mesa. El café había quedado servido.
balance ~ Por qué no hubo trato entre {equipo} y {pilotoApellido} ~ Cuando todo está de acuerdo menos una línea, la línea suele ser sobre plata o sobre quién va primero.
vespertino ~ {piloto} y {equipo} no llegaron a un acuerdo ~ Las dos partes hablaron bien de la otra, que es la manera educada de decir que no van a volver a intentarlo pronto.
horquilla ~ Y no fue nomás ~ {pilotoApellido} y {equipo}, tantas vueltas para esto. Ahora hay una butaca y un piloto sueltos por el mundo.`),
  'market.clause': N(-0.1, 'fichaje', `
balance ~ La cláusula que {pilotoApellido} puede usar ~ Su contrato con {equipo} tiene una salida atada a resultados. Con la tabla actual, el abogado ya puede ir sacándole punta al lápiz.
chicana ~ Letra chica ~ {pilotoApellido} tiene con qué irse de {equipo}. Tener con qué no quiere decir tener con quién.
previa ~ {piloto} podría dejar {equipo} por una cláusula contractual ~ El equipo no hizo comentarios. Ese tipo de cláusulas suele depender de la posición en el campeonato.
tercera ~ Cláusulas de rendimiento: cómo funcionan ~ Fijan un puesto y una fecha. En el caso de {pilotoApellido} con {equipo}, los números van justos.
vespertino ~ {piloto}, con la puerta abierta ~ Hay una cláusula en su contrato con {equipo}. Falta saber si la piensa usar.`),
  // ───────────── Rumores ─────────────
  'rumor.driverOut': N(-0.2, 'rumor', `
chicana ~ {pilotoApellido} tendría un pie afuera de {equipo} ~ Dejó de preguntar por el auto del año que viene. En estos lugares, eso se nota.
vespertino ~ Dudas sobre la continuidad de {piloto} en {equipo} ~ Fuentes cercanas a las conversaciones aseguran que ya hay un destino. Ninguna de las partes quiso confirmarlo.
row ~ {pilotoApellido}, comprometido con {equipo}, según {equipo} ~ La frase es del equipo. El piloto, consultado, habló del clima.
horquilla ~ Me lo dijeron dos personas que no se conocen ~ {pilotoApellido} se iría de {equipo}. No lo firmo, pero lo dejo sobre la mesa.
balance ~ El mercado ya cuenta la butaca de {pilotoApellido} ~ Hay representantes ofreciendo gente a {equipo}. Nadie ofrece para un lugar que está ocupado.
cordolo ~ {pilotoApellido} mira para otro lado ~ En el paddock se da por hecho que el año que viene no estará en {equipo}. Por hecho no quiere decir por firmado.`),
  'rumor.seat': N(-0.3, 'rumor', `
chicana ~ La silla de {pilotoApellido} hace ruido ~ En {equipo} hay quien lleva la cuenta de los puntos que faltan. No la lleva en voz baja.
vespertino ~ {piloto}, obligado a reaccionar ~ El contrato con {equipo} vence y los resultados no ayudan. Todavía hay carreras para cambiar la conversación.
tercera ~ Los números que complican a {pilotoApellido} ~ La diferencia con su compañero en {equipo} es demasiado grande para explicarla sólo con mala suerte.
balance ~ {equipo} ya escucha ofertas por la butaca de {pilotoApellido} ~ Escuchar no compromete a nada. Tampoco es gratis: se entera todo el mundo.
row ~ {equipo} «respalda por completo» a {pilotoApellido} ~ Los veteranos del paddock conocen esa expresión y suelen ponerse el saco.`),
  'rumor.driverIn': N(0.1, 'rumor', `
chicana ~ ¿{pilotoApellido} en {equipo}? ~ Los vieron en la misma mesa. Podían estar hablando de cualquier cosa, pero la mesa estaba en un lugar bastante escondido.
horquilla ~ Suena {pilotoApellido} para {equipo} ~ Suena, eh. No dije que sea. Hay canciones que suenan todo el verano y después nadie se acuerda.
vespertino ~ {equipo} habría preguntado por {piloto} ~ El contrato del piloto vence pronto. De ahí a una firma hay un trecho que muchos rumores no recorren.
cordolo ~ {equipo} sueña con {pilotoApellido} ~ La idea entusiasma a la gente y todavía no figura en ningún papel que se haya visto.
row ~ {pilotoApellido} fue visto cerca de la casa rodante de {equipo} ~ Es un paddock. Todo está cerca de todo. Igual, tomamos nota.`),
  'rumor.driverTwoTeams': N(0, 'rumor', `
balance ~ {equipo} quiere a {pilotoApellido} y {rival} no lo quiere soltar ~ Hay dos ofertas y un solo piloto, que es la mejor situación en la que puede estar un representante.
chicana ~ Tironeo por {pilotoApellido} ~ {equipo} de un lado, {rival} del otro. El teléfono del representante no se apaga ni de noche.
vespertino ~ {piloto} define su futuro ~ Las conversaciones con {equipo} existen. {rival} tiene la ventaja de lo conocido y el problema de lo conocido.
tercera ~ {pilotoApellido}: ¿{rival} o {equipo}? ~ Uno ofrece un auto que ya conoce. El otro, una idea del auto que va a tener. Es una apuesta sobre dos fábricas.
horquilla ~ Que se decida, por favor ~ {pilotoApellido} entre {rival} y {equipo}. En la redacción hicimos una votación y salió empatada.`),
  'rumor.staffOut': N(-0.2, 'rumor', `
chicana ~ {staff} tendría las valijas hechas ~ {equipo} perdería a su {rol} y en {rival} ya habría un escritorio vacío con vista al estacionamiento.
vespertino ~ {rival} pretende a {staff} ~ Hoy ocupa el puesto de {rol} en {equipo}. Si hay acuerdo, vendrán meses de licencia obligatoria.
carga ~ Lo que se llevaría {staff} ~ Los planos se quedan en {equipo}. Lo que sabe de por qué esos planos funcionan se iría a {rival}.
balance ~ {rival} abre la billetera ~ Los sueldos del personal más alto quedan afuera del tope. Por eso {staff}, {rol} de {equipo}, vale lo que vale.
row ~ {equipo} no comenta, {rival} no comenta, {staff} no comenta ~ Tres silencios idénticos suelen significar algo.`),
  'rumor.boss': N(-0.3, 'rumor', `
vespertino ~ {jefe}, en la cuerda floja ~ El directorio de {equipo} espera resultados. La próxima reunión estaría fijada para después de la carrera.
chicana ~ En {equipo} ya circulan nombres ~ Ninguno es el de {jefe}. Cuando empieza la lista, cuesta frenarla.
balance ~ Los dueños de {equipo} piden explicaciones ~ {jefe} tendrá que mostrar un plan, y el plan tendrá que tener fechas.
row ~ {jefe} goza de la confianza del directorio ~ La información la difundió el directorio, que es justamente lo que nos preocupa.
horquilla ~ Ojo con {equipo} ~ Me dicen que la silla de {jefe} se mueve. No sé si se cae, pero se mueve.`),
  'rumor.sale': N(-0.1, 'rumor', `
balance ~ Hay interesados en {equipo} ~ Un equipo de Fórmula 1 vale hoy varias veces lo que valía hace diez años. Los dueños lo saben y atienden el teléfono.
vespertino ~ {equipo} podría cambiar de manos ~ Se habla de conversaciones preliminares. En la fábrica se enteraron por los diarios, como suele pasar.
chicana ~ Trajes nuevos en los pasillos de {equipo} ~ No eran de la fábrica ni de la prensa, y pidieron ver los balances.
previa ~ {equipo} no confirma versiones sobre una venta ~ El equipo aseguró que su operación continúa con normalidad. Los accionistas no respondieron a las consultas de este medio.
row ~ {equipo} no está en venta, salvo que alguien pregunte el precio ~ Alguien habría preguntado.`),
  'rumor.pu': N(0, 'rumor', `
kurven ~ {motorista} y {equipo}, cada vez más cerca ~ Los ingenieros ya habrían intercambiado las medidas del bloque. Nadie pide esas medidas por curiosidad.
chicana ~ ¿Motor nuevo para {equipo}? ~ El apellido que suena es {motorista}. El proveedor actual habría recibido una carta muy amable.
vespertino ~ {equipo} negociaría con {motorista} ~ El cambio obligaría a rediseñar la parte trasera del auto y a decidirlo con mucha anticipación.
carga ~ Qué ganaría {equipo} con un motor {motorista} ~ Otra manera de refrigerar y otra entrega de energía. También, un año de aprender mañas ajenas.
balance ~ {motorista} busca clientes y {equipo} busca motor ~ Las dos necesidades se encontraron en la misma sala, según fuentes del sector.`),
  'rumor.tension': N(-0.3, 'rumor', `
chicana ~ {pilotoApellido} y {companero} ya no almuerzan juntos ~ En {equipo} hay dos horarios de comida desde hace unas semanas. Es casualidad, dicen.
vespertino ~ Clima tenso en {equipo} ~ La relación entre {pilotoApellido} y {companero} se deterioró. El equipo lo maneja puertas adentro, con dificultad para cerrar las puertas.
horquilla ~ Se nota hasta por radio ~ {pilotoApellido} preguntó tres veces qué estaba haciendo {companero}. En {equipo} contestaron con el pronóstico del tiempo.
tercera ~ Cuando dos ingenieros dejan de compartir datos ~ En {equipo}, los grupos de {pilotoApellido} y {companero} trabajan cada vez más separados. El auto lo paga antes que los pilotos.
row ~ {pilotoApellido} y {companero} se respetan muchísimo, aclara {equipo} ~ Nadie había preguntado.`),
  'rumor.tech': N(-0.1, 'rumor', `
carga ~ Los rivales miran {pieza} de {equipo} ~ Hay una interpretación del reglamento que algunos consideran ingeniosa y otros quisieran ver por escrito.
chicana ~ ¿Qué esconde {equipo}? ~ Cada vez que alguien se acerca a mirar {pieza}, aparece un mecánico con una manta.
vespertino ~ Comentarios sobre el auto de {equipo} ~ La atención está puesta en {pieza}. Por ahora no hay reclamos formales.
kurven ~ {equipo} y una zona gris ~ La duda es si {pieza} {?pl|cumplen|cumple} lo que dice la regla o lo que la regla quiso decir. Son dos discusiones distintas.
row ~ Tres equipos tienen preguntas sobre {pieza} de {equipo} ~ Los tres aseguran que preguntan para un amigo.`),
  'rumor.denied': N(0, 'rumor', `
previa ~ {equipo} negó conversaciones con {pilotoApellido} ~ El equipo desmintió las versiones difundidas en los últimos días. El entorno del piloto tampoco confirmó las conversaciones.
vespertino ~ No hay nada entre {equipo} y {pilotoApellido} ~ La desmentida fue corta y, esta vez, sonó verdadera.
goma ~ Fe de erratas ~ {pilotoApellido} no se va a {equipo}. El que lo dijo ahora dice que nunca dijo que lo decía.
horquilla ~ Bueno, no era ~ Lo de {pilotoApellido} y {equipo} no existe. Pido disculpas en nombre de los que lo juraban en el bar.
row ~ {equipo} aclara lo de {pilotoApellido} ~ Aclara que no hay nada que aclarar. Le creemos, con el recibo guardado.`),
  'rumor.driverTo': N(0.2, 'rumor', `
chicana ~ {piloto} y {equipo}: falta la foto ~ Las condiciones estarían habladas. Queda la parte de encontrar un fondo lindo y una lapicera que ande.
vespertino ~ {piloto}, en la mira de {equipo} ~ El interés existe y viene de hace tiempo, según fuentes del equipo. La respuesta depende de cómo se acomode el resto del mercado.
balance ~ {equipo} pone un número sobre la mesa para {piloto} ~ La cifra no se conoce. Que ya haya cifra dice bastante.
horquilla ~ Anoten esto: {piloto}, {equipo} ~ Si se da, lo escucharon acá. Si no se da, cambiemos de tema.
cordolo ~ {equipo} quiere a {piloto} ~ Hubo una reunión lejos del circuito. En este deporte las reuniones importantes nunca son en el circuito.
row ~ {piloto} niega estar negociando con {equipo} ~ Lo negó con precisión sospechosa: día, hora y restaurante incluidos.`),
  'rumor.talks': N(0.1, 'rumor', `
chicana ~ {equipo} se sentó con {piloto} ~ La reunión duró más que un saludo y menos que una firma.
vespertino ~ {equipo} y {piloto} conversan ~ Los contactos fueron confirmados por gente que conoce la negociación. No hay plazos.
balance ~ Empezó la negociación entre {equipo} y {piloto} ~ Primero se habla del rol, después del dinero y al final de los días de publicidad, que es donde se traban muchas.
horquilla ~ Hay charla, me confirman ~ {equipo} con {piloto}. Que haya charla es noticia; que haya acuerdo sería otra.
previa ~ {equipo} mantiene contactos con {piloto} ~ Ninguna de las partes hizo declaraciones. El mercado de pilotos permite negociar en cualquier momento del año.`),
  'rumor.retire': N(0, 'rumor', `
vespertino ~ {piloto} pensaría en el retiro ~ Lo habló con su entorno. La decisión, cuentan, no depende de los resultados.
chicana ~ ¿El último año de {piloto}? ~ Pidió fotos en circuitos donde nunca se sacaba fotos.
horquilla ~ No me digan que se va {piloto} ~ Es lo que se escucha por acá. Ojalá sea una de esas versiones que se equivocan.
corde ~ {piloto} y la pregunta que nadie quiere hacerle ~ En el paddock se habla en voz baja de una despedida.
row ~ {piloto} no piensa en el retiro, salvo cuando se lo preguntan ~ Últimamente se lo preguntan todos los jueves.`),
  'rumor.comeback': N(0.3, 'rumor', `
chicana ~ {piloto} volvió a entrenar en serio ~ Nadie se levanta a las seis para tener recuerdos.
vespertino ~ {piloto} estaría disponible para volver ~ Su entorno hizo saber que escucha propuestas. Falta que alguien tenga una butaca libre.
horquilla ~ ¿Y si vuelve {piloto}? ~ La pregunta empezó como un chiste en el estudio y a la media hora ya había llamado gente que sabía algo.
corde ~ {piloto} extraña ~ No la fama ni los viajes. Extraña los últimos treinta segundos antes de que se apaguen las luces.
balance ~ Cuánto vale hoy {piloto} ~ Experiencia, nombre y ningún contrato que romper. Para más de un equipo del medio, la cuenta cierra.`),
  'rumor.seatAtRisk': N(-0.3, 'rumor', `
chicana ~ En {equipo} miran a {piloto} con la calculadora en la mano ~ No lo miran mal. Lo miran mucho.
vespertino ~ {piloto} necesita resultados ~ Su continuidad en {equipo} está en discusión. Al equipo le gusta su trabajo; a la tabla, menos.
tercera ~ Las próximas carreras deciden el futuro de {piloto} ~ En {equipo} no hay ultimátum. Hay una planilla, que en la práctica es lo mismo.
row ~ {equipo} confirma que no confirma a {piloto} ~ «Lo hablaremos más adelante», dijeron. Más adelante queda cada vez más cerca.
horquilla ~ Se le está moviendo el asiento a {piloto} ~ Y no es la suspensión de {equipo}. Un buen domingo y nos olvidamos todos de esto.`),
  'rumor.staffTo': N(-0.1, 'rumor', `
chicana ~ {rival} le hizo ojitos a {staff} ~ Trabaja como {rol} en {equipo}. Le ofrecieron más sueldo y menos aeropuerto.
vespertino ~ {staff} podría dejar {equipo} ~ {rival} busca {rol} y su nombre encabeza la lista.
carga ~ Por qué {rival} quiere a {staff} ~ No es por lo que hizo el año pasado en {equipo}, sino por lo que descartó. Saber qué no funciona ahorra meses.
balance ~ {rival} sale de compras ~ El objetivo es {staff}, {rol} de {equipo}. Cuando el auto tiene tope, la inteligencia es lo que se paga sin límite.
row ~ {staff} está muy a gusto en {equipo} ~ También estaría muy a gusto en {rival}, según alguien que vio la oferta.`),
  // ───────────── Personal y jefes ─────────────
  'staff.signing': N(0.2, 'personal', `
previa ~ {staff} se incorpora a {equipo} ~ Se desempeñará como {rol}. La fecha de inicio depende del período de espera con su empleador anterior.
vespertino ~ {equipo} suma a {staff} ~ Llega para ocupar el puesto de {rol}. Es una firma que no llena tribunas y que en la fábrica se comentó toda la mañana.
carga ~ Qué puede cambiar con {staff} en {equipo} ~ La primera marca de quien asume como {rol} se ve en la forma de trabajar. La segunda, meses después, en el auto.
balance ~ {equipo} refuerza la plana mayor ~ {staff} será {rol}. Los equipos ya compiten tanto por gente como por décimas.
row ~ {staff} llega a {equipo} con una caja, una planta y muchas ideas ~ La planta ya tiene lugar en la oficina de {rol}.`),
  'staff.poached': N(-0.3, 'personal', `
vespertino ~ {staff} deja {equipo} por {rival} ~ {equipo} se queda sin su {rol}. Antes de empezar en el otro lado tendrá que cumplir meses de licencia.
previa ~ {rival} contrata a {staff} ~ Hasta ahora trabajaba en {equipo} como {rol}. Antes de asumir deberá cumplir un período sin trabajar en la categoría.
chicana ~ {rival} fue de compras y volvió con {staff} ~ En {equipo} cambiaron las claves de acceso antes de cambiar el cartel.
carga ~ El conocimiento también se muda ~ {staff} pasa de {equipo} a {rival}. Los meses de licencia existen para que las ideas lleguen un poco vencidas.
balance ~ Una firma que duele el doble ~ {rival} gana {rol} y {equipo} lo pierde. En una tabla apretada, la diferencia cuenta dos veces.`),
  'staff.sacked': N(-0.3, 'personal', `
previa ~ {staff} deja de trabajar en {equipo} ~ El equipo confirmó la salida de su {rol}. Sus tareas serán repartidas dentro del área hasta que haya reemplazo.
vespertino ~ Cambio en {equipo}: se va {staff} ~ Ocupaba el puesto de {rol}. El comunicado agradece los servicios prestados y no agrega nada más.
chicana ~ Una oficina vacía en {equipo} ~ Era la de {staff}. Salió por la puerta principal, saludando.
carga ~ {equipo} se queda sin {rol} en un momento raro ~ {staff} tenía proyectos a mitad de camino. Alguien los va a tener que terminar o tirar.
row ~ {equipo} y {staff} «exploran nuevos caminos» ~ {staff} explora el suyo desde esta mañana.`),
  'boss.sacked': N(-0.5, 'jefe', `
vespertino ~ {jefe} ya no conduce {equipo} ~ El directorio resolvió cambiar al jefe de equipo. Hay decisiones que tardan meses en madurar y diez minutos en comunicarse.
previa ~ {equipo} termina el contrato de {jefe} ~ El equipo anunciará en los próximos días a quien ocupe el cargo. La decisión fue comunicada al personal antes que a la prensa.
horquilla ~ Se cortó el hilo en {equipo} ~ {jefe} afuera. En esta profesión el teléfono suena para felicitarte o para esto, y suena parecido.
balance ~ Los dueños de {equipo} quieren otra cara ~ La salida de {jefe} tiene costo y no arregla el auto. Sí compra tiempo, que era lo que faltaba.
row ~ {equipo} agradece a {jefe} su contribución ~ La agradece desde el estacionamiento, donde le están pidiendo la tarjeta de acceso.`, true),
  'boss.signed': N(0.2, 'jefe', `
previa ~ {jefe} será jefe de equipo de {equipo} ~ El nombramiento fue confirmado hoy. Su primera tarea será reunirse con las áreas técnicas.
vespertino ~ {equipo} ya tiene conductor: {jefe} ~ Hereda un auto, un presupuesto y varias opiniones firmes sobre los dos.
balance ~ El encargo de {jefe} en {equipo} ~ Los dueños quieren resultados y quieren un plan. En ese orden, y con poca paciencia entre uno y otro.
tercera ~ Qué puede cambiar {jefe} este año ~ El auto, casi nada. Las reuniones, las prioridades y el humor, desde el lunes. {equipo} necesitaba al menos una de las tres.
horquilla ~ Bienvenido el lío: {jefe} llega a {equipo} ~ Le deseamos suerte, y que alguien le explique dónde está la cafetera.`),
  'boss.pressure': N(-0.4, 'jefe', `
vespertino ~ Presión sobre la conducción de {equipo} ~ El directorio espera resultados en las próximas fechas. Hay respaldo, con fecha de vencimiento.
chicana ~ En {equipo} hay reunión, y no es para brindar ~ La convocó el directorio. Pidieron café fuerte.
balance ~ Los números que miran los dueños de {equipo} ~ La tabla, la caja y los patrocinadores que vencen. Dos de tres estarían en rojo.
tercera ~ Cuánto tiempo le queda a este proyecto de {equipo} ~ El auto tiene margen para mejorar. La duda es si el directorio tiene margen para esperar.
row ~ {equipo} mantiene la calma ~ La mantiene en una sala cerrada, con las persianas bajas y tres abogados.`),
  'boss.praised': N(0.4, 'jefe', `
vespertino ~ {jefe} le cambió la cara a {equipo} ~ No hizo discursos. Ordenó prioridades, dijo que no varias veces y los resultados empezaron a llegar.
balance ~ Lo que hizo {jefe} con el mismo dinero ~ {equipo} gasta lo que gastaba y rinde más. En los directorios vecinos tomaron nota.
tercera ~ Por qué funciona {equipo} ~ Menos cambios de plan y paradas a tiempo. {jefe} no maneja el auto, pero se nota quién maneja.
horquilla ~ Un aplauso para {jefe} ~ A los jefes se los nombra cuando pierden. Hoy lo nombramos porque {equipo} anda bien.
previa ~ {equipo} atribuye su mejora a la conducción de {jefe} ~ El directorio expresó su conformidad con el trabajo realizado. La jefatura no hizo declaraciones al respecto.`),
  'boss.resigned': N(-0.2, 'jefe', `
vespertino ~ {jefe} deja {equipo} ~ Presentó la renuncia y pidió que no se le buscaran otros motivos que los que dio.
previa ~ {jefe} renunció a la conducción de {equipo} ~ El equipo aceptó la decisión e inicia la búsqueda de reemplazo. Seguirá vinculado al equipo hasta completar el traspaso.
horquilla ~ Se fue {jefe} ~ Nadie lo empujó, dicen. {equipo} se queda con el cargo vacío y con media temporada para explicar.
balance ~ Lo que deja {jefe} en {equipo} ~ Contratos firmados, obras empezadas y un sillón que hay que ocupar rápido para que los patrocinadores no pregunten.
row ~ {jefe} deja {equipo} por decisión propia, repiten en {equipo} ~ Lo repitieron tres veces, que son dos más de las necesarias.`),
  'boss.left': N(-0.1, 'jefe', `
vespertino ~ {jefe} y {equipo} terminan su vínculo ~ Fue de común acuerdo, una expresión que a veces hasta es cierta. El equipo busca reemplazo.
previa ~ {jefe} deja la jefatura de {equipo} ~ El equipo informó que la salida se acordó entre las partes. No se informó cuál será su próximo destino.
balance ~ {equipo}, sin jefe y con decisiones pendientes ~ La salida de {jefe} llega con contratos por renovar. Los representantes van a querer saber con quién hablan.
horquilla ~ Se despide {jefe} ~ Pasó por el box de {equipo} a saludar y se quedó más de una hora. Eso no se puede fingir.
tercera ~ {equipo} después de {jefe} ~ El auto ya está dibujado y las próximas carreras no cambian. Lo que cambia es quién contesta cuando algo sale mal.`, true),
};
