/**
 * Tarea 11. Variantes de los correos de personal: 29 claves, 3 variantes cada una.
 * Escrito contra el commit 2aeec34 de main (26-12-2026). Sintaxis de las llaves: src/content/text.ts.
 *
 * PERSONAL        asunto y texto. El asunto 1 va con el texto 1, y así.
 * PERSONAL_DATOS  por clave: de qué línea sale, qué trae cada variable y qué partes cambian según el caso.
 *
 * CÓMO SE ARMA (el orden importa)
 *   1. Elegir la variante i, de 0 a 2, y usarla para el asunto, el texto y todas las partes.
 *   2. Para cada parte, buscar el primer caso que se cumple («si no» es el último) y reemplazar {parte} por texto[i].
 *      Se reemplaza en la plantilla ANTES de fill(), porque ese texto puede traer variables adentro.
 *      Puede quedar vacío: fill() saca los espacios de más.
 *   3. Llamar a fill() renglón por renglón con las variables, como hace mailText en business/texts.ts.
 *   4. Si la clave tiene «renglon», armar un renglón por piloto con renglon[i] y juntarlos en {lista}.
 *
 * En «vars», «hoy» es la expresión del código que trae ese valor. Vacío: el código no la usa suelta en este correo.
 * «ya existe» quiere decir que el juego ya calcula una variable con ese nombre. Las demás son nombres propuestos.
 * Ningún texto marca el género de quien escribe. El de un piloto sólo aparece con {g:…|…|…}.
 */
export interface Caso { si: string; cuando: string; texto: string[] }
export interface Datos { origen: string; firma: string; condicion?: string; vars: Record<string, { hoy: string; trae: string }>; partes?: Record<string, Caso[]>; renglon?: string[] }

