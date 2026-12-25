/** Campeonato, temporada, récords, circuitos y juveniles. */
import { N, type Banco } from './_kit';

export const CAMPEONATO: Banco = {
  'title.drivers': N(0.8, 'titulo', `
vespertino ~ {piloto}, campeón del mundo {anio} ~ La definición llegó en {lugar}. {equipo} festejó en la pista, en el box y en una fábrica donde esa noche nadie apagó las luces.
previa ~ {piloto} es campeón mundial de Fórmula 1 ~ El piloto de {equipo} aseguró el título de {anio} en {lugar}. La entrega oficial de la copa se hará en la gala de fin de año de la FIA.
horquilla ~ ¡{pilotoApellido} campeón! ¡Campeón del mundo! ~ Nos quedamos sin voz en {lugar}. Hizo trompos hasta que se terminaron las gomas y después siguió a pie.
tercera ~ Por qué {pilotoApellido} fue campeón ~ Los títulos se ganan los domingos buenos y se pierden los malos. En {anio}, los domingos malos de {pilotoApellido} dieron puntos.
corde ~ {pilotoApellido}, otra vez arriba de todos ~ En {lugar} terminó un año largo. La copa lleva su nombre y el de {equipo}, en ese orden y por una letra.
row ~ Confirmado: {pilotoApellido} era el mejor de {anio} ~ Lo sospechábamos desde el verano. En {lugar} lo hizo oficial, para tranquilidad de las matemáticas.`, true),
  'title.drivers.first': N(0.9, 'titulo', `
vespertino ~ {piloto} es campeón del mundo por primera vez ~ En {lugar} terminó de escribir la frase que todos los pilotos ensayan en el espejo, y {equipo} se quedó escuchándola.
horquilla ~ ¡Tenemos campeón nuevo! ~ {pilotoApellido}, amigos, {pilotoApellido}. En {lugar}, con {equipo}, y con un país entero despierto a cualquier hora.
previa ~ Primer título mundial de {piloto} ~ El piloto de {equipo} se consagró en {lugar} y es el campeón de {anio}. Se suma así a la lista de campeones de la categoría, que supera los treinta nombres.
escalon ~ De las categorías chicas a campeón del mundo ~ De cada camada llegan dos o tres, y campeón sale uno cada muchos años. El de {anio} es {pilotoApellido}.
cordolo ~ {pilotoApellido} lloró, y nosotros con él ~ El título de {anio} se decidió en {lugar}. Hay fotos que no necesitan texto, y esta noche hay varias.
corde ~ Un apellido más en la copa ~ Caben pocos por siglo. {pilotoApellido} se ganó el suyo en {lugar}.`, true),
  'title.constructors': N(0.8, 'titulo', `
vespertino ~ {equipo} es campeón de constructores {anio} ~ Es el título de los que no salen en la foto: los de compuestos, los del túnel, los que manejan el camión. Se definió en {lugar}.
previa ~ {equipo} ganó el campeonato de constructores ~ El equipo aseguró el título de {anio} en {lugar}. Ese campeonato define la mayor parte del reparto de premios entre los equipos.
balance ~ Lo que gana {equipo} con el título ~ El cheque más grande del reparto, menos horas de túnel el año que viene y todos sus ingenieros recibiendo llamados. En {lugar} brindaron igual.
tercera ~ La regularidad de {equipo} ~ Ganó el campeonato con los dos autos sumando casi siempre. El título de {anio} no salió de una carrera: salió de no regalar ninguna.
horquilla ~ ¡Campeones, muchachos! ~ En la fábrica de {equipo} pararon la producción para verlo. Después no la prendieron más hasta el martes.
row ~ {equipo} gana el título que los pilotos dicen que también les importa ~ En {lugar} hubo champán para los mecánicos, que por una vez no tuvieron que limpiarlo.`, true),
  'title.leadChange': N(0.3, 'pelea', `
previa ~ {piloto} es el nuevo líder del campeonato ~ El piloto de {equipo} aventaja a {rivalPiloto} por {puntos|punto|puntos}. El cambio en la punta se produjo con los puntos de la última fecha.
vespertino ~ Cambió la punta: ahora manda {pilotoApellido} ~ {rivalPiloto} perdió el primer lugar y quedó a {puntos|punto|puntos}. El campeonato se abrió.
tercera ~ {pilotoApellido} pasó al frente: la cuenta que viene ~ Son {puntos|punto|puntos} sobre {rivalPiloto}. Una victoria vale 25: esto se puede dar vuelta en una tarde.
horquilla ~ ¡Hay líder nuevo! ~ {pilotoApellido} miró la tabla en la pantalla grande dos veces, por las dudas. {rivalPiloto}, ni una.
row ~ {rivalPiloto} devuelve las llaves ~ {pilotoApellido} se muda al primer puesto con {puntos|punto|puntos} de margen. El contrato es de semana a semana.`),
  'title.fight': N(0.3, 'pelea', `
tercera ~ {puntos|punto|puntos} y {n|carrera|carreras}: la cuenta entre {pilotoApellido} y {rivalPiloto} ~ Si se reparten las victorias, define quien tenga un domingo malo menos. Un abandono, a esta altura, pesa más que una pole.
vespertino ~ {pilotoApellido} o {rivalPiloto} ~ Queda poco y los separan {puntos|punto|puntos}. Los dos dicen que no miran la tabla y los dos contestaron el número sin dudar.
corde ~ El duelo ~ {pilotoApellido} manda, {rivalPiloto} espera. Entre {equipo} y {rival} hay {puntos|punto|puntos} y {n|domingo|domingos}.
horquilla ~ No planeen casamientos: {n#queda|quedan} {n|fecha|fechas} ~ {pilotoApellido} contra {rivalPiloto}, {puntos|punto|puntos} en el medio. Si alguien se casa, que ponga una pantalla.
cordolo ~ {rivalPiloto} lo tiene ahí ~ {puntos|punto|puntos} son una largada, una parada, un error. {pilotoApellido} lo sabe y duerme con un ojo abierto.
previa ~ {pilotoApellido} aventaja a {rivalPiloto} por {puntos|punto|puntos} ~ Restan {n|carrera|carreras} para el final del campeonato. Una victoria en la carrera principal vale 25 puntos.`),
  'title.matchPoint': N(0.4, 'pelea', `
vespertino ~ {piloto} puede ser campeón en {lugar} ~ Con {puntos|punto|puntos} de ventaja, le alcanza con hacer mejor que {rivalPiloto} en la próxima carrera.
tercera ~ Todas las combinaciones que coronan a {pilotoApellido} en {lugar} ~ Las hicimos: son muchas. {rivalPiloto} necesita ganar y que además pase algo raro.
previa ~ {piloto}, ante su primera chance de título ~ El piloto de {equipo} podría asegurar el campeonato en {lugar}. La definición depende también del resultado de sus rivales directos.
horquilla ~ Pongan a enfriar algo ~ En {lugar} {pilotoApellido} puede cerrar el campeonato. En {equipo} no quieren hablar del tema, así que hablamos nosotros.
cordolo ~ {lugar} espera a un campeón ~ {pilotoApellido} llega con {puntos|punto|puntos} de ventaja y una noche muy larga por delante.`),
  'standings.climb': N(0.3, 'puntos', `
previa ~ {equipo} sube al puesto {pos} de constructores ~ El equipo estaba {antes}.º antes de la última carrera. Cada lugar en esa tabla modifica el premio económico de fin de año.
balance ~ Lo que gana {equipo} por subir al puesto {pos} ~ Cada escalón de la tabla son varios millones en premios. Hoy {equipo} estaría cobrando más que hace una semana.
vespertino ~ {equipo}, {pos}.º y en alza ~ Pasó del puesto {antes} al {pos}. Ahora le toca lo más difícil, que es quedarse.
tercera ~ {equipo} ganó un puesto que se venía viendo ~ Del {antes}.º al {pos}.º. Un puesto así no se gana en una sola carrera, aunque la tabla se entere en una.
row ~ {equipo} saluda desde el puesto {pos} ~ A los de abajo, con educación.`),
  'standings.fall': N(-0.3, 'mal', `
previa ~ {equipo} cae al puesto {pos} de constructores ~ Antes de la última carrera ocupaba el {antes}.º lugar. Todavía quedan puntos en juego para recuperar la posición.
vespertino ~ {equipo} perdió terreno ~ Del puesto {antes} al {pos}. No es un derrumbe, pero los que venían atrás ya están adelante.
balance ~ El puesto {pos} le cuesta plata a {equipo} ~ En el reparto de fin de año, la diferencia con el {antes}.º se cuenta en millones.
tercera ~ {equipo} baja al {pos}.º: dos maneras de leerlo ~ O empeoró, o mejoraron los demás. El puesto es el mismo, pero cada respuesta pide un trabajo distinto en la fábrica.
goma ~ {equipo} bajó del {antes} al {pos} ~ Por escalera, con la mudanza a cuestas.`),
  'standings.last': N(-0.6, 'mal', `
vespertino ~ {equipo}, último ~ La tabla no tiene adjetivos. {equipo} cierra la lista de constructores y necesita algo más que paciencia.
previa ~ {equipo} ocupa el último lugar del campeonato ~ El equipo quedó relegado al fondo de la tabla de constructores. El último de la tabla recibe la menor parte de los premios y el mayor cupo de túnel de viento.
tercera ~ Qué necesita {equipo} para salir del fondo ~ Un décimo puesto en una carrera rara. En esa parte de la tabla, un punto cambia todo.
goma ~ {equipo} sostiene la tabla ~ Alguien lo tiene que hacer. Desde abajo, además, se tiene más túnel.
balance ~ El último puesto tiene una ventaja, y {equipo} la va a necesitar ~ Más horas de túnel que nadie. Falta plata para aprovecharlas.`),
  'season.opener': N(0.3, 'neutro', `
vespertino ~ Vuelve la Fórmula 1 ~ El {gp} abre la temporada {anio}. Hay autos nuevos, promesas nuevas y los mismos nervios.
horquilla ~ ¡Se terminó la espera! ~ Preparen el mate, el café o lo que tomen a esa hora: en {lugar} arranca el campeonato {anio}.
previa ~ La temporada {anio} comienza en {lugar} ~ El {gp} es la primera fecha del calendario. Los equipos llegan con los autos nuevos y con los datos de los ensayos.
tercera ~ Cinco preguntas que {lugar} va a contestar ~ Quién escondió nafta, quién rompe, a quién le dura la goma, quién mintió y quién no sabía que estaba mintiendo.
row ~ Todos están contentos con su auto ~ Es la última semana en que eso es posible. El {gp} empieza el viernes.`),
  'season.summer': N(0.1, 'neutro', `
vespertino ~ El receso encuentra arriba a {pilotoApellido} ~ {puntos|punto|puntos} para el líder del campeonato, que corre para {equipo}. Las fábricas cierran y los teléfonos, no.
previa ~ Comienza el receso obligatorio de verano ~ {piloto} encabeza el campeonato con {puntos|punto|puntos}. Durante dos semanas las fábricas no pueden trabajar en el rendimiento de los autos.
tercera ~ Media temporada en limpio ~ {equipo} hizo el mejor auto de la primera parte y {pilotoApellido} el mejor uso. La segunda parte premia a los que sigan trayendo piezas.
chicana ~ Dos semanas sin autos, dos semanas de rumores ~ {pilotoApellido} se va de vacaciones primero en la tabla. Los representantes no se van.
goma ~ Las fábricas cierran por ley ~ Es el único momento del año en que un ingeniero de {equipo} ve el sol y pregunta qué es.`),
  'season.review': N(0.1, 'neutro', `
vespertino ~ El {anio} de {equipo}: {pos}.º ~ Terminó con {puntos|punto|puntos}. Hubo domingos para guardar y otros que en la fábrica prefieren no nombrar.
tercera ~ {equipo} en {anio}, con la calculadora ~ {pos}.º y {puntos|punto|puntos}. Repartido por carrera, el número dice más que la tabla.
previa ~ {equipo} cerró la temporada en el puesto {pos} ~ El equipo sumó {puntos|punto|puntos} en el campeonato {anio}. El puesto determina también cuántas horas de túnel tendrá el equipo.
balance ~ {pos}.º: el año de {equipo} visto desde la caja ~ Ese puesto define el cheque de premios del año que viene, y con el cheque, casi todo lo demás.
row ~ Boletín de {equipo}: {pos}.º ~ «Tiene condiciones», pondría un maestro. {puntos|punto|puntos} en {anio}.
corde ~ {equipo} baja el telón ~ {pos}.º en {anio}. Los autos van al depósito y las ideas, a la mesa de al lado.`),
  'season.awards': N(0.5, 'neutro', `
previa ~ {piloto} recibió el premio «{premio}» ~ El piloto de {equipo} fue distinguido por su temporada {anio}. La distinción se entregó en la ceremonia de cierre del campeonato.
vespertino ~ {pilotoApellido}, {premio} de {anio} ~ Subió a buscar el premio con el mismo gesto con el que se sube al auto: rápido y mirando al frente.
horquilla ~ Aplausos para {pilotoApellido} ~ Se llevó «{premio}» y agradeció a los mecánicos de {equipo} antes que a nadie.
goma ~ {pilotoApellido} ya tiene con qué trabar la puerta ~ El premio «{premio}» pesa lo suyo.
corde ~ La noche de {pilotoApellido} ~ «{premio}» de {anio}, aplausos de pie y una corbata que duró diez minutos.`),
  'season.regs': N(0.1, 'neutro', `
carga ~ Lo que cambia en el reglamento {anio} ~ Cada línea nueva es una semana de trabajo en alguna fábrica. Leímos las que importan y dos que nadie está mirando.
vespertino ~ Empieza el año {anio} ~ Con el calendario en cero, todos los equipos vuelven a estar empatados. Durará hasta el primer sábado.
previa ~ Entra en vigencia el reglamento {anio} ~ La FIA publicó las versiones definitivas de los textos deportivo, técnico y financiero. Los equipos deben presentar sus autos conforme a esos textos desde la primera fecha.
row ~ Cuatrocientas páginas para {anio} ~ Los ingenieros las leyeron buscando lo que no dicen. Los abogados, también.
kurven ~ {anio}: lo permitido, lo prohibido y lo que falta aclarar ~ El último grupo es siempre el más interesante, y suele terminar en una directiva antes de mayo.`),
  'season.newTeam': N(0.4, 'neutro', `
previa ~ {equipo} se incorpora a la Fórmula 1 en {anio} ~ La FIA y la categoría confirmaron el ingreso del nuevo equipo. El ingreso exige una cuota que se reparte entre los participantes actuales.
vespertino ~ Hay lugar para uno más: llega {equipo} ~ Desde {anio} habrá dos autos más en la grilla y veinte ingenieros menos en cada equipo rival.
balance ~ Lo que pagó {equipo} para entrar ~ Una cuota de ingreso que se reparten los demás. Con eso se compra un lugar en la fila, no en la pista.
horquilla ~ ¡Más autos! ~ {equipo} corre desde {anio}. Los que piden una calle de boxes más ancha ya están mandando mensajes.
row ~ {equipo} se suma a la fiesta ~ En {anio} descubrirá que el buffet empezó hace setenta años.`),
  'season.newTeamInterest': N(0.2, 'neutro', `
balance ~ Otro grupo golpea la puerta ~ El proyecto: {tema}. Los equipos actuales ya preguntaron cuánto pagaría de entrada.
previa ~ Un nuevo proyecto busca ingresar a la Fórmula 1 ~ Se trata de {tema}. No hay plazos confirmados.
chicana ~ Quieren entrar ~ {tema}. Tienen carpeta, inversores y un dibujo muy lindo del auto.
vespertino ~ ¿Un equipo más? ~ El tema es {tema}. La discusión de siempre: cuántos autos entran y en cuántas partes se divide el dinero.
corde ~ La puerta entreabierta ~ {tema}: el proyecto existe, falta que lo dejen existir en la pista.`),
  'season.calendar': N(0.2, 'neutro', `
previa ~ Se publicó el calendario de la próxima temporada ~ La principal novedad: {tema}. Las fechas quedan sujetas a la homologación de los circuitos.
vespertino ~ El calendario nuevo ya tiene quejas ~ {tema}. Los equipos miran las fechas seguidas y los hoteles.
horquilla ~ Saquen la lapicera, que hay calendario ~ {tema}. Avisen en el trabajo con tiempo.
balance ~ Quién gana con el calendario ~ {tema}. Detrás de cada fecha hay un contrato, y detrás de cada contrato, una ciudad que quiere salir en la foto.
row ~ El mundo, en orden de facturación ~ {tema}. La geografía vino a la reunión, pero no la dejaron hablar.`),
  'season.buenosAires': N(0.8, 'neutro', `
horquilla ~ ¡Vuelve! ¡La Fórmula 1 vuelve a Buenos Aires! ~ Hay gente que guardó una entrada en una caja de zapatos por si esto pasaba. En {anio} pasó.
vespertino ~ Buenos Aires vuelve al calendario ~ Generaciones enteras vieron la Fórmula 1 sólo por televisión. En {anio} va a haber que buscar estacionamiento.
previa ~ El Gran Premio de la Argentina regresa en {anio} ~ La carrera se correrá en el autódromo de Buenos Aires. El país no recibía a la categoría desde 1998.
corde ~ Buenos Aires, otra vez ~ Una pista con memoria propia. En {anio} volverá a escuchar motores de Fórmula 1.
goma ~ Precio estimado del choripán en Buenos Aires {anio}: consultar tope de gastos ~ Vuelve la Fórmula 1 y la reventa ya tiene nombre y apellido.`, true),
  // ───────────── Récords ─────────────
  'rec.wins': N(0.5, 'gana', `
previa ~ {piloto} llegó a {n|victoria|victorias} en la Fórmula 1 ~ El dato lo ubica entre los pilotos más ganadores en actividad. La estadística sólo cuenta grandes premios, sin las carreras sprint.
vespertino ~ {n} veces {pilotoApellido} ~ Cada una con su historia. Las primeras se cuentan solas; las últimas ya parecen costumbre.
tercera ~ {n|victoria|victorias}, desarmadas ~ Cuántas desde la pole, cuántas con lluvia, cuántas de atrás. A esta altura, {pilotoApellido} puede elegir cuál contar.
horquilla ~ {n}, amigos. {n} ~ {pilotoApellido} sigue sumando y nosotros seguimos buscando adjetivos.
corde ~ La cifra de {pilotoApellido} ~ {n} victorias. Los números redondos y los otros dicen lo mismo.`),
  'rec.poles': N(0.4, 'pole', `
previa ~ {piloto} alcanzó las {n} poles ~ Es una de las mejores marcas entre los pilotos en actividad. La cuenta incluye toda su trayectoria en la categoría.
tercera ~ Las {n} de {pilotoApellido} ~ Una pole se decide por centésimas, un día y a una hora. Acertar {n} veces ya no es puntería.
vespertino ~ {pilotoApellido}, especialista en sábados ~ Ya son {n|pole|poles}.
horquilla ~ Otra foto para el pasillo ~ {n|pole|poles} para {pilotoApellido}. A este ritmo hay que agrandar el pasillo.
row ~ {pilotoApellido} colecciona cubiertas en miniatura ~ Es lo que dan por cada pole. Tiene {n}. No entran en el auto.`),
  'rec.starts': N(0.3, 'neutro', `
previa ~ {piloto} largó {n} carreras en la Fórmula 1 ~ Pocos pilotos en la historia llegaron a esa cifra. La cifra contempla las carreras en las que tomó la largada.
vespertino ~ {n} grandes premios de {pilotoApellido} ~ Cambió de casco y de reglamento más veces de las que recuerda. Sigue llegando primero al desayuno.
corde ~ Durar ~ {pilotoApellido} largó {n} veces. Es otra forma de ganar.
goma ~ {n} carreras de {pilotoApellido} ~ Hay gente que no llega a {n} asados en toda la vida.
tercera ~ {n} largadas: qué se aprende y qué se pierde ~ Se pierde una décima, dicen. {pilotoApellido} la recupera leyendo la carrera.`),
  'rec.youngest': N(0.6, 'joven', `
previa ~ {piloto}, el más joven en {logro} ~ Lo consiguió con {n} años. La marca anterior quedó atrás en los registros oficiales.
escalon ~ {n} años ~ A esa edad, {pilotoApellido} acaba de {logro}. Hay récords que duran décadas y otros que duran hasta que aparece un pibe.
vespertino ~ {pilotoApellido} entra en los libros con {n} años ~ Nadie había logrado antes {logro} siendo tan joven.
horquilla ~ ¿Ustedes qué hacían a los {n}? ~ {pilotoApellido}, {logro}. Yo, a esa edad, perdía las llaves.
row ~ Tiene {n} años y ya nos hizo sentir viejos ~ {pilotoApellido} logró {logro}. Todavía le piden documento en algunos hoteles.`),
  'rec.oldest': N(0.5, 'gana', `
previa ~ {piloto}, el de mayor edad en {logro} en muchos años ~ Lo hizo con {n} años. El promedio de edad de la grilla actual es bastante menor.
vespertino ~ {n} años no son nada ~ {pilotoApellido} volvió a {logro}. En la conferencia le preguntaron por el retiro y se rio.
corde ~ La paciencia de {pilotoApellido} ~ {n} años, y todavía capaz de {logro}.
horquilla ~ ¡{n} años, señores! ~ {pilotoApellido} logró {logro}. A los que lo jubilaban les mandamos un abrazo.
tercera ~ {pilotoApellido}, a los {n} ~ Perdió algo en una vuelta y lo ganó en todo lo demás. Por eso pudo {logro}.`),
  'rec.pitstop': N(0.4, 'boxes', `
previa ~ {equipo} hizo una parada de {tiempo} en {lugar} ~ Es la más rápida de la temporada hasta el momento. El tiempo se mide desde que el auto se detiene hasta que vuelve a moverse.
tercera ~ {tiempo} ~ Eso tardó {equipo} en cambiar cuatro gomas en {lugar}. Son unas veinte personas, y para bajar de ahí ninguna tiene que apurarse: ninguna tiene que dudar.
horquilla ~ Pestañearon y se la perdieron ~ {tiempo} en el box de {equipo}. Vayan a buscar el video, vale la pena.
vespertino ~ La coreografía de {equipo} ~ Veinte personas, cuatro ruedas, {tiempo}. En {lugar} salió perfecto.
goma ~ {tiempo}: menos de lo que tardás en leer este título ~ Bien ahí, mecánicos de {equipo}.`),
  'rec.lap': N(0.4, 'pole', `
previa ~ {piloto} estableció un récord de vuelta en {lugar} ~ Marcó {tiempo}. Para el registro oficial valen únicamente las vueltas hechas en carrera.
tercera ~ {tiempo} en {lugar}: una vuelta para guardar ~ Para un récord en carrera hacen falta goma fresca, poca nafta y nadie adelante. {pilotoApellido} juntó las tres cosas.
vespertino ~ Nadie había ido tan rápido en {lugar} ~ {pilotoApellido} bajó la marca con {tiempo}.
corde ~ {tiempo}, y silencio ~ {pilotoApellido} y {lugar} se entendieron por una vuelta.
horquilla ~ Récord y a la ducha ~ {pilotoApellido} dejó {tiempo} en {lugar}. Que lo saque el que pueda.`),
  'rec.teamWins': N(0.5, 'gana', `
previa ~ {equipo} alcanzó las {n} victorias en su historia ~ La marca lo ubica entre los equipos más ganadores de la categoría. La cuenta sólo considera carreras del campeonato mundial.
vespertino ~ {n} ~ Es el número que {equipo} va a pintar en la pared de la fábrica. Falta decidir en qué pared.
balance ~ {equipo} y el valor de {n} victorias ~ La historia también cotiza: se nota en el reparto de premios y en las reuniones con patrocinadores.
corde ~ {equipo}, número {n} ~ Cambiaron los autos, los dueños y los colores. La cuenta siguió.
row ~ {n} victorias y un depósito lleno de trofeos ~ {equipo} pide disculpas a la persona que los lustra.`),
  'rec.stat': N(0.1, 'neutro', `
tercera ~ El dato de la semana: {pilotoApellido} ~ {tema}. Puesto en contexto, es mejor de lo que parece y nadie lo está mirando.
previa ~ {piloto}, en números ~ El piloto de {equipo} acumula {tema}. Los números corresponden a la temporada en curso.
vespertino ~ {pilotoApellido} no hace ruido ~ {tema}. Conviene leer la tabla de vez en cuando.
goma ~ Dato para ganar una discusión en un asado ~ {pilotoApellido}: {tema}. Después no digan que no servimos para nada.
kurven ~ {tema}: el año de {pilotoApellido} en una línea ~ Lo otro son opiniones.
horquilla ~ A ver quién lo sabía ~ {pilotoApellido}, {tema}. Lo preguntamos al aire y llamaron tres.`),
  // ───────────── Circuitos ─────────────
  'circ.preview': N(0.1, 'neutro', `
tercera ~ Lo que se juega en {lugar} ~ Goma, posición en pista y una ventana de paradas que se abre antes de lo que parece. El {gp} suele castigar al apurado.
vespertino ~ {lugar} espera ~ El {gp} llega con el campeonato en movimiento. Desde el jueves hay autos en los camiones y curiosos en los alambrados.
previa ~ Todo listo para el {gp} ~ La actividad en {lugar} comienza el viernes. Los equipos tienen hasta entonces para completar el armado de los autos.
carga ~ La puesta a punto de {lugar}, en cuatro decisiones ~ Alerón, altura, refrigeración y cuánto frenar con el motor eléctrico. Los que acierten tres ya están peleando.
horquilla ~ Semana de carrera, que no decaiga ~ Vamos a {lugar}. Traigan ropa para tres climas distintos y poca fe en los pronósticos.
corde ~ {lugar}, la cita ~ Cada circuito hace una pregunta. La del {gp} es siempre la misma y casi nadie la contesta a la primera.`),
  'circ.sprint': N(0.1, 'neutro', `
previa ~ Fin de semana con sprint en {lugar} ~ Habrá una sola práctica antes de la primera clasificación. Los equipos deberán definir la puesta a punto con una hora de pista.
tercera ~ {lugar} con sprint: una hora para no equivocarse ~ El que llegue con la puesta a punto cerrada desde la fábrica tiene medio fin de semana ganado.
vespertino ~ Doble función en {lugar} ~ Dos largadas, dos clasificaciones y el doble de posibilidades de romper algo.
horquilla ~ Hay sprint, así que el viernes no se falta ~ En {lugar} se ponen los puntos en juego desde el sábado temprano.
row ~ {lugar} ofrece una carrera y un aperitivo ~ El aperitivo también da puntos. Los mecánicos preferirían un aperitivo de verdad.`),
  'circ.rain': N(0, 'neutro', `
horquilla ~ Lleven piloto (el de lluvia) ~ En {lugar} dan agua para todo el fin de semana. Se va a poner lindo.
tercera ~ {lugar} con lluvia: lo que se aprende el viernes no sirve el domingo ~ Los equipos con mejor muro sacan ventaja. Los demás rezan.
previa ~ Pronóstico de lluvia para el {gp} ~ Se esperan precipitaciones durante las sesiones de {lugar}. Los equipos disponen de gomas intermedias y de lluvia extrema para todo el fin de semana.
vespertino ~ Nubes sobre {lugar} ~ El pronóstico para el {gp} obliga a preparar dos carreras distintas.
goma ~ Alerta naranja en {lugar} ~ De nubes y también de estrategas mirando el celular con cara de saber.`),
  'circ.heat': N(0, 'neutro', `
carga ~ {lugar} y el problema de respirar ~ Con el asfalto a cincuenta grados, los autos van a abrir tapas y perder velocidad en la recta.
previa ~ Altas temperaturas para el {gp} ~ Los equipos preparan medidas de refrigeración para autos y pilotos en {lugar}. La FIA puede declarar riesgo por calor y habilitar el uso de chalecos refrigerantes.
vespertino ~ Calor en {lugar} ~ Los pilotos pueden perder más de dos kilos durante la carrera. Los del box, también, pero nadie los pesa.
tercera ~ Quién sufre el calor de {lugar} ~ Los que siguen de cerca. Dos segundos de aire limpio valen más que un alerón nuevo.
horquilla ~ Hidrátense ustedes también ~ Se viene un {gp} de esos en que hasta las banderas transpiran.`),
  'circ.street': N(0.1, 'neutro', `
vespertino ~ {lugar}: el muro no perdona ~ En una pista entre paredes, el margen de error mide lo que mide un espejo.
tercera ~ Cómo se gana en {lugar} ~ Clasificando bien y sin tocar nada. El resto lo hace el auto de seguridad, que acá trabaja más que nadie.
horquilla ~ Se corre entre paredes ~ {lugar}, donde los ingenieros escuchan la radio con los dedos cruzados.
previa ~ El {gp} se disputa en un trazado urbano ~ La pista de {lugar} se va ensuciando y limpiando a lo largo del fin de semana. Los muros cercanos aumentan la probabilidad de que salga el auto de seguridad.
corde ~ {lugar}, a un centímetro ~ La belleza de la carrera está en la distancia que los pilotos deciden no dejar.`),
  'circ.power': N(0.1, 'neutro', `
kurven ~ {lugar} se corre con el motor ~ Rectas largas y poco alerón. La batería tiene que alcanzar hasta el final de cada una, y no siempre alcanza.
carga ~ Alerones finitos para {lugar} ~ Los equipos sacan carga hasta que los pilotos se quejan. Ahí agregan un poquito.
previa ~ {lugar}, un circuito para los motores ~ El {gp} exige máxima velocidad en recta. La recuperación de energía en las frenadas también tendrá un peso importante.
tercera ~ A quién le conviene {lugar} ~ A los que frenan tarde y gastan poca batería. Son dos virtudes que casi nunca vienen juntas.
vespertino ~ A fondo en {lugar} ~ Es una de las pistas más rápidas del calendario. Acá los segundos se pagan con caballos.`),
  'circ.downforce': N(0.1, 'neutro', `
carga ~ Todo el alerón que haya: {lugar} ~ Curvas lentas y casi ninguna recta. Las piezas más grandes del camión viajaron a esta carrera.
tercera ~ En {lugar} no se pasa, se espera ~ Ritmo de clasificación, paciencia el domingo y una parada en el momento justo.
previa ~ {lugar} exige máxima carga aerodinámica ~ Los equipos preparan configuraciones específicas para el {gp}. La posición de largada suele ser determinante en ese tipo de pistas.
vespertino ~ {lugar}, territorio de los autos que doblan ~ Los que sufren en las rectas esperan esta fecha desde marzo.
row ~ {lugar}: una procesión muy rápida ~ Traiga un libro o apueste por la primera fila.`),
  'circ.tyres': N(0.1, 'neutro', `
tercera ~ {lugar} se define en las gomas de atrás ~ El asfalto lima. El que empiece despacio puede terminar pasando gente.
carga ~ Lo que {lugar} le hace a una goma ~ Curvas largas, mucha carga y ningún descanso. Se calienta la superficie y después el interior, y ahí ya no hay vuelta.
previa ~ El desgaste, clave en el {gp} ~ Se esperan dos paradas para la mayoría de los autos en {lugar}. La degradación decidirá en qué momento conviene parar.
kurven ~ Dos paradas en {lugar}, salvo para los valientes ~ Los números dicen dos. Siempre hay uno que prueba con una, y a veces hasta funciona.
goma ~ {lugar} nos representa ~ Por fin una pista donde la que manda es la goma.`),
  'circ.new': N(0.4, 'neutro', `
vespertino ~ {lugar} se presenta en sociedad ~ La Fórmula 1 prepara el {gp} en un escenario que casi ningún piloto conoce fuera del simulador.
previa ~ Expectativa por el {gp} ~ Los equipos llegan a {lugar} con poca información sobre el asfalto. El trabajo de simulador reemplaza a los datos de años anteriores.
tercera ~ {lugar}: nadie sabe nada, y es buenísimo ~ Sin datos de años anteriores, el viernes vale el doble.
horquilla ~ Caminamos {lugar} y tenemos ampollas ~ Hay una bajada que va a dar que hablar y una salida de boxes que asusta.
corde ~ Una página en blanco: {lugar} ~ Alguien va a ser la primera persona en equivocarse en la curva uno.`),
  'circ.final': N(0.4, 'neutro', `
vespertino ~ {lugar} baja el telón ~ El {gp} cierra una temporada larga. Algunos se despiden de su equipo y todavía no lo dijeron.
previa ~ El {gp} cierra la temporada ~ {lugar} recibe la última fecha del campeonato. Con la bandera a cuadros quedarán definidos todos los puestos del reparto de premios.
horquilla ~ La última y nos vamos ~ {lugar}, último domingo del año. Después hay que hablar con la familia.
row ~ Todos dicen que extrañarán las carreras ~ Los mecánicos lo dicen con el pasaje de vuelta en la mano. Se corre en {lugar}.
corde ~ El último domingo ~ En {lugar} se corre por los puntos que faltan y por la manera de irse.`),
  'circ.home': N(0.4, 'neutro', `
vespertino ~ {piloto} corre en casa ~ El {gp} tiene dueño en las tribunas. {equipo} pidió más entradas de las que había.
horquilla ~ En {lugar} hay un solo apellido en las banderas ~ Es el de {pilotoApellido}. Anoche había gente cantándolo en la puerta del hotel.
previa ~ {piloto}, ante su público ~ El piloto de {equipo} disputará en {lugar} la carrera de su país. Los organizadores esperan una concurrencia alta durante los tres días.
tercera ~ ¿Correr en casa ayuda? ~ Los números dicen que no. {pilotoApellido}, que los conoce, espera arruinarlos en {lugar}.
cordolo ~ {lugar} se viste de {pilotoApellido} ~ Desde el jueves no se puede caminar por el paddock sin que alguien pregunte si va a ganar.`),
  // ───────────── Juveniles ─────────────
  'f2.win': N(0.3, 'joven', `
escalon ~ {pilotoApellido} ganó en la F2 ~ Fue en {lugar}, con {escuderia}, y cuidando las gomas como si le pagaran por cada vuelta que duraban.
previa ~ {piloto} se impuso en la Fórmula 2 en {lugar} ~ El piloto de {escuderia} sumó puntos importantes para el campeonato. La Fórmula 2 es la última categoría antes de la Fórmula 1.
horquilla ~ Los que madrugaron vieron a {pilotoApellido} ~ Ganó la carrera de F2 en {lugar}. Hay al menos tres jefes de la F1 que también madrugaron.
tercera ~ {pilotoApellido} y una victoria de grande ~ Con autos iguales para todos, la explicación de una victoria en {lugar} está en el volante. {escuderia} puso el resto.
vespertino ~ {lugar} tuvo un ganador antes del ganador ~ {piloto} se quedó con la F2.`),
  'f3.win': N(0.3, 'joven', `
escalon ~ {pilotoApellido}, a puro rebufo ~ Ganó en la F3 después de cambiar la punta varias veces. {lugar} lo despidió con aplausos.
previa ~ {piloto} ganó en la Fórmula 3 en {lugar} ~ Es un triunfo importante para el piloto de {escuderia}. La categoría comparte varios fines de semana con la Fórmula 1.
horquilla ~ Treinta autos y ganó {pilotoApellido} ~ Miren la largada de la F3 en {lugar}. Tres veces, porque la primera no se entiende nada.
vespertino ~ {piloto} asoma en la F3 ~ Victoria con {escuderia} en {lugar}, en un pelotón donde nadie regala un metro.
goma ~ {pilotoApellido} ganó antes de que yo encontrara las pantuflas ~ Fue en {lugar}, en la F3, a una hora en la que sólo están despiertos los pilotos y los panaderos.`),
  'f2.title': N(0.6, 'joven', `
escalon ~ {piloto}, campeón de la F2 ~ El título de {anio} es suyo y de {escuderia}. Ahora viene lo difícil: que haya una butaca.
previa ~ {piloto} se consagró en la Fórmula 2 ~ El piloto de {escuderia} es el campeón de {anio}. El campeonato otorga los cuarenta puntos necesarios para la superlicencia.
vespertino ~ Un campeón que mira hacia arriba ~ {pilotoApellido} ganó la F2 {anio}. En la F1 hay pocas puertas y casi todas tienen alguien adentro.
chicana ~ {pilotoApellido} ganó y ya hay tres equipos «casualmente» en la foto ~ Campeón de F2 en {anio}. Los abrazos de compromiso empiezan temprano.
horquilla ~ ¡Campeón, pibe! ~ {pilotoApellido} se quedó con la F2. Que alguien le consiga un auto, por favor.`),
  'f3.title': N(0.5, 'joven', `
escalon ~ {piloto} ganó la F3 ~ Campeón {anio} con {escuderia}. Se va de la categoría más despareja del mundo con la copa abajo del brazo.
previa ~ {piloto}, campeón de la Fórmula 3 ~ Lo consiguió con {escuderia} en la temporada {anio}. El paso habitual para el campeón es la Fórmula 2.
vespertino ~ La F3 ya tiene campeón ~ Es {piloto}. El próximo paso debería ser la F2.
tercera ~ Por qué {pilotoApellido} ganó la F3 ~ Con autos iguales, un campeonato se gana sumando los días en que no se puede ganar. {escuderia} puso el auto y {pilotoApellido}, la paciencia.
goma ~ {pilotoApellido}, campeón de la categoría en la que nadie frena ~ Felicitaciones a {escuderia} y a los que arreglaron alerones todos los sábados a la noche.`),
  'junior.star': N(0.5, 'joven', `
escalon ~ Miren a {pilotoApellido} ~ {n|victoria|victorias} en la {serie} y una calma que no se corresponde con la edad.
tercera ~ {pilotoApellido}, {n|victoria|victorias} y un patrón ~ Ganar una vez puede ser una buena largada. Con {n} en la {serie}, los ojeadores ya no preguntan por la largada.
chicana ~ Hay fila para saludar a {pilotoApellido} ~ {n|victoria|victorias} en la {serie}. El que ayer no le contestaba el teléfono hoy le lleva el casco.
vespertino ~ {piloto} pide pista ~ Ya ganó {n|carrera|carreras} en la {serie} este año.
previa ~ {piloto} suma {n|victoria|victorias} en la {serie} ~ Es una de las figuras de la temporada de las categorías formativas. Varios equipos de Fórmula 1 siguen de cerca su desempeño.`),
  'junior.signing': N(0.4, 'joven', `
escalon ~ {equipo} suma a {piloto} a su academia ~ Viene de la {serie}. Entrar a una academia es la parte linda; lo que sigue son madrugones, simulador y resultados que tienen que llegar.
previa ~ {piloto} se incorporó al programa de jóvenes de {equipo} ~ El piloto compite actualmente en la {serie}. El acuerdo incluye trabajo en el simulador y seguimiento de su temporada.
vespertino ~ {equipo} apuesta al futuro ~ {pilotoApellido} entra en la academia. La mitad de los que empiezan no llegan; por eso se firma temprano.
tercera ~ Qué vio {equipo} en {pilotoApellido} ~ Los ojeadores miran lo que no está en la tabla de la {serie}: cómo corre cuando larga atrás, qué pregunta, cuánto tarda en corregir.
horquilla ~ Anoten el apellido: {pilotoApellido} ~ {equipo} le dio un lugar en la academia. Si dentro de unos años lo ven en la grilla, acuérdense de quién les avisó.`),
  'junior.drop': N(-0.4, 'joven', `
escalon ~ {equipo} y {pilotoApellido} separan caminos ~ Es la parte del oficio que no sale en los folletos. {pilotoApellido} busca quien lo acompañe.
previa ~ {piloto} dejó la academia de {equipo} ~ El equipo confirmó el final del vínculo. El piloto queda libre para negociar con otros programas.
vespertino ~ {piloto} se queda sin respaldo ~ {equipo} no renovó su lugar en el programa. No es el final de una carrera, aunque lo parezca.
chicana ~ {equipo} hizo lugar en la academia ~ El lugar era el de {pilotoApellido}. Ya hay otro nombre en la planilla, escrito en lápiz.
tercera ~ ¿Se apuró {equipo} con {pilotoApellido}? ~ En las categorías chicas, un año malo puede ser un auto malo. Algún otro equipo va a hacer esa cuenta.`),
  'junior.promotion': N(0.4, 'joven', `
escalon ~ {pilotoApellido} da el salto a la F2 ~ Correrá con {escuderia} en {anio}. Cambia todo: el auto, las paradas y la cantidad de cosas que hay que pensar por curva.
previa ~ {piloto} correrá en la Fórmula 2 en {anio} ~ Lo hará con {escuderia}, tras su paso por la F3. Es el escalón previo a la máxima categoría.
vespertino ~ {piloto} sube un escalón ~ La F2 lo espera en {anio} con {escuderia}.
tercera ~ Lo que {pilotoApellido} va a tener que aprender en la F2 ~ A cuidar gomas. {escuderia} es buena escuela para eso.
horquilla ~ Suerte, {pilotoApellido} ~ En {anio}, a la F2 con {escuderia}. Ahí se choca igual, pero más caro.`),
  'junior.superlicence': N(0.4, 'joven', `
previa ~ {piloto} alcanzó los puntos para la superlicencia ~ Con {n} puntos cumple el requisito para competir en la Fórmula 1. El mínimo exigido es de cuarenta en las últimas tres temporadas.
escalon ~ {pilotoApellido} ya tiene el carnet ~ {n} puntos. Ahora puede manejar un Fórmula 1; falta quien se lo preste.
vespertino ~ {piloto}, habilitado para la F1 ~ Sumó los {n} puntos que exige el reglamento.
chicana ~ Con {n} puntos, el teléfono de {pilotoApellido} suena distinto ~ La superlicencia estaba y ahora hay varios que «siempre creyeron».
goma ~ {pilotoApellido} puede manejar un F1 pero en algunos países no puede alquilar un auto ~ {n} puntos de superlicencia. La vida es así.`),
};