export const PERSONAL: Record<string, { subject: string[]; body: string[] }> = {
  // people/actions.ts:24
  'promoteInternal': {
    subject: [
      'Ascenso interno: {staff}',
      '{puesto} ya tiene responsable',
      '{staff} toma {puesto}',
    ],
    body: [
      '{staff} se hace cargo de {puesto} desde hoy. El área recibió bien el cambio, porque ya se conocen. En algunos temas le va a faltar experiencia.',
      'Cubrimos el puesto con alguien de la casa: {staff}. Empieza hoy mismo y no necesita presentación. Dale tiempo en lo que todavía no hizo nunca. En el área cayó bien.',
      'No hubo que salir a buscar afuera. {staff} trabajaba con nosotros, conoce a la gente y desde hoy ocupa el puesto.\n\nLe falta recorrido en algunas cosas. A favor, el resto del área apoyó la decisión.',
    ],
  },
  // people/actions.ts:45
  'oneMoreYes': {
    subject: [
      'Sigo una temporada más',
      'Cambié de idea',
      'Todavía no me voy',
    ],
    body: [
      'Me quedé pensando en lo que hablamos. Las ganas de subirme al auto siguen ahí, así que no me retiro: hago un año más. Hablá con mi representante para arreglar el contrato.',
      'Dejemos el retiro para más adelante. Quiero correr un año más.\n\nLa charla con vos ayudó, y también darme cuenta de que todavía disfruto de manejar. Mi representante espera tu llamado para cerrar los papeles.',
      'Podés sentarte con mi representante a preparar los papeles: me quedo un año más. Después de hablar con vos me hice la pregunta más simple, si me seguía levantando con ganas de correr. La respuesta fue que sí.',
    ],
  },
  // people/actions.ts:46
  'oneMoreNo': {
    subject: [
      'Me retiro igual',
      'Mi respuesta es no',
      'No va a haber un año más',
    ],
    body: [
      'Gracias por pedírmelo, lo valoro mucho. Pero no voy a cambiar de idea: este es mi último año. Prefiero irme mientras todavía me cuesta hacerlo, y disfrutar de lo que queda.',
      'Lo pensé y mantengo lo que te dije. Sé que lo pediste en serio y te lo agradezco. Quiero dejar de correr ahora, cuando todavía me duele, y no cuando ya me dé lo mismo.\n\nNos queda un tiempo de trabajo por delante. Aprovechémoslo.',
      'Te contesto rápido para que puedas planificar: me voy a fin de año. Me hizo bien que lo intentaras. Creo que es mejor parar cuando todavía duele, y eso es lo que me pasa hoy. Lo que falta, lo disfrutamos.',
    ],
  },
  // people/staff.ts:92
  'staffSigned': {
    subject: [
      'Firmó {staff}',
      'Contrato cerrado con {staff}',
      'Nueva incorporación: {staff}',
    ],
    body: [
      '{staff} aceptó la propuesta y ya está la firma. {detalle}',
      'Ya tenemos el contrato firmado de {staff}. {detalle}',
      'Podemos contar con {staff} para lo que viene. {detalle}',
    ],
  },
  // people/staff.ts:115
  'staffStarted': {
    subject: [
      'Primer día de {staff}',
      '{staff} ya trabaja con nosotros',
      'Se incorporó {staff}',
    ],
    body: [
      '{staff} ya está en la fábrica, a cargo de {puesto}. Los primeros meses va a rendir menos de lo que puede, hasta que conozca la casa.',
      'Desde hoy, {puesto} queda en manos de {staff}. No esperes todo de entrada. El rendimiento completo llega con los meses.',
      'Hoy le dimos la bienvenida a {staff}, que toma {puesto}.\n\nHay un período de adaptación de algunos meses. Conviene no sacar conclusiones antes.',
    ],
  },
  // people/staff.ts:105
  'vacancy': {
    subject: [
      'Hay que cubrir {puesto}',
      'Sin {staff} en {puesto}',
      'Puesto libre: {puesto}',
    ],
    body: [
      '{staff} ya no está en el equipo. Por ahora cubrimos el puesto con un interinato, y el área va a rendir bastante menos.\n\nHay dos caminos: buscar afuera, que lleva meses si la persona tiene contrato, o ascender hoy a alguien de la casa.',
      'Nos quedamos sin responsable en el área. Tenés dos opciones:\n\n• Mercado: hay más para elegir, pero son meses de espera si la persona está bajo contrato.\n• Ascenso interno: empieza hoy.\n\nHasta que elijas, alguien cubre el puesto de manera interina y el rendimiento baja mucho.',
      'Cada semana sin reemplazo nos cuesta rendimiento, porque un interinato no alcanza para sostener el área. El puesto quedó libre con la salida de {staff}.\n\nPodés ascender a alguien hoy o salir al mercado. Lo segundo tarda meses cuando la persona tiene contrato en otro lado.',
    ],
  },
  // people/staff.ts:156
  'poachStaff': {
    subject: [
      'Tengo una oferta de {rival}',
      '{rival} me quiere llevar',
      'Necesito hablar con vos por una oferta',
    ],
    body: [
      'Me llegó una propuesta de {rival} y no quiero que te enteres por otro lado. Es para tomar {puesto}, con un sueldo de {monto} al año{diferencia}.\n\n{animo} Tengo una semana para responder.',
      'Te escribo antes de contestarles. {rival} me ofrece {puesto} y {monto} al año{diferencia}. {animo} Me dieron una semana.',
      '{animo} {rival} me ofreció un contrato y en una semana les tengo que dar una respuesta.\n\nQuieren que me haga cargo de {puesto} y pagan {monto} al año{diferencia}. No te pido que decidas hoy, pero sí que lo hablemos antes de que se cumpla el plazo.',
    ],
  },
  // people/staff.ts:196
  'contractsExpiring': {
    subject: [
      'Personal: {cantidad|contrato|contratos} por vencer',
      'A quién renovamos antes de fin de año',
      'Renovaciones pendientes en el personal',
    ],
    body: [
      '{n:cantidad|Este contrato termina|Estos contratos terminan} el 31 de diciembre y todavía no {n:cantidad|está renovado|están renovados}:\n\n{lista}\n\nDespués de esa fecha {n:cantidad|la persona queda libre y puede|las personas quedan libres y pueden} irse a otro equipo sin cumplir preaviso.',
      'Mirá esta lista antes de que cierre el año:\n\n{lista}\n\nSin renovación al 31 de diciembre, {n:cantidad|queda libre y puede|quedan libres y pueden} firmar con cualquiera y empezar enseguida, porque no hay preaviso.',
      'El 31 de diciembre es la fecha límite para renovar. Quien no firme queda libre y sin preaviso, así que en enero podría estar trabajando en otro equipo.\n\n{n:cantidad|Falta resolver este caso|Faltan resolver estos casos}:\n\n{lista}',
    ],
  },
  // people/negotiation.ts:190
  'agreementLapsed': {
    subject: [
      'Perdimos el acuerdo con {persona}',
      'Acuerdo vencido: {persona}',
      'Faltó tu firma',
    ],
    body: [
      'Estaba todo hablado con {persona}, pero el contrato quedó una semana esperando tu firma. No esperaron más y dieron el trato por terminado.',
      'Ya no hay trato con {persona}. Teníamos una semana para firmar y se pasó, así que lo que habíamos cerrado queda sin efecto.',
      'Una semana sin firmar alcanzó para que se cayera el acuerdo con {persona}. Las condiciones ya estaban cerradas y sólo faltaba tu parte.',
    ],
  },
  // people/market.ts:136
  'rivalBid': {
    subject: [
      '{rival} hizo una oferta por {pilotoApellido}',
      'Oferta concreta por {pilotoApellido}',
      'Dos semanas para contestar por {pilotoApellido}',
    ],
    body: [
      'Te aviso antes de que te llegue por otro lado: {rival} quiere a {piloto} para {anioProx}. Ofrecen {anios|año|años} de contrato{sueldo}.{compra}\n\n{postura} Tenemos dos semanas para responder.',
      '{piloto} tiene una oferta de {rival} para {anioProx}.\n\n• Duración: {anios|año|años}.\n• Sueldo: {sueldo}.{compra}\n• Plazo para contestar: dos semanas.\n\n{postura}',
      'Nos dieron dos semanas para contestarle a {rival}, y prefiero usarlas hablando con vos. Quieren a {piloto} desde {anioProx}, por {anios|año|años}{sueldo}.{compra}\n\n{postura}',
    ],
  },
  // people/market.ts:155
  'signedElsewhere': {
    subject: [
      'El año que viene corro para {rival}',
      'Me voy a {rival}',
      'Una noticia antes de que se sepa',
    ],
    body: [
      'Quería que lo supieras por mí y no por la prensa: firmé con {rival} para la próxima temporada. Hasta la última carrera vas a tener lo mejor de mí. Gracias por haberme dado este lugar.',
      'Ya está firmado: el año próximo voy a correr para {rival}.\n\nTe agradezco la oportunidad que me diste. El compromiso con este equipo sigue hasta la última carrera, y pienso cumplirlo entero.',
      'Gracias por la confianza de este tiempo. Te escribo porque pronto se va a saber: acepté la oferta de {rival} y cambio de equipo el año que viene. Lo que falta de esta temporada lo voy a correr a fondo.',
    ],
  },
  // people/market.ts:165
  'lendRequest': {
    subject: [
      '¿Nos prestás a {pilotoApellido}?',
      'Propuesta de préstamo por {pilotoApellido}',
      'Una butaca para {pilotoApellido} en {anioProx}',
    ],
    body: [
      'Nos falta alguien para {anioProx} y pensamos en {piloto}. La idea es un préstamo por un año: nosotros pagamos el sueldo y vos recuperás a alguien que ya corrió una temporada completa de Fórmula 1.\n\nSi se queda como reserva en tu equipo, no va a correr.',
      'Nos queda una butaca libre para {anioProx} y te hago una propuesta simple por {piloto}:\n\n• Préstamo por un año.\n• El sueldo lo pagamos nosotros.\n• Corre con nosotros y después vuelve con vos.\n\nComo reserva no va a sumar carreras. Acá, sí.',
      'Si {piloto} queda como reserva en tu equipo, va a mirar las carreras desde el box. Nosotros tenemos una butaca libre en {anioProx} y nos interesa.\n\nSerían doce meses a préstamo, con el sueldo a nuestro cargo. Cuando termine, vuelve a tu equipo con un año de experiencia en Fórmula 1.',
    ],
  },
  // people/seats.ts:246
  'boardSigned': {
    subject: [
      'Firmamos con {piloto}',
      'El directorio eligió piloto',
      'Cubrimos la butaca vacía',
    ],
    body: [
      'Hoy, 1 de enero, vencía la inscripción ante la FIA y todavía quedaba una butaca sin cubrir. El directorio resolvió por vos: {piloto}, un año, {monto}.\n\nNo queremos que se repita. Esto se define antes de que termine el año.',
      '{piloto} va a ocupar la butaca que quedaba libre. Firmamos por un año, a {monto}.\n\nLo hicimos nosotros porque hoy, 1 de enero, cerraba la inscripción ante la FIA y no habías firmado con nadie para ese auto. A la mesa no le gustó tener que intervenir.',
      'Esta vez lo arreglamos nosotros, con un contrato de un año por {monto}. El nombre es {piloto}.\n\nEmpezaste enero con una butaca sin cubrir el mismo día en que vencía la inscripción ante la FIA. Que sea la última vez que el directorio se entera así.',
    ],
  },
  // people/scouting.ts:63
  'scoutFind': {
    subject: [
      'Para seguir: {piloto}',
      '{pilotoApellido}: techo de hasta {techoMax}',
      'Vale la pena mirar a {pilotoApellido}',
    ],
    body: [
      '{piloto} nos llamó la atención. Tiene {edad} años, {categoria}, y le vemos un techo de entre {techoMin} y {techoMax}. {academia}',
      'Te paso un nombre que nos gustó: {piloto}.\n\n• Edad: {edad} años.\n• Categoría: {categoria}.\n• Techo estimado: entre {techoMin} y {techoMax}.\n• Academia: {academia}.',
      'Fuimos a ver a {piloto} y volvimos con buena impresión. Tiene {edad} años y calculamos que puede llegar a un nivel de entre {techoMin} y {techoMax}.\n\n{categoria} {academia}',
    ],
  },
  // people/juniors.ts:75
  'academyRound': {
    subject: [
      'Resultados de la academia en {serie}',
      'La academia en la fecha de {serie}',
      'Parte de {serie}',
    ],
    body: [
      'Así le fue a la academia este fin de semana:\n\n{lista}',
      '{lista}\n\nEso es todo por esta fecha.',
      'Terminó la fecha de {serie}. Te paso el detalle:\n\n{lista}',
    ],
  },
  // people/drivers.ts:164
  'injury': {
    subject: [
      'Parte médico de {pilotoApellido}',
      'Sin {pilotoApellido} por unos {dias} días',
      '{pilotoApellido} no está para manejar',
    ],
    body: [
      'Por {lesion}, {piloto} va a necesitar unos {dias} días de recuperación. {ausencia} {reemplazo}',
      'Hoy revisamos a {piloto} por {lesion}. Conviene que pare unos {dias} días antes de volver a subirse a un auto. {ausencia} {reemplazo}',
      'Van a ser unos {dias} días de recuperación para {piloto}. El motivo es {lesion}, y no conviene apurar la vuelta.\n\nVamos a seguir su evolución de cerca. {ausencia} {reemplazo}',
    ],
  },
  // people/drivers.ts:171
  'cleared': {
    subject: [
      'Alta médica para {pilotoApellido}',
      '{pilotoApellido} vuelve al auto',
      'Terminó la recuperación de {pilotoApellido}',
    ],
    body: [
      '{piloto} ya puede volver a correr. La FIA hizo los controles y dieron bien.',
      'Buenas noticias: {piloto} superó la revisión de la FIA y desde hoy vuelve a ocupar su butaca.',
      'No hay más restricciones para {piloto}. Los controles de la FIA salieron bien, así que está en condiciones de correr.',
    ],
  },
  // people/drivers.ts:243
  'retirement': {
    subject: [
      'Este es mi último año',
      'Voy a dejar la Fórmula 1',
      'Hay algo que tenés que saber antes que nadie',
    ],
    body: [
      'Te lo cuento a vos primero: cuando termine la temporada dejo la Fórmula 1. Lo pensé mucho.\n\nTodavía no hablé con la prensa, así tenés tiempo de buscar reemplazo. Quiero terminar bien y dar una mano con quien venga.',
      'No quiero que te agarre de sorpresa cuando estés armando el año que viene: este es mi último año en la Fórmula 1.\n\nLa prensa todavía no lo sabe. Contá conmigo para ayudar a quien ocupe mi lugar, y para cerrar la temporada como corresponde.',
      'A fin de año me retiro de la Fórmula 1.\n\nTardé en decidirlo y prefiero que lo sepas antes que los periodistas, porque vas a tener que salir al mercado. Mientras tanto quiero cerrar de la mejor manera, y si hace falta ayudo a preparar a mi reemplazo.',
    ],
  },
  // people/drivers.ts:280
  'exitClause': {
    subject: [
      '{pilotoApellido} puede irse gratis a fin de año',
      'Cláusula de salida: {pilotoApellido}',
      'Hablemos de la continuidad de {pilotoApellido}',
    ],
    body: [
      'Se cumplió la condición del contrato de {piloto}: en el receso el equipo tenía que estar {limite}.º o mejor, y está {pos}.º. Eso le permite irse sin costo cuando termine la temporada.\n\nTengo que escuchar las ofertas que aparezcan. Si querés que siga, hablemos ahora.',
      'El contrato de {piloto} tiene una cláusula y se acaba de activar:\n\n• Lo pactado: puesto {limite} o mejor en el receso.\n• Hoy: puesto {pos}.\n• Consecuencia: puede dejar el equipo gratis a fin de año.\n\nNo significa que se vaya. Sí significa que voy a escuchar a los demás, y que si te interesa su continuidad conviene que nos sentemos pronto.',
      'Todavía estás a tiempo de convencer a {piloto}, pero la situación cambió. El equipo llegó al receso en el {pos}.º puesto y el contrato pedía, como mínimo, el {limite}.º. Con eso puede irse gratis a fin de año, y mi trabajo es escuchar propuestas.',
    ],
  },
  // people/academy.ts:134
  'reviewSeats': {
    subject: [
      'Butacas de F2 y F3 para {anioProx}',
      'Dónde va a correr la academia en {anioProx}',
      'Reservas para la academia',
    ],
    body: [
      'Tenemos que reservar lugar para la academia antes de Navidad, porque después no quedan buenas butacas.\n\n{lista}\n\nSin reserva, cada piloto corre donde encuentre un lugar.',
      'Repaso de la academia antes de elegir equipos:\n\n{lista}\n\nLas buenas butacas de F2 y F3 se ocupan antes de Navidad. Si no elegimos nosotros, cada piloto va a terminar donde haya lugar.',
      'Si no reservamos, la academia va a correr donde consiga lugar. Los mejores equipos de F2 y F3 cierran antes de Navidad.\n\nEsto es lo que hay que ubicar para {anioProx}:\n\n{lista}',
    ],
  },
  // people/academy.ts:172
  'readyForF1': {
    subject: [
      '{pilotoApellido} ya tiene la superlicencia',
      'Hay que pensar un lugar para {pilotoApellido}',
      'Superlicencia para {pilotoApellido}',
    ],
    body: [
      'Desde {anioProx}, {piloto} puede correr en Fórmula 1. Hoy le vemos un nivel de entre {nivelMin} y {nivelMax}, y un techo de entre {techoMin} y {techoMax}. {nivel} {promesa}\n\nSi no encuentra lugar con nosotros, va a aparecer otro equipo interesado.',
      '{piloto} llega a {anioProx} con la superlicencia en regla.\n\n• Nivel actual: entre {nivelMin} y {nivelMax}.\n• Techo: entre {techoMin} y {techoMax}.\n\n{nivel} {promesa} No conviene dejar pasar el tema, porque si no tiene lugar acá lo va a buscar otro equipo.',
      'Si no le damos una butaca a {piloto}, alguien más se va a interesar. Ya tiene la superlicencia para {anioProx}.\n\n{nivel} Hoy le calculamos un nivel de entre {nivelMin} y {nivelMax}, con margen para llegar a entre {techoMin} y {techoMax}. {promesa}',
    ],
  },
  // people/commitments.ts:46
  'promiseBroken': {
    subject: [
      'No cumpliste lo que acordamos',
      'Sobre tu promesa',
      'Esperaba otra cosa de vos',
    ],
    body: [
      'Lo que me prometiste no pasó: {promesa}. Mi trabajo lo voy a seguir haciendo igual, pero de esto me voy a acordar.',
      'Esto fue lo que me dijiste: {promesa}.\n\nNo se cumplió. No voy a bajar los brazos por eso, aunque la próxima vez me va a costar creerte.',
      'Te lo digo una sola vez y después sigo trabajando como siempre. Habíamos quedado en algo concreto: {promesa}. No lo respetaste, y para mí eso cuenta.',
    ],
  },
  // people/commitments.ts:70
  'commitmentDue': {
    subject: [
      '{n:dias|Falta|Faltan} {dias|día|días} para cumplirle a {nombre}',
      'Promesa por vencer: {nombre}',
      'Compromiso pendiente con {nombre}',
    ],
    body: [
      'Le prometiste esto a {nombre}: {promesa}. Hoy no se está cumpliendo y vence en {dias|día|días}.\n\n{salida}',
      '{n:dias|Queda|Quedan} {dias|día|días} y no vamos bien con lo que le prometiste a {nombre}: {promesa}.\n\n{salida}',
      'Te recuerdo un compromiso: {promesa}. Es con {nombre}, vence en {dias|día|días} y hoy no lo estamos cumpliendo. {salida}',
    ],
  },
  // people/dynamics.ts:43
  'ruleBrokenByTeam': {
    subject: [
      'Esto no es lo que firmamos',
      '¿La regla sigue valiendo?',
      'Hoy me perjudicaron',
    ],
    body: [
      'La regla era «{regla}». Hoy no se respetó y me perjudicó a mí.\n\nSi va a depender del día, decímelo ahora, y desde la próxima cada uno corre por su cuenta.',
      'Necesito saber si lo que firmamos sigue en pie. Decía «{regla}», y hoy me tocó perder a mí porque el equipo hizo otra cosa. Si las reglas van a valer algunas veces sí y otras no, prefiero saberlo y pensar en lo mío.',
      'Cuando firmamos las reglas entre pilotos, esperaba que el equipo también las cumpliera.\n\nUna decía «{regla}». Hoy hicieron otra cosa, y la consecuencia la pagué yo. Si no la van a respetar, avisame y corro para mí.',
    ],
  },
  // people/dynamics.ts:44
  'ruleBrokenByDriver': {
    subject: [
      '{pilotoApellido} se saltó una regla',
      '{companeroApellido} espera una respuesta',
      'Problema entre los pilotos por una regla',
    ],
    body: [
      '{piloto} no cumplió con lo que habíamos firmado: «{regla}».\n\n{companeroApellido} está {g:companero|indignado|indignada} y en el garaje todos miran qué vas a hacer.',
      '{companeroApellido} está {g:companero|enojadísimo|enojadísima}, y con razón: la regla era «{regla}» y {piloto} no la respetó. Los mecánicos ya lo comentan y quieren saber qué decidís.',
      'Lo firmado era esto: «{regla}». En la carrera, {piloto} hizo otra cosa, y ahora tengo a {companeroApellido} {g:companero|furioso|furiosa}.\n\nLa regla va a valer lo que hagas vos ahora. El equipo entero está pendiente, así que no lo dejaría pasar mucho tiempo.',
    ],
  },
  // people/dynamics.ts:83
  'rulesPreseason': {
    subject: [
      'Reglas entre {piloto1Apellido} y {piloto2Apellido}',
      'Antes de la primera carrera, las reglas',
      'Reglas internas para la temporada',
    ],
    body: [
      'Hay que hablar de las reglas entre compañeros. {estado} Antes de la primera carrera conviene dejar claras cuatro cosas con {piloto1Apellido} y {piloto2Apellido}:\n\n• Quién para primero en boxes.\n• Qué pasa si una parada mala cambia el orden.\n• Hasta dónde pueden pelear.\n• Quién estrena las piezas nuevas.\n\nLo que se firme hay que respetarlo. Romperlo sale más caro que no tener reglas.',
      'Este es el mejor momento para sentarte con {piloto1Apellido} y {piloto2Apellido} por las reglas internas: todavía no hay puntos en juego. {estado}\n\nHay que acordar quién tiene prioridad en boxes, si se devuelve el puesto después de una parada mala, cuánto pueden pelear en pista y para quién son las primeras piezas. No firmes algo que no vayas a cumplir, porque eso es peor que no firmar nada.',
      '{estado}\n\nTe propongo una reunión con {piloto1Apellido} y {piloto2Apellido} para repasar cuatro temas: el orden de paradas, las paradas malas que cambian posiciones, la pelea en pista y el reparto de piezas nuevas. Lo ideal es que salgan con todo claro antes de la primera carrera.\n\nDespués hay que sostenerlo: una regla rota hace más daño que una que nunca existió.',
    ],
  },
  // people/dynamics.ts:94
  'wallIgnored': {
    subject: [
      'El muro está perdiendo confianza',
      'Necesitamos que nos escuches más',
      '¿Sirve que te recomendemos?',
    ],
    body: [
      'En {malas} de las últimas {total} veces que cambiaste nuestra recomendación, salió mal. La decisión final es tuya y así tiene que ser.\n\nEl problema es que la gente ya duda antes de hablar. Vas a recibir los consejos más tarde y con menos precisión hasta que recuperemos la confianza.',
      'Vas a notar que las recomendaciones llegan tarde y menos precisas. Quiero explicarte por qué.\n\nDe las últimas {total} veces que elegiste otra cosa, {malas} terminaron mal. Nadie discute que decidís vos, pero en el muro cada uno se pregunta si sirve decir lo que ve. Hasta que eso se arregle, va a seguir así.',
      'Los números no ayudan: de tus últimos {total} cambios a nuestras recomendaciones, {malas} salieron mal. No te pido que nos hagas caso siempre, porque la última palabra es tuya. Pero el equipo de estrategia ya no habla con la misma seguridad, y mientras no se recomponga vas a tener información más lenta y menos exacta.',
    ],
  },
  // people/dynamics.ts:110
  'pitBlame': {
    subject: [
      'Qué decimos de la parada de {pilotoApellido}',
      'La prensa pregunta por boxes',
      '{segundos} segundos de más con {pilotoApellido}',
    ],
    body: [
      'Todos preguntan por los {segundos} segundos que perdimos en la parada de {pilotoApellido}. {resultado} A los mecánicos les pegó fuerte.\n\n¿Los respaldamos, admitimos el error o no decimos nada?',
      'Necesito saber qué decir sobre boxes. La parada de {pilotoApellido} duró {segundos} segundos más de lo normal y es el tema del día. {resultado}\n\nTené en cuenta que los mecánicos también van a leer lo que digas, y ya están mal.',
      'En todos los medios está la parada larga de {pilotoApellido}, con {segundos} segundos perdidos. {resultado} En boxes nadie tiene ganas de hablar. ¿Qué respondemos cuando pregunten?',
    ],
  },
  // people/pit.ts:52
  'crewOut': {
    subject: [
      'Lesión en el equipo de paradas',
      'Falta un puesto en las paradas',
      'Hay que rearmar el equipo de boxes',
    ],
    body: [
      'Perdemos a {quien} por lesión para las próximas carreras. Decime cómo lo cubrimos, así mañana empezamos a practicar.',
      'Mañana entrenamos paradas y necesito una formación nueva. {quien} tiene una lesión y se pierde las próximas carreras.\n\nPuede entrar el suplente o podemos mover tres puestos. ¿Qué preferís?',
      'La lesión de {quien} nos obliga a cambiar. No va a estar en las próximas carreras, y cuanto antes definamos el reemplazo, más días de práctica tenemos. Si me contestás hoy, mañana ya entrenamos.',
    ],
  },
};

export const PERSONAL_DATOS: Record<string, Datos> = {
  'promoteInternal': {
    origen: 'src/core/mgmt/people/actions.ts:24', firma: 'Recursos humanos',
    vars: {
      staff: { hoy: 'p.name', trae: 'nombre de la persona, ya existe' },
      puesto: { hoy: 'ROLE_ES[role]', trae: 'puesto con artículo, «la dirección técnica». Con scout va «el ojeo»: hoy sale «la ojeo»' },
    },
  },
  'oneMoreYes': {
    origen: 'src/core/mgmt/people/actions.ts:45', firma: 'el piloto o la pilota',
    condicion: 'chance(s, p): acepta seguir',
    vars: {},
  },
  'oneMoreNo': {
    origen: 'src/core/mgmt/people/actions.ts:46', firma: 'el piloto o la pilota',
    condicion: 'si no',
    vars: {},
  },
  'staffSigned': {
    origen: 'src/core/mgmt/people/staff.ts:92', firma: 'Recursos humanos',
    vars: {
      staff: { hoy: 'p.name', trae: 'nombre de la persona, ya existe' },
      fecha: { hoy: 'fechaLarga(from)', trae: 'fecha de ingreso, «lunes 14 de junio de 2027»' },
      origen: { hoy: 's.teams[old]!.name', trae: 'equipo que deja. Va dentro de {detalle}' },
    },
    partes: {
      detalle: [
        { si: 'old', cuando: 'trabajaba en otro equipo: cumple el preaviso', texto: [
          '{origen} le pidió que dejara la fábrica hoy mismo, así que ahora cumple el preaviso. Empieza con nosotros el {fecha}. Hasta ese día no puede hablar de trabajo con nadie del equipo.',
          'Falta esperar: {origen} activó el preaviso desde hoy y recién el {fecha} puede entrar a nuestra fábrica.\n\nHasta entonces, nadie del equipo le puede consultar cosas de trabajo.',
          'Fecha de ingreso: {fecha}. Antes tiene que cumplir el preaviso, porque {origen} cortó el vínculo hoy mismo. Durante ese tiempo no puede haber charlas de trabajo con nosotros.',
        ] },
        { si: 'si no', cuando: 'no tenía equipo', texto: [
          'Empieza el {fecha}.',
          'Arranca el {fecha}.',
          'Fecha de ingreso: {fecha}.',
        ] },
      ],
    },
  },
  'staffStarted': {
    origen: 'src/core/mgmt/people/staff.ts:115', firma: 'Recursos humanos',
    vars: {
      staff: { hoy: 'p.name', trae: 'nombre de la persona, ya existe' },
      puesto: { hoy: 'ROLE_ES[x.role]', trae: 'puesto con artículo, «la dirección técnica» («el ojeo»). El original lo usa sin artículo' },
    },
  },
  'vacancy': {
    origen: 'src/core/mgmt/people/staff.ts:105', firma: 'Recursos humanos',
    vars: {
      staff: { hoy: 'p.name', trae: 'nombre de la persona que deja el puesto, ya existe' },
      puesto: { hoy: 'ROLE_ES[p.role]', trae: 'puesto con artículo, «la dirección técnica» («el ojeo»)' },
    },
  },
  'poachStaff': {
    origen: 'src/core/mgmt/people/staff.ts:156', firma: 'la persona tentada',
    vars: {
      rival: { hoy: 't.name', trae: 'equipo que la llama, ya existe' },
      puesto: { hoy: 'ROLE_ES[p.role]', trae: 'puesto con artículo, «la dirección técnica». No usar {rol}: ese trae «director técnico»' },
      monto: { hoy: 'dinero(ask)', trae: 'sueldo ofrecido por año, «US$ 2,4 M»' },
    },
    partes: {
      diferencia: [
        { si: 'ask > (p.contract?.salaryM ?? 0) * 1.3', cuando: 'la oferta supera su sueldo en más de 30 %', texto: [
          '. Es bastante más que el de ahora',
          ', una diferencia grande con lo que cobro hoy',
          ', mucho más que mi sueldo actual',
        ] },
        { si: 'si no', cuando: 'la diferencia es menor', texto: [
          '',
          '',
          '',
        ] },
      ],
      animo: [
        { si: 'p.morale > 60', cuando: 'ánimo de más de 60: está a gusto en el equipo', texto: [
          'Me gusta trabajar en este equipo, pero la oferta es buena y la tengo que pensar.',
          'No estaba buscando irme, pero tampoco puedo ignorar algo así.',
          'Estoy bien acá, y por eso te lo cuento ahora.',
        ] },
        { si: 'si no', cuando: 'ánimo de 60 o menos: no está a gusto', texto: [
          'No vengo bien en este equipo desde hace un tiempo, y por eso no les dije que no.',
          'Ya venía pensando en un cambio, así que me lo tomo en serio.',
          'No la estoy pasando bien acá, y prefiero decírtelo de frente.',
        ] },
      ],
    },
  },
  'contractsExpiring': {
    origen: 'src/core/mgmt/people/staff.ts:196', firma: 'Recursos humanos',
    vars: {
      cantidad: { hoy: 'l.length', trae: 'cuántos contratos vencen, número; con 1 cambia solo a singular' },
      lista: { hoy: 'l.map(…).join(\'\\n\')', trae: 'un renglón por persona, «· Nombre, puesto: gana US$ 1,2 M», separados por salto de línea' },
    },
  },
  'agreementLapsed': {
    origen: 'src/core/mgmt/people/negotiation.ts:190', firma: 'Asesoría legal',
    vars: {
      persona: { hoy: 'who', trae: 'nombre de piloto o de personal con quien había acuerdo' },
    },
  },
  'rivalBid': {
    origen: 'src/core/mgmt/people/market.ts:136', firma: 'Representante',
    vars: {
      rival: { hoy: 't.name', trae: 'equipo que ofrece, ya existe' },
      piloto: { hoy: 'fullName(d)', trae: 'nombre y apellido, ya existe' },
      pilotoApellido: { hoy: 'd.last', trae: 'apellido, ya existe' },
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene, ya existe' },
      anios: { hoy: 'b.years', trae: 'años de contrato, número; con 1 cambia solo a singular' },
      monto: { hoy: 'dinero(b.salaryM)', trae: 'sueldo por temporada. Va dentro de {sueldo}' },
      montoCompra: { hoy: 'dinero(b.buyoutM)', trae: 'lo que pagan por el contrato vigente. Va dentro de {compra}' },
    },
    partes: {
      sueldo: [
        { si: 'chance(s, 0.6)', cuando: 'sorteo: 6 de cada 10 veces dice la cifra', texto: [
          ' y unos {monto} por temporada',
          'cerca de {monto} por temporada',
          ', con un salario cercano a {monto} por temporada',
        ] },
        { si: 'si no', cuando: 'no dice la cifra', texto: [
          ' y un buen sueldo',
          'no me dejan darte la cifra, pero es buena',
          ', con un salario importante',
        ] },
      ],
      compra: [
        { si: 'b.buyoutM', cuando: 'ofrecen comprar el contrato vigente', texto: [
          ' Además, pondrían {montoCompra} por el contrato que tiene con vos.',
          '\n• Compra del contrato actual: {montoCompra}.',
          ' También comprarían el contrato vigente por {montoCompra}.',
        ] },
        { si: 'si no', cuando: 'no hay compra', texto: [
          '',
          '',
          '',
        ] },
      ],
      postura: [
        { si: 'race', cuando: 'race = hasSeat(s, d.id): hoy es titular tuyo', texto: [
          'Vamos a escuchar, pero hoy su lugar está en tu equipo.',
          'Escuchamos a todos, aunque por ahora corre para vos.',
          'No hay nada decidido, y hoy corre en tu equipo.',
        ] },
        { si: 'si no', cuando: 'es reserva o juvenil', texto: [
          'Le ofrecen ser titular, y es difícil decirle que no a eso.',
          'Allá sería titular, y acá hoy no lo es.',
          'Es la posibilidad de correr como titular, y no aparece todos los días.',
        ] },
      ],
    },
  },
  'signedElsewhere': {
    origen: 'src/core/mgmt/people/market.ts:155', firma: 'el piloto o la pilota',
    vars: {
      rival: { hoy: 't.name', trae: 'equipo con el que firmó, ya existe' },
    },
  },
  'lendRequest': {
    origen: 'src/core/mgmt/people/market.ts:165', firma: 'jefatura de otro equipo',
    vars: {
      piloto: { hoy: 'fullName(d)', trae: 'nombre y apellido, ya existe' },
      pilotoApellido: { hoy: 'd.last', trae: 'apellido, ya existe' },
      anioProx: { hoy: 'year', trae: 'el año que viene, ya existe' },
    },
  },
  'boardSigned': {
    origen: 'src/core/mgmt/people/seats.ts:246', firma: 'Secretaría del directorio',
    vars: {
      piloto: { hoy: 'fullName(d)', trae: 'nombre y apellido, ya existe' },
      monto: { hoy: 'sal.toFixed(1).replace(\'.\', \',\')', trae: 'sueldo por el año. Conviene dinero(sal)' },
    },
  },
  'scoutFind': {
    origen: 'src/core/mgmt/people/scouting.ts:63', firma: 'Red de ojeo',
    condicion: 'techo de 88 o más y menos de 22 años',
    vars: {
      piloto: { hoy: 'd.first} ${d.last', trae: 'nombre y apellido, ya existe' },
      pilotoApellido: { hoy: 'd.last', trae: 'apellido, ya existe' },
      edad: { hoy: 'ageOf(s, d)', trae: 'edad, número. Ojo: {edad} hoy es la edad del personal; {pilotoEdad} es la del piloto' },
      serie: { hoy: 'd.series', trae: 'd.series, «F2» o «F3». Va dentro de {categoria}' },
      techoMin: { hoy: 'v.potential[0]', trae: 'techo estimado, mínimo' },
      techoMax: { hoy: 'v.potential[1]', trae: 'techo estimado, máximo' },
      equipoAcademia: { hoy: 's.teams[d.academy]?.name ?? \'otro equipo\'', trae: 'equipo dueño de la academia; puede ser el tuyo. Va dentro de {academia}' },
      piloto_g: { hoy: '', trae: 'd.gender ?? \'m\', ya existe; lo usa {g:piloto|…}' },
    },
    partes: {
      categoria: [
        { si: 'd.series === \'F2\' || d.series === \'F3\'', cuando: 'corre en F2 o F3', texto: [
          'compite en {serie}',
          '{serie}',
          'Hoy compite en {serie}.',
        ] },
        { si: 'si no', cuando: 'otra categoría o ninguna', texto: [
          'todavía no tiene categoría fija',
          'ninguna fija por ahora',
          'Todavía no tiene un lugar fijo en ninguna categoría.',
        ] },
      ],
      academia: [
        { si: 'd.academy', cuando: 'ya está en una academia', texto: [
          'Ya está en la academia de {equipoAcademia}.',
          '{equipoAcademia}',
          'Forma parte de la academia de {equipoAcademia}.',
        ] },
        { si: 'si no', cuando: 'no tiene academia', texto: [
          'Por ahora no firmó con ninguna academia.',
          'ninguna',
          'Ninguna academia {g:piloto|lo|la} contrató todavía.',
        ] },
      ],
    },
  },
  'academyRound': {
    origen: 'src/core/mgmt/people/juniors.ts:75', firma: 'Dirección de la academia',
    vars: {
      serie: { hoy: 'k', trae: '«F2» o «F3»' },
      lista: { hoy: 'lines.join(\'\\n\')', trae: 'los renglones ya armados, uno por juvenil, separados por salto de línea' },
      piloto: { hoy: '', trae: 'nombre y apellido. Va dentro de {renglon}' },
      largada: { hoy: '', trae: 'puesto de largada en la principal, quali.indexOf(d) + 1. Va dentro de {renglon}' },
      principal: { hoy: '', trae: 'puesto en la principal, at(r.results!.feature, d.id). Va dentro de {renglon}' },
      sprint: { hoy: '', trae: 'puesto en el sprint, at(r.results!.sprint, d.id). Va dentro de {renglon}' },
      campeonato: { hoy: '', trae: 'puesto en el campeonato. Va dentro de {renglon}' },
    },
    renglon: [
      '· {piloto}: {principal}.º en la principal, desde el {largada}.º, y {sprint}.º en el sprint. En el campeonato está {campeonato}.º.',
      '· {piloto}: va {campeonato}.º en la tabla. Principal, del {largada}.º al {principal}.º. Sprint, {sprint}.º.',
      '· {piloto}: salió {largada}.º y llegó {principal}.º en la principal; {sprint}.º en el sprint; {campeonato}.º en el campeonato.',
    ],
  },
  'injury': {
    origen: 'src/core/mgmt/people/drivers.ts:164', firma: 'Cuerpo médico',
    vars: {
      piloto: { hoy: 'fullName(d)', trae: 'nombre y apellido, ya existe' },
      pilotoApellido: { hoy: 'd.last', trae: 'apellido, ya existe' },
      lesion: { hoy: 'desc', trae: 'motivo sin diagnóstico, con artículo. Hoy trae «un golpe de la carrera» o «una molestia física»' },
      dias: { hoy: 'days', trae: 'días de recuperación, siempre 5 o más' },
      carreras: { hoy: 'r', trae: 'r: carreras que se pierde, número; con 1 cambia solo a singular. Va dentro de {ausencia}' },
      suplente: { hoy: 'fullName(s.drivers[sub]!)', trae: 'quien ocupa su auto. Va dentro de {reemplazo}' },
    },
    partes: {
      ausencia: [
        { si: 'i >= 0 && r > 0', cuando: 'es titular y se pierde carreras', texto: [
          'Con ese plazo se va a perder {carreras|carrera|carreras}.',
          'Eso significa {carreras|carrera|carreras} afuera.',
          'Por ahora hay que contar con {carreras|carrera|carreras} de ausencia.',
        ] },
        { si: 'i >= 0 && r === 0', cuando: 'es titular y no se pierde ninguna', texto: [
          'Debería estar para la próxima carrera.',
          'Si no hay complicaciones, llega a la próxima carrera.',
          'Con estos tiempos puede correr la próxima.',
        ] },
        { si: 'si no', cuando: 'i < 0: no es titular, no se habla de carreras', texto: [
          '',
          '',
          '',
        ] },
      ],
      reemplazo: [
        { si: 'sub && sub !== d.id && r', cuando: 'hay suplente y se pierde al menos una carrera', texto: [
          'Mientras tanto, corre {suplente}.',
          'La butaca queda para {suplente} hasta el alta.',
          'Su auto lo maneja {suplente} en ese período.',
        ] },
        { si: 'si no', cuando: 'no hay suplente o no se pierde carreras', texto: [
          '',
          '',
          '',
        ] },
      ],
    },
  },
  'cleared': {
    origen: 'src/core/mgmt/people/drivers.ts:171', firma: 'Cuerpo médico',
    vars: {
      piloto: { hoy: 'fullName(d)', trae: 'nombre y apellido, ya existe' },
      pilotoApellido: { hoy: 'd.last', trae: 'apellido, ya existe' },
    },
  },
  'retirement': {
    origen: 'src/core/mgmt/people/drivers.ts:243', firma: 'el piloto o la pilota',
    vars: {},
  },
  'exitClause': {
    origen: 'src/core/mgmt/people/drivers.ts:280', firma: 'Representante',
    vars: {
      piloto: { hoy: 'fullName(d)', trae: 'nombre y apellido, ya existe' },
      pilotoApellido: { hoy: 'd.last', trae: 'apellido, ya existe' },
      limite: { hoy: 'c.exitBelowPos', trae: 'puesto mínimo pactado en el contrato' },
      pos: { hoy: 'pos', trae: 'puesto del equipo hoy, ya existe' },
    },
  },
  'reviewSeats': {
    origen: 'src/core/mgmt/people/academy.ts:134', firma: 'Dirección de la academia',
    vars: {
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene, ya existe' },
      lista: { hoy: 'l.map(…).join(\'\\n\')', trae: 'los renglones ya armados, uno por juvenil, separados por salto de línea' },
      piloto: { hoy: '', trae: 'nombre y apellido. Va dentro de {renglon}' },
      edad: { hoy: '', trae: 'ageOf(s, d). Va dentro de {renglon}' },
      posicion: { hoy: '', trae: 'puesto en su campeonato. Va dentro de {renglon}' },
      serie: { hoy: '', trae: 'd.series, «F2» o «F3». Va dentro de {renglon}' },
      techoMin: { hoy: '', trae: 'v.potential[0]. Va dentro de {renglon}' },
      techoMax: { hoy: '', trae: 'v.potential[1]. Va dentro de {renglon}' },
    },
    renglon: [
      '· {piloto}, {edad} años: {posicion}.º en {serie}, con un techo de entre {techoMin} y {techoMax}.',
      '· {piloto} ({edad} años). Hoy, {posicion}.º en {serie}. Techo: de {techoMin} a {techoMax}.',
      '· {piloto}: tiene {edad} años y va {posicion}.º en {serie}. Le calculamos un techo de {techoMin} a {techoMax}.',
    ],
  },
  'readyForF1': {
    origen: 'src/core/mgmt/people/academy.ts:172', firma: 'Dirección de la academia',
    vars: {
      piloto: { hoy: 'fullName(d)', trae: 'nombre y apellido, ya existe' },
      pilotoApellido: { hoy: 'd.last', trae: 'apellido, ya existe' },
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene, ya existe' },
      nivelMin: { hoy: 'v.overall[0]', trae: 'nivel actual, mínimo' },
      nivelMax: { hoy: 'v.overall[1]', trae: 'nivel actual, máximo' },
      techoMin: { hoy: 'v.potential[0]', trae: 'techo, mínimo' },
      techoMax: { hoy: 'v.potential[1]', trae: 'techo, máximo' },
    },
    partes: {
      nivel: [
        { si: 'v.overall[1] >= low - 1', cuando: 'low = el menor nivel de tus titulares: está cerca', texto: [
          'No está lejos de tus titulares.',
          'Por nivel, se acerca a tus titulares.',
          'Está a poca distancia de quienes corren hoy para vos.',
        ] },
        { si: 'si no', cuando: 'todavía le falta', texto: [
          'Todavía necesita kilómetros: le serviría un año de reserva o a préstamo.',
          'Antes le haría bien un año de reserva, o a préstamo en otro equipo.',
          'Le falta experiencia, y un año de reserva o de préstamo en otro equipo se la daría.',
        ] },
      ],
      promesa: [
        { si: 'word', cuando: 'hay un compromiso abierto people:seat con esta persona', texto: [
          'Además, tiene tu promesa de una butaca.',
          'Acordate de que le prometiste una butaca.',
          '\n\nHay algo más: le prometiste una butaca.',
        ] },
        { si: 'si no', cuando: 'no hay promesa', texto: [
          '',
          '',
          '',
        ] },
      ],
    },
  },
  'promiseBroken': {
    origen: 'src/core/mgmt/people/commitments.ts:46', firma: 'piloto o personal',
    vars: {
      promesa: { hoy: 'lower(promiseText(c))', trae: 'lo prometido, en minúscula y sin punto, «un ascenso antes del viernes 4 de junio de 2027»' },
    },
  },
  'commitmentDue': {
    origen: 'src/core/mgmt/people/commitments.ts:70', firma: 'Jefatura de gabinete',
    vars: {
      nombre: { hoy: 'nameOf(s, c)', trae: 'a quién se lo prometiste, piloto o personal' },
      dias: { hoy: 'diffDays(s.date, c.due)', trae: 'días que faltan, número; con 1 cambia solo a singular' },
      promesa: { hoy: 'lower(promiseText(c))', trae: 'lo prometido, en minúscula y sin punto' },
      motivo: { hoy: 'cause', trae: 'causa ajena, «Ferreyra tiene una lesión», «hubo una sanción de la FIA». Va dentro de {salida}' },
    },
    partes: {
      salida: [
        { si: 'cause', cuando: 'outsideCause(s, c) encontró una causa ajena: lesión, suspensión, superlicencia o sanción', texto: [
          'A tu favor hay un motivo que no depende de vos: {motivo}. Te deja pedir otro plazo sin quedar mal.',
          'La causa es ajena, porque {motivo}. Sirve como argumento para renegociar la fecha.',
          'Se puede renegociar con una razón válida: {motivo}.',
        ] },
        { si: 'si no', cuando: 'no hay causa ajena', texto: [
          'Podés cumplir en ese tiempo o hablarlo antes de la fecha.',
          'O lo resolvemos en estos días, o conviene que se lo digas de frente antes de que venza.',
          'Todavía se puede cumplir. Si no vas a llegar, avisale antes.',
        ] },
      ],
    },
  },
  'ruleBrokenByTeam': {
    origen: 'src/core/mgmt/people/dynamics.ts:43', firma: 'el piloto o la pilota',
    condicion: 'boss && v: la rompió el equipo',
    vars: {
      regla: { hoy: 'text', trae: 'RULE_TEXT[rule], frase entera sin punto, «Para primero el que va adelante»' },
    },
  },
  'ruleBrokenByDriver': {
    origen: 'src/core/mgmt/people/dynamics.ts:44', firma: 'Dirección deportiva',
    condicion: 'si no, v && s.drivers[by]: la rompió un piloto',
    vars: {
      piloto: { hoy: 'fullName(o)', trae: 'quien rompió la regla, ya existe' },
      pilotoApellido: { hoy: 'o.last', trae: 'su apellido, ya existe' },
      companeroApellido: { hoy: 'v.last', trae: 'la otra parte, ya existe' },
      companero_g: { hoy: '', trae: 'v.gender ?? \'m\', ya existe; lo usa {g:companero|…}' },
      regla: { hoy: 'text', trae: 'RULE_TEXT[rule], frase entera sin punto, «Pelean, pero sin tocarse»' },
    },
  },
  'rulesPreseason': {
    origen: 'src/core/mgmt/people/dynamics.ts:83', firma: 'Dirección deportiva',
    vars: {
      piloto1Apellido: { hoy: 'a', trae: 'apellido, ya existe' },
      piloto2Apellido: { hoy: 'b', trae: 'apellido, ya existe' },
    },
    partes: {
      estado: [
        { si: 'h', cuando: 'ya hay reglas firmadas (t.houseRules)', texto: [
          'Siguen vigentes las que firmamos el año pasado, y ahora se pueden cambiar sin problemas.',
          'Las del año pasado siguen en pie, y tocarlas en esta época no molesta a nadie.',
          'Las reglas del año pasado todavía corren. Si querés cambiar algo, ahora nadie lo va a tomar mal.',
        ] },
        { si: 'si no', cuando: 'no hay ninguna firmada', texto: [
          'Por ahora no tenemos ninguna firmada.',
          'Hoy no hay nada firmado.',
          'Todavía no tenemos un acuerdo firmado entre los dos pilotos.',
        ] },
      ],
    },
  },
  'wallIgnored': {
    origen: 'src/core/mgmt/people/dynamics.ts:94', firma: 'Estrategia',
    vars: {
      total: { hoy: 'l.length', trae: 'veces que cambiaste la recomendación, de 3 a 6' },
      malas: { hoy: 'miss', trae: 'cuántas salieron mal, 3 o más' },
    },
  },
  'pitBlame': {
    origen: 'src/core/mgmt/people/dynamics.ts:110', firma: 'Comunicación',
    vars: {
      pilotoApellido: { hoy: 'd.last', trae: 'apellido, ya existe' },
      segundos: { hoy: 'Math.round(worst - med)', trae: 'segundos perdidos, 5 o más' },
      pos: { hoy: 'c.pos', trae: 'puesto final. Ojo: {pos} ya existe y es el puesto del equipo, así que hay que pasarla. Va dentro de {resultado}' },
    },
    partes: {
      resultado: [
        { si: 'c.pos <= 12', cuando: 'terminó entre los 12 primeros', texto: [
          'Terminó {pos}.º.',
          'En la clasificación final quedó {pos}.º.',
          'Terminó en el puesto {pos}.',
        ] },
        { si: 'si no', cuando: 'terminó más atrás: no se menciona', texto: [
          '',
          '',
          '',
        ] },
      ],
    },
  },
  'crewOut': {
    origen: 'src/core/mgmt/people/pit.ts:52', firma: 'Jefatura de boxes',
    vars: {
      quien: { hoy: 'who', trae: 'el puesto, con artículo, «el encargado del gato delantero»' },
    },
  },
};
