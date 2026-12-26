/** Carreras, choques, clasificación, sprint, prácticas y ensayos. */
import { N, type Banco } from './_kit';

export const CARRERA: Banco = {
  'race.win': N(0.5, 'gana', `
previa ~ {piloto} ganó el {gp} ~ {piloto} ({equipo}) ganó el {gp} con {margen} sobre {segundo}. {^tercero} completó el podio.
horquilla ~ {pilotoApellido} se quedó con {lugar} ~ Si se durmieron la siesta, se lo contamos rápido: ganó {pilotoApellido}, segundo {segundo}, tercero {tercero}. Largó {parrilla}.º y no regaló nada en la última tanda.
vespertino ~ Victoria de {piloto} en {lugar} ~ {equipo} volvió a festejar en {lugar} gracias a una carrera ordenada de {piloto}. {^segundo} lo tuvo a la vista hasta el final, pero la diferencia en la meta fue de {margen}.
tercera ~ {lugar}, explicada en una tanda ~ {margen} en la meta. En {lugar} no alcanza con una vuelta buena: {pilotoApellido} tuvo que repetirla hasta la bandera.
corde ~ {pilotoApellido} firma la victoria en {lugar} ~ Sin gestos de más y sin errores a la vista. {piloto} llevó el auto de {equipo} hasta el escalón más alto y dejó a {segundo} y {tercero} repartiéndose el resto.
row ~ Otro domingo para {equipo} ~ {pilotoApellido} ganó el {gp} y en el box festejaron con la discreción de quien tiene un avión que tomar. {^segundo} terminó a {margen}.
cordolo ~ {pilotoApellido}, el más fuerte en {lugar} ~ La tribuna lo vio pasar primero cuando importaba. {equipo} suma una victoria y {segundo}, segundo, se llevó la parte más larga del silencio.`, true),
  'race.win.dominant': N(0.5, 'gana', `
tercera ~ {pilotoApellido} corrió otra carrera ~ {margen} sobre {segundo} en la bandera. Con una diferencia así lo difícil es no distraerse, y {equipo} no se distrajo.
vespertino ~ {piloto} no dejó dudas en {lugar} ~ Mandó de punta a punta. {^segundo} y {tercero} pelearon por un podio que, desde temprano, tenía el lugar principal ocupado.
row ~ {lugar} fue un trámite para {equipo} ~ La transmisión mostró a los que peleaban por el sexto puesto porque adelante no pasaba nada. {pilotoApellido} ganó por {margen} y saludó como quien vuelve del almacén.
previa ~ Amplia victoria de {piloto} en el {gp} ~ {piloto} se impuso con {equipo} por {margen}. {^segundo} fue segundo y {tercero}, tercero.
kurven ~ Una hora y media sin rival ~ El auto de {equipo} fue más rápido en cada tramo de la carrera de {lugar}. {pilotoApellido} administró gomas, motor y batería, y le sobraron las tres cosas.
goma ~ Nos avisan que {pilotoApellido} ya se bañó ~ Mientras {segundo} cruzaba la meta en {lugar}, el ganador estaba buscando dónde dejó el teléfono. Diferencia oficial: {margen}.`, true),
  'race.win.close': N(0.6, 'gana', `
horquilla ~ ¡Por {margen}! {pilotoApellido} ganó de milagro ~ Yo estaba parado arriba de la silla, no les voy a mentir. {^segundo} lo intentó en las últimas tres vueltas y {pilotoApellido} le cerró todas las puertas que había.
previa ~ {piloto} se impuso por {margen} en {lugar} ~ {piloto} ({equipo}) resistió el ataque final de {segundo} y ganó el {gp}. {^tercero} terminó tercero.
cordolo ~ Final con el corazón en la mano ~ {segundo} lo vio, lo tuvo y no pudo. {pilotoApellido} ganó en {lugar} con el auto cruzado en la última curva y {margen} de aire.
tercera ~ {margen} después de toda una carrera ~ A esa distancia, {segundo} tuvo a {pilotoApellido} al alcance de la mano y no de la nariz. Una parada una décima más lenta y en {lugar} estaríamos hablando de otro ganador.
vespertino ~ {pilotoApellido} aguantó hasta la bandera ~ Hacía tiempo que una carrera no se definía así. {equipo} festejó recién cuando el cronómetro mostró los {margen}, y todavía hubo quien pidió verlo otra vez.
corde ~ Una victoria del ancho de una mano ~ {^segundo} estuvo al lado, atrás y otra vez al lado. {piloto} ganó el {gp} sin perder nunca la trazada, que era lo que le quedaba.`, true),
  'race.win.fromBack': N(0.7, 'gana', `
horquilla ~ Largó {parrilla}.º y ganó. Repito: {parrilla}.º ~ {pilotoApellido} pasó autos por adentro, por afuera y en los boxes. A mitad de carrera en el estudio ya nadie hablaba de otra cosa.
vespertino ~ Remontada de {piloto} para ganar en {lugar} ~ Desde el puesto {parrilla} de la grilla hasta el primero. {equipo} apostó por una estrategia distinta y el piloto hizo la parte que no se puede planificar.
tercera ~ Cómo se gana desde el puesto {parrilla} ~ Pasar gente no alcanza: hay que salir de boxes con la pista libre y no devolver lo ganado. {pilotoApellido} necesitaba que saliera todo y en {lugar} salió todo.
previa ~ {piloto} ganó el {gp} tras largar {parrilla}.º ~ {piloto} ({equipo}) superó a {segundo} por {margen}. El podio lo completó {tercero}.
row ~ Clasificar está sobrevalorado, dice {equipo} ~ No lo dice, pero lo demostró. {pilotoApellido} largó {parrilla}.º en {lugar}, pidió permiso a casi todos y terminó delante de {segundo}.
goma ~ Le mandan saludos los {parrilla} puestos ~ {pilotoApellido} los fue conociendo de a uno durante el {gp}. Al último lo saludó a {margen} de distancia.`, true),
  'race.win.first': N(0.8, 'gana', `
vespertino ~ La primera de {piloto} ~ Hay victorias que se recuerdan por la carrera y otras por la cara del que gana. La de {lugar} fue de las segundas: {pilotoApellido} se quedó un minuto largo sentado en el auto antes de bajar.
horquilla ~ ¡{pilotoApellido} ya sabe lo que se siente! ~ Primera victoria en la Fórmula 1 y qué manera de conseguirla. Lloraba el ingeniero, lloraba el que lleva las gomas y acá, bueno, alguno también.
previa ~ Primera victoria de {piloto} en la Fórmula 1 ~ {piloto} ({equipo}) ganó por primera vez, en el {gp}. {^segundo} terminó a {margen}.
escalon ~ Los que lo vimos en las categorías chicas nos estamos abrazando ~ {pilotoApellido} ganó en {lugar}. El camino hasta acá tiene muchas más carreras perdidas que ganadas, y por eso esta vale lo que vale.
corde ~ {pilotoApellido} entra en la lista ~ La lista de ganadores es corta y no admite recomendados. En {lugar} se agregó un nombre, con {segundo} y {tercero} de testigos.
cordolo ~ El bautismo de {pilotoApellido} ~ Champán, trofeo y una vuelta de honor que duró el doble de lo reglamentario. {equipo} ya no tiene un piloto que promete: tiene uno que ganó.`, true),
  'race.win.teamFirst': N(0.9, 'gana', `
vespertino ~ {equipo} ganó por primera vez ~ Años de presupuestos, promesas y domingos grises terminaron en {lugar}. {piloto} llevó el auto a la victoria y en el muro hubo gente que no supo qué hacer con las manos.
previa ~ Primera victoria de {equipo} en la Fórmula 1 ~ {piloto} ganó el {gp} con {margen} sobre {segundo}. Es el primer triunfo en la historia del equipo.
horquilla ~ ¡Ganó {equipo}! ¡Ganó {equipo}! ~ Perdonen los gritos. Estuvimos años diciendo «algún día» al aire y resultó que el día era hoy, en {lugar}, con {pilotoApellido}.
balance ~ Lo que vale la primera victoria de {equipo} ~ Más premios, más patrocinadores al teléfono y un argumento nuevo para retener ingenieros. Lo de {lugar} se festeja el domingo y se cobra durante años.
row ~ Alguien va a tener que hacer una vitrina ~ {equipo} ganó en {lugar} y descubrió que no tenía dónde poner el trofeo. Es la clase de problema que llevan años esperando.`, true),
  'race.win.drought': N(0.7, 'gana', `
vespertino ~ {equipo} volvió a ganar después de {n} carreras ~ La espera terminó en {lugar}. {piloto} cruzó primero la meta y en la fábrica, cuentan, alguien por fin descolgó el almanaque viejo.
previa ~ {equipo} corta una racha de {n} carreras sin ganar ~ {piloto} se impuso en el {gp}. {^segundo} fue segundo, a {margen}.
tercera ~ {n} carreras y una tarde de {lugar} ~ {n} carreras es mucho tiempo para no saber si el problema era el auto o la racha. En {lugar}, {pilotoApellido} contestó la mitad de la pregunta.
horquilla ~ ¡Se terminó la sequía! ~ {n} carreras, amigos. Hay chicos que aprendieron a leer en ese tiempo. {pilotoApellido} ganó en {lugar} y en {equipo} se sacaron una mochila enorme.
cordolo ~ {equipo} se acuerda de cómo se festeja ~ Abrazos torpes, botellas que nadie sabía abrir. Después de {n} carreras, {pilotoApellido} devolvió a {equipo} al lugar que extrañaba.`, true),
  'race.win.streak': N(0.5, 'gana', `
tercera ~ {pilotoApellido} y las {n} seguidas ~ Una victoria puede ser un buen día. {n} en fila, en pistas distintas, son un auto y un piloto de {equipo} que no dejan huecos.
vespertino ~ {piloto} encadena {n} victorias ~ También ganó en {lugar}. Los rivales empiezan a responder con las mismas palabras, señal de que se les terminaron las otras.
previa ~ {n}.ª victoria consecutiva de {piloto} ~ {piloto} ({equipo}) ganó el {gp} por {margen} ante {segundo}. La racha es la más larga que tiene abierta un piloto en la categoría.
row ~ ¿Alguien más quiere ganar? Último aviso ~ {pilotoApellido} lleva {n} seguidas y en {lugar} ni siquiera se despeinó. Las casas de apuestas ofrecen mejores premios por acertar quién sale segundo.
goma ~ Reportan que el podio ya lo saluda por el nombre ~ {n} al hilo para {pilotoApellido}. En {lugar} le guardaron el escalón con una servilleta.`, true),
  'race.win.wet': N(0.6, 'gana', `
horquilla ~ Con agua y todo: ganó {pilotoApellido} ~ Con el piso así, manejar es adivinar. {pilotoApellido} fue el que menos veces se fue afuera, y en una carrera así con eso casi alcanza.
vespertino ~ {piloto} se impuso bajo la lluvia de {lugar} ~ El asfalto cambió varias veces y {equipo} acertó en las que contaban. {^segundo} y {tercero} completaron un podio empapado.
tercera ~ Cómo se gana en {lugar} cuando llueve ~ Con la pista cambiando, cada vuelta con la goma equivocada cuesta varios segundos. El que acierta el momento del cambio gana la carrera en boxes, y {pilotoApellido} la ganó.
corde ~ Bajo el agua, {pilotoApellido} ~ La lluvia ordena de otra manera. En {lugar} puso primero a quien tuvo más paciencia con el acelerador.
previa ~ {piloto} ganó un {gp} con lluvia ~ {piloto} ({equipo}) terminó {margen} por delante de {segundo}. Hubo varios despistes a lo largo de la carrera.`, true),
  'race.win.strategy': N(0.6, 'gana', `
tercera ~ {equipo} ganó en {lugar} sin ser el más rápido ~ El muro leyó la carrera antes que los demás. {pilotoApellido} encontró en boxes lo que en la pista no aparecía, y {segundo} terminó {margen} atrás.
vespertino ~ Una victoria pensada ~ {piloto} se quedó con el {gp} gracias a una parada en el momento justo. En {equipo} repartieron el mérito, que esta vez alcanzaba para muchos.
previa ~ {piloto} ganó en {lugar} con una estrategia distinta ~ {piloto} ({equipo}) superó a {segundo} en la ronda de paradas y terminó {margen} adelante. La diferencia se construyó con las paradas y no con un pase en pista.
row ~ El trofeo debería llevar una planilla de cálculo ~ {pilotoApellido} condujo muy bien y lo sabe. También sabe que alguien en el muro de {equipo} merecía subir con él.
kurven ~ Dos vueltas de diferencia ~ {equipo} paró cuando la cuenta lo pedía y no cuando lo pedía el rival. En {lugar} esa disciplina valió una carrera.`, true),
  'race.win.home': N(0.7, 'gana', `
horquilla ~ ¡Ganó en su casa! ~ {pilotoApellido}, en {lugar}, delante de los suyos. La vuelta de honor duró tanto que hubo que pedirle por radio que volviera.
vespertino ~ {piloto} ganó ante su gente ~ No todos los campeones lo lograron. {pilotoApellido} se dio el gusto en {lugar} y la tribuna no se fue hasta que apagaron las luces.
cordolo ~ {lugar} fue una fiesta con dueño ~ Banderas, bocinas y una multitud adentro de la pista. {pilotoApellido} ganó el {gp} y durante una hora no hubo manera de llegar al box de {equipo}.
previa ~ {piloto} ganó el gran premio de su país ~ {piloto} ({equipo}) se impuso en {lugar} por {margen} sobre {segundo}. El público local acompañó la ceremonia del podio con el himno.
corde ~ El profeta de {lugar} ~ Dicen que nadie lo es en su tierra. {pilotoApellido} ganó por {margen} y el refrán quedó para otro día.`, true),
  'race.oneTwo': N(0.7, 'gana', `
previa ~ Uno y dos de {equipo} en {lugar} ~ {piloto} ganó el {gp} y {companero} terminó segundo. Es el máximo de puntos posible para el equipo.
balance ~ La tarde en que {equipo} cobró doble ~ {pilotoApellido} y {companero} terminaron primero y segundo en {lugar}. En la tabla de constructores, una carrera así vale por dos.
vespertino ~ {equipo} copó el podio de {lugar} ~ Los dos autos adelante, sin sobresaltos y sin roces entre ellos, que era la duda de todos.
tercera ~ El doblete no fue casualidad ~ Un auto adelante puede ser un piloto con el día inspirado. Dos, en {lugar}, son la fábrica entera de {equipo}.
row ~ {equipo} se pelea con {equipo} por la victoria ~ {pilotoApellido} le ganó a {companero} y el resto miró desde lejos, como en una boda en la que no conocen a nadie.`),
  'race.podium.surprise': N(0.6, 'podio', `
horquilla ~ ¿Quién tenía a {pilotoApellido} en el podio? ¡Mentira! ~ {pos}.º en {lugar} con el auto de {equipo}. Hoy cobra el que lo apostó y no lo conocemos.
vespertino ~ {equipo} se metió en el podio de {lugar} ~ {piloto} terminó {pos}.º en una carrera en la que no se equivocó nunca. Para un equipo de mitad de tabla, es un domingo de los que se enmarcan.
previa ~ {piloto}, {pos}.º en el {gp} ~ Es un resultado muy por encima de lo que {equipo} venía consiguiendo en el campeonato. El equipo no modificó por ahora sus objetivos para el resto del año.
tercera ~ El podio de {equipo} no fue un regalo ~ {pilotoApellido} tuvo ritmo para sostener el lugar cuando lo tuvo. {pos}.º en {lugar} con un auto de mitad de tabla: alguien hizo muy bien la cuenta.
row ~ Hubo que buscar cómo se escribe {pilotoApellido} ~ La gente que graba los trofeos no lo esperaba. {equipo}, tampoco, aunque ahora digan lo contrario.
cordolo ~ La fiesta de los que nunca van a fiestas ~ {equipo} subió al podio en {lugar} y el box se llenó de vecinos que venían a felicitar. Eso, en esta calle, no se ve seguido.`),
  'race.podium.first': N(0.7, 'podio', `
escalon ~ Primer podio de {piloto} ~ {pos}.º en {lugar}. Los que seguimos las categorías chicas sabemos cuánta gente rápida se queda a un puesto de esto.
vespertino ~ {pilotoApellido} se subió por primera vez ~ Terminó {pos}.º en el {gp} con {equipo}. Bajó del podio con el trofeo agarrado con las dos manos.
previa ~ {piloto} logró su primer podio en la Fórmula 1 ~ {piloto} ({equipo}) terminó {pos}.º en {lugar}. El trofeo es el primero de su carrera en la máxima categoría.
horquilla ~ Aplaudan, que es la primera vez ~ {pilotoApellido}, {pos}.º en {lugar}. Mojó con champán hasta al que sostenía la bandera.
corde ~ {pilotoApellido} descubre las alturas ~ El primer podio tiene algo de estreno teatral: el traje nuevo, los nervios, la familia abajo. En {lugar} no falló el libreto.`),
  'race.points.first': N(0.5, 'puntos', `
previa ~ {equipo} sumó sus primeros puntos del año ~ {piloto} terminó {pos}.º en el {gp}. El equipo no había puntuado en lo que iba de la temporada.
vespertino ~ {equipo} abrió la cuenta en {lugar} ~ Tardó, pero llegó. {pilotoApellido} fue {pos}.º y los mecánicos lo recibieron como si hubiera ganado.
goma ~ {equipo} ya no es un cero a la izquierda ~ {pilotoApellido} fue {pos}.º en {lugar} y el tablero tuvo que inaugurar una fila.
tercera ~ El puesto {pos} que cambia el año de {equipo} ~ Son pocos puntos y mueven mucho: la pelea del fondo de la tabla se define con cosas así.
horquilla ~ ¡Puntos para {equipo}! ~ Había un señor en la tribuna de {lugar} con un cartel de «hoy sí» desde la primera fecha. Hoy sí, señor.`),
  'race.points.both': N(0.4, 'puntos', `
previa ~ Los dos autos de {equipo} sumaron en {lugar} ~ {piloto} y {companero} terminaron en los puntos y le dieron {puntos|unidad|unidades} al equipo. En la tabla de constructores cuentan los puntos de los dos autos, y con ella se reparten los premios.
tercera ~ {equipo} suma sin hacer ruido ~ {puntos|punto|puntos} en {lugar}, con {pilotoApellido} y {companero} adentro. En la pelea del medio, terminar con los dos es media victoria.
vespertino ~ Domingo completo para {equipo} ~ No hubo podio ni titulares grandes. Hubo dos autos en los puntos, y en {equipo} se fueron de {lugar} silbando.
balance ~ {puntos|punto|puntos} que pagan una pieza ~ La diferencia entre un puesto y otro en constructores se mide en millones. {pilotoApellido} y {companero} trajeron de {lugar} su parte.
row ~ {equipo} hizo lo que dijo que iba a hacer ~ En este ambiente es casi una noticia de tapa. {pilotoApellido} y {companero} sumaron los dos en {lugar}.`),
  'race.comeback': N(0.5, 'puntos', `
horquilla ~ De {parrilla}.º a {pos}.º: la carrera que casi no mostraron ~ La cámara estaba con los de adelante, pero {pilotoApellido} venía pasando gente en {lugar} vuelta tras vuelta.
tercera ~ La remontada de {pilotoApellido}, vuelta a vuelta ~ Largó {parrilla}.º y terminó {pos}.º en {lugar}. Para recuperar tanto hace falta pasar gente y también que el muro no te devuelva al tráfico.
previa ~ {piloto} terminó {pos}.º tras largar {parrilla}.º ~ El piloto de {equipo} fue uno de los que más avanzó en el {gp}. Largar atrás obliga a gastar goma en los adelantamientos.
vespertino ~ {piloto}, desde el fondo ~ No alcanzó para el podio, pero su {pos}.º puesto en {lugar} fue de lo más comentado al terminar.
goma ~ {pilotoApellido} coleccionó calcomanías ajenas ~ Vio de cerca la parte de atrás de media grilla. Empezó {parrilla}.º, terminó {pos}.º y ya las sabe de memoria.`),
  'race.disaster': N(-0.6, 'mal', `
vespertino ~ {equipo} se fue de {lugar} con las manos vacías ~ Un equipo pensado para pelear arriba no sumó ni un punto en el {gp}. En el box desarmaron rápido y hablaron poco.
previa ~ {equipo} no sumó en el {gp} ~ Es un resultado muy alejado de los objetivos del equipo para la temporada. La jefatura analizará lo ocurrido antes de la próxima fecha.
tercera ~ {lugar}: el día que a {equipo} no le funcionó nada ~ Cuando falla una sola cosa, se corrige. Irse con las manos vacías pide una reunión larga, y esas se hacen los lunes.
chicana ~ Portazo en el camión de {equipo} ~ Se escuchó desde la calle. Venían de {lugar} sin un punto y con muchas caras mirando el piso.
row ~ Se busca: carrera de {equipo} ~ Vista por última vez el sábado en {lugar}. Los que tengan datos, llamar a la fábrica.
cordolo ~ {equipo}, un domingo para olvidar ~ Los hinchas aplaudieron igual, que es peor. Cero puntos en {lugar}.`),
  'race.pointless': N(-0.5, 'mal', `
vespertino ~ {equipo}: {n} carreras sin sumar ~ Tampoco hubo premio en {lugar}. La racha ya es tema de conversación entre los patrocinadores.
tercera ~ {n} carreras en cero: qué dicen los tiempos de {equipo} ~ Atrás, dos décimas por vuelta separan puntuar de no existir. {equipo} lleva {n} fechas del lado equivocado de esa cuenta.
previa ~ {equipo} acumula {n} fechas sin puntos ~ El equipo tampoco puntuó en {lugar} y sigue hundido en el campeonato. El último punto se entrega al décimo clasificado.
horquilla ~ Otra vez será, {equipo} ~ Van {n}. Los que están de ese lado del mostrador ya ni prenden la radio, y acá los extrañamos.
goma ~ {equipo} mantiene su récord de honestidad: {n} fechas sin prometer nada ~ Y sin sumar nada. Volvieron de {lugar} con los mismos puntos con los que fueron.`),
  'race.winless': N(-0.4, 'mal', `
vespertino ~ {n} carreras sin ganar para {equipo} ~ Para un grande, el número pesa más que la tabla. En {lugar} tampoco pudo ser.
cordolo ~ {equipo} y el almanaque ~ {n} domingos mirando festejar a otros. La gente sigue yendo, con la bandera y con menos voz.
previa ~ {equipo} suma {n} carreras sin victorias ~ El equipo volvió a quedarse sin ganar en {lugar}. La cuenta incluye las fechas de esta temporada y de las anteriores.
tercera ~ Por qué {equipo} no gana hace {n} carreras ~ {n} carreras es demasiado para la mala suerte y poco para un diagnóstico. Hay que mirar una por una dónde se escapó cada domingo.
row ~ {n} y contando ~ {equipo} conserva el mejor camión de la calle de boxes y la peor racha de su historia reciente. En {lugar} agregó una más.`),
  'race.doubleDnf': N(-0.7, 'mal', `
previa ~ Doble abandono de {equipo} en el {gp} ~ Ninguno de los dos autos del equipo llegó a la meta en {lugar}. El equipo regresa sin puntos y con dos autos para revisar en la fábrica.
vespertino ~ {equipo} vio la carrera por televisión ~ Los dos autos quedaron afuera en {lugar} y el box cerró la persiana antes de tiempo.
horquilla ~ Los dos afuera. Los dos. ~ {equipo} se quedó sin autos en {lugar} y no hay mucho más para agregar. Bueno, sí: el fin de semana costó una fortuna.
balance ~ Cuánto le sale a {equipo} una tarde como la de {lugar} ~ Dos autos golpeados o rotos, cero puntos y repuestos que hay que fabricar dentro del tope. La cuenta se paga en la próxima mejora.
goma ~ Venden sándwiches en el box de {equipo} ~ Sobraron. Los dos autos se bajaron temprano del {gp}.`),
  'race.chaos': N(0.1, 'caos', `
horquilla ~ ¿Pero qué fue eso? ~ {n} autos afuera, banderas de todos los colores y ganó {pilotoApellido}. Si se la perdieron, busquen la repetición y no hagan planes.
vespertino ~ Una carrera de {n} abandonos en {lugar} ~ El {gp} se llevó puesto a buena parte de la grilla. {piloto} supo quedarse lejos de los problemas y ganó.
previa ~ {n} abandonos en el {gp} ~ La carrera de {lugar}, ganada por {piloto}, tuvo una cantidad de retiros muy superior a la habitual. Un auto que no llega a la meta igual se clasifica si completó el noventa por ciento de la distancia.
tercera ~ {lugar}: sobrevivir también es una estrategia ~ Con {n} autos afuera, sumaron equipos que no lo tenían en ningún cálculo.
row ~ Los servicios de grúa, encantados con {lugar} ~ Retiraron {n} autos. {pilotoApellido} ganó, que era lo más parecido a llegar en un pedazo.`),
  'race.dull': N(-0.1, 'aburrida', `
goma ~ Resumen de {lugar}: largaron ~ Y después llegaron, en el mismo orden. Ganó {pilotoApellido}.
row ~ {lugar} nos recordó que existen los crucigramas ~ Ganó {pilotoApellido} y hubo menos sobrepasos que en la fila del buffet.
tercera ~ Por qué nadie pudo pasar en {lugar} ~ Aire sucio y ritmos parecidos: el que alcanza al de adelante se queda sin goma para pasarlo. {pilotoApellido} sacó provecho de estar primero en la fila.
vespertino ~ {piloto} ganó un {gp} sin sorpresas ~ Los de adelante no se atacaron y los de atrás no pudieron. En {lugar} mandó la prudencia.
corde ~ La carrera inmóvil ~ En {lugar}, los autos dieron vueltas alrededor de una idea fija: no arriesgar. {pilotoApellido} fue el que mejor la entendió.`),
  'race.redFlag': N(0, 'caos', `
previa ~ El {gp}, interrumpido con bandera roja ~ La carrera de {lugar} se detuvo y después se reanudó. Los pilotos pudieron cambiar gomas durante la interrupción.
vespertino ~ {lugar}, en pausa ~ Los autos volvieron a la calle de boxes y la carrera empezó de nuevo, con otras gomas y otro humor.
tercera ~ A quién ayudó la bandera roja de {lugar} ~ A los que no habían parado. El cambio de gomas gratis les ahorró unos veinte segundos.
horquilla ~ Todos a boxes, todos a hablar ~ En {lugar} hubo bandera roja y el momento más lindo fue ver a los ingenieros correr con papeles en la mano.
row ~ Intervalo en {lugar} ~ Hubo tiempo para un té. Algunos equipos lo aprovecharon para cambiar gomas; otros, de idea.`),
  'race.pitError': N(-0.4, 'boxes', `
previa ~ A {piloto} le costó {tiempo} una parada en {lugar} ~ El piloto de {equipo} perdió varios puestos por un problema en el cambio de gomas. Una parada normal en esa pista detiene el auto entre dos y tres segundos.
tercera ~ {tiempo}: lo que se pierde cuando no entra una tuerca ~ {pilotoApellido} tenía carrera para más en {lugar}. {equipo} se la complicó en el box.
chicana ~ Nadie quería ser el de la rueda ~ {tiempo} parado en {lugar}. En el box de {equipo} se miraban entre todos y {pilotoApellido} miraba para adelante.
vespertino ~ La parada que {equipo} no va a olvidar ~ El auto de {piloto} estuvo {tiempo} detenido. Lo que siguió fue remar.
goma ~ {tiempo}: en ese rato yo cocino fideos ~ Bueno, no, pero casi. {equipo} tuvo a {pilotoApellido} estacionado en {lugar} y hasta le ofrecieron la revista.`),
  'race.penalty': N(-0.3, 'fia', `
previa ~ {n} segundos de sanción a {piloto} ~ Los comisarios penalizaron al piloto de {equipo} y el orden final del {gp} cambió. Quedó {pos}.º.
vespertino ~ Una sanción cambió la clasificación de {lugar} ~ {piloto} cruzó la meta más adelante, pero los {n} segundos lo dejaron {pos}.º.
tercera ~ Lo que valían {n} segundos en {lugar} ~ Con los autos tan juntos al final, la sanción a {pilotoApellido} pesó más que una parada.
horquilla ~ Festejó y después le avisaron ~ {pilotoApellido} se enteró de los {n} segundos con el casco ya guardado. Terminó {pos}.º y con una cara que no hacía falta relatar.
row ~ Los comisarios también corrieron en {lugar} ~ Y le ganaron un par de puestos a {pilotoApellido}, que terminó {pos}.º tras {n} segundos de castigo.`),
  'race.teamOrders': N(-0.2, 'orden', `
chicana ~ {equipo} levantó el teléfono ~ {pilotoApellido} y {companero} cambiaron de puesto en {lugar} y no fue porque uno corriera más.
vespertino ~ {equipo} dio la orden en {lugar} ~ El intercambio entre {pilotoApellido} y {companero} volvió a abrir una discusión tan vieja como el deporte.
previa ~ Orden de equipo en {equipo} ~ El equipo pidió un cambio de posiciones entre {pilotoApellido} y {companero} durante la carrera de {lugar}. Las órdenes de equipo están permitidas por el reglamento desde 2011.
tercera ~ ¿Sirvió la orden de {equipo}? ~ Una orden se juzga con la tabla final y no con la vuelta en que se dio. En el muro dirán que sí. Los pilotos, depende de a cuál se le pregunte.
row ~ «Por el equipo», traducido ~ En {lugar} quiso decir «dejalo pasar». {companero} y {pilotoApellido} viajan en asientos separados.`),
  'race.teamOrders.refused': N(-0.4, 'orden', `
chicana ~ {pilotoApellido} dijo que no ~ Le pidieron que dejara pasar a {companero} en {lugar} y siguió de largo. En {equipo} hay reunión, y no la convocó el piloto.
horquilla ~ ¿Escucharon esa radio? ~ {equipo} le pidió a {pilotoApellido} que cediera el puesto en {lugar}. La respuesta fue corta y no era un sí.
vespertino ~ Una orden sin cumplir en {equipo} ~ {pilotoApellido} no cedió su lugar a {companero}. El equipo dijo que lo va a tratar puertas adentro.
previa ~ {pilotoApellido} no acató una orden de equipo en {lugar} ~ {equipo} le había pedido que dejara pasar a {companero}. El equipo tratará el episodio puertas adentro.
cordolo ~ Desobediencia en {lugar} ~ {pilotoApellido} corrió para {pilotoApellido}. La tribuna lo aplaudió; en el muro de {equipo}, nadie.`),
  'race.strategy.bad': N(-0.4, 'boxes', `
tercera ~ La cuenta que {equipo} hizo mal ~ {pilotoApellido} terminó {pos}.º en {lugar}. El plan sonaba bien en la simulación, pero en la simulación los demás se corren.
vespertino ~ {equipo} se equivocó en el muro ~ {pilotoApellido} tenía ritmo en {lugar}, pero la estrategia lo condenó al puesto {pos}.
previa ~ Estrategia fallida de {equipo} en {lugar} ~ {pilotoApellido} terminó {pos}.º tras una parada que no dio el resultado previsto. La pérdida de tiempo en boxes castiga cualquier error de cálculo.
row ~ El plan era bueno, dice el que hizo el plan ~ {pilotoApellido} acabó {pos}.º en {lugar} y prefirió no opinar sobre la planilla de {equipo}.
goma ~ En {equipo} tiraron una moneda y cayó de canto ~ {pilotoApellido}, {pos}.º en {lugar}, pide que la próxima usen un dado.`),
  'race.gamble.good': N(0.5, 'puntos', `
tercera ~ {equipo} apostó y cobró ~ Hacer lo contrario que el resto parece un error hasta que funciona. En {lugar} valió el puesto {pos} para {pilotoApellido}.
horquilla ~ ¡Qué manera de jugársela! ~ {equipo} hizo lo contrario que el resto en {lugar} y {pilotoApellido} terminó {pos}.º. Hay que tener estómago.
vespertino ~ La apuesta de {equipo} ~ {piloto} terminó {pos}.º en {lugar} gracias a una decisión que nadie más se animó a tomar.
previa ~ {piloto}, {pos}.º en {lugar} con una estrategia arriesgada ~ {equipo} eligió un plan diferente al de sus rivales directos. El plan quedó justificado por el resultado.
row ~ En {equipo} hoy todos son genios ~ Si salía mal eran otra cosa. {pilotoApellido} fue {pos}.º en {lugar} y el champán lo abrió el estratega.`),
  'race.mechanical': N(-0.4, 'rotura', `
previa ~ {piloto} abandonó en {lugar} por {causa} ~ El piloto de {equipo} no pudo completar la carrera. El auto será desarmado en la fábrica para determinar el origen de la falla.
carga ~ Qué se rompió en el auto de {pilotoApellido} ~ La falla apuntaba a {causa}. En {equipo} van a desarmar todo antes de decidir si cambian el diseño o el proveedor.
horquilla ~ Se bajó del auto, le dio una palmada y se fue caminando ~ A {pilotoApellido} lo dejó a pie {causa} en {lugar}. Hay días en que el auto se despide de uno.
vespertino ~ {causa} dejó a {piloto} sin carrera ~ {equipo} pierde puntos que ya contaba. El campeonato no espera a nadie.
kurven ~ {equipo} tiene un problema de {lugar} que puede ser de todo el año ~ El abandono de {pilotoApellido} por {causa} obliga a revisar kilometrajes. Quedan muchas carreras y pocas piezas.`),
  'race.dsq': N(-0.6, 'fia', `
previa ~ {piloto}, excluido del {gp} ~ Los comisarios encontraron una infracción técnica en el auto de {equipo}: {causa}. El equipo dispone de un plazo para apelar la decisión.
vespertino ~ {piloto} perdió en la oficina lo que ganó en la pista ~ La FIA excluyó el auto de {equipo} por {causa}. El equipo aceptó la decisión.
carga ~ Milímetros ~ Por {causa}, el auto de {pilotoApellido} quedó afuera de la clasificación. Son controles que se hacen siempre y que casi siempre salen bien.
chicana ~ Y a la noche, el papelito ~ {pilotoApellido} ya había cenado cuando salió el documento: excluido por {causa}. En {equipo} nadie pidió postre.
row ~ {equipo} terminó la carrera; la carrera no terminó a {equipo} ~ {pilotoApellido}, excluido por {causa}. Las balanzas de la FIA no tienen sentido del humor.`),
  'crash.teammates': N(-0.7, 'choque', `
chicana ~ Se chocaron entre ellos ~ {pilotoApellido} y {companero}, los dos de {equipo}, los dos en {lugar}, los dos en la misma curva. En la fábrica ya pidieron una mesa más larga.
vespertino ~ {equipo} se hizo daño solo ~ El toque entre {pilotoApellido} y {companero} en {lugar} le costó al equipo una pila de puntos y unas cuantas explicaciones.
horquilla ~ No, no, no. Entre compañeros, no ~ Lo relatamos en vivo y no queríamos creerlo. {pilotoApellido} por adentro, {companero} por afuera, y {equipo} en el medio con las manos en la cabeza.
previa ~ Choque entre los dos autos de {equipo} en {lugar} ~ {pilotoApellido} y {companero} se tocaron durante la carrera. El equipo analizará el incidente.
row ~ La única regla era esa ~ «No se toquen». En {lugar}, {pilotoApellido} y {companero} la cumplieron hasta que dejaron de cumplirla.
cordolo ~ Fratricidio en {lugar} ~ Dos autos iguales, un solo pedazo de pista. {equipo} se quedó con los restos y con la pregunta de quién tenía razón.`, true),
  'crash.big': N(-0.4, 'choque', `
previa ~ Fuerte accidente de {piloto} en {lugar} ~ El piloto de {equipo} salió del auto por sus propios medios y pasó por el centro médico para el control de rutina. El equipo evaluará los daños del chasis antes de la próxima actividad.
horquilla ~ Se nos cortó la respiración ~ El golpe de {pilotoApellido} en {lugar} fue de los feos. Lo primero que quisimos escuchar fue la radio, y la radio dijo que estaba bien.
vespertino ~ {piloto} chocó fuerte y salió caminando ~ El auto de {equipo} quedó destrozado. La celda de supervivencia hizo su trabajo.
carga ~ Lo que aguantó el auto de {pilotoApellido} ~ La trompa y el lateral absorbieron el impacto como en el ensayo. {equipo} tiene por delante varias noches largas de fábrica.
balance ~ La factura de {lugar} para {equipo} ~ Alerón, piso, suspensión y probablemente la caja. El golpe de {pilotoApellido} sale de la misma bolsa que las mejoras.`),
  'crash.start': N(-0.3, 'caos', `
horquilla ~ La primera curva se llevó a {n} ~ Largaron todos y llegaron menos. En {lugar} hubo pedazos de fibra hasta en la tribuna.
previa ~ Accidente múltiple en la largada del {gp} ~ {n} autos quedaron involucrados en {lugar}. Los comisarios revisarán las imágenes de la primera curva.
vespertino ~ {lugar}: la carrera duró una curva para {n} autos ~ El toque inicial desparramó al pelotón y obligó a neutralizar.
tercera ~ La trompada de la primera curva ~ Demasiados autos para una sola trazada. El que frena primero pierde lugares y el que frena último, a veces, el auto. Esta vez pagaron {n}.
row ~ Conducir despacio era una opción ~ {n} pilotos la descartaron en la primera curva de {lugar}.`),
  'crash.rivals': N(-0.3, 'choque', `
chicana ~ {pilotoApellido} y {rivalPiloto}, capítulo {lugar} ~ Se tocaron, se miraron y cada uno le contó a su ingeniero una carrera distinta.
previa ~ Toque entre {pilotoApellido} y {rivalPiloto} en {lugar} ~ El incidente entre los autos de {equipo} y {rival} terminó con al menos un abandono. La dirección de carrera derivó el caso a los comisarios.
vespertino ~ {equipo} y {rival} se cruzaron en {lugar} ~ El choque entre {pilotoApellido} y {rivalPiloto} dejó a los dos boxes con cosas para reclamar.
tercera ~ Medio auto ~ Eso tenía {pilotoApellido} al lado de {rivalPiloto} cuando se cerró la curva. Con los criterios actuales alcanza para discutir una semana.
cordolo ~ Chispas en {lugar} ~ {rivalPiloto} no levantó, {pilotoApellido} tampoco. La física se encargó de decidir.`),
  'crash.practice': N(-0.3, 'choque', `
previa ~ {piloto} chocó en los entrenamientos de {lugar} ~ El auto de {equipo} quedó con daños importantes y el piloto perdió el resto de la tanda. Los mecánicos trabajan para tener el auto listo en la próxima sesión.
horquilla ~ Se le terminó temprano la práctica ~ {pilotoApellido} se fue contra las protecciones en {lugar}. Los mecánicos de {equipo} ya pidieron la cena.
vespertino ~ Noche larga en el box de {equipo} ~ {piloto} golpeó el auto en los entrenamientos y hay que rearmarlo antes de la clasificación.
carga ~ Contrarreloj en el garaje de {equipo} ~ Después del golpe de {pilotoApellido} hay que revisar anclajes y caja. En {lugar} sobran manos y falta tiempo.
row ~ {pilotoApellido} encontró el límite ~ Estaba un metro más adelante de lo que pensaba. {equipo} agradece el dato.`),
  'crash.cost': N(-0.2, 'plata', `
balance ~ {equipo} ya gastó {monto} en arreglar golpes ~ Con el tope de gastos, cada alerón roto es una mejora que no llega. En la fábrica llevan la cuenta en un pizarrón.
previa ~ Los choques le costaron {monto} a {equipo} ~ La cifra corresponde a las reparaciones de la temporada en curso. Ese gasto cuenta dentro del límite presupuestario.
goma ~ {monto} en repuestos ~ {equipo} podría haberse comprado otro equipo de los que chocan menos.
tercera ~ {monto} que no se convirtieron en décimas ~ La cuenta de los golpes de {equipo} equivale a una evolución grande. Se ve en los tiempos de los demás.
row ~ {equipo}, el mejor cliente de su propio taller ~ Van {monto} en el año. El taller no hace descuentos.`),
  'injury.out': N(-0.5, 'lesion', `
previa ~ {piloto} se pierde {n|carrera|carreras} por lesión ~ {equipo} confirmó que {reemplazo} ocupará su lugar. El piloto deberá superar un control médico de la FIA para volver a competir.
vespertino ~ {piloto}, de baja ~ El piloto de {equipo} tendrá que mirar {n|carrera|carreras} desde afuera. {reemplazo} se sube al auto con poco tiempo para prepararse.
horquilla ~ Fuerza, {pilotoApellido} ~ Son {n|fecha|fechas} afuera. El que entra es {reemplazo}, que hoy a la mañana estaba en otra cosa y a la tarde se estaba probando un asiento.
escalon ~ La oportunidad de {reemplazo} ~ Nadie quiere entrar así. {pilotoApellido} se recupera y {equipo} le da {n|carrera|carreras} a quien esperaba la suya.
tercera ~ Qué pierde {equipo} sin {pilotoApellido} ~ {reemplazo} hizo kilómetros de simulador, pero ninguno con otro auto a dos metros.`),
  'injury.back': N(0.4, 'puntos', `
previa ~ {piloto} vuelve en {lugar} ~ El piloto de {equipo} recibió el alta médica y retoma su butaca. La autorización es obligatoria antes de subirse otra vez al auto.
horquilla ~ ¡Volvió {pilotoApellido}! ~ Lo vimos entrar al circuito de {lugar} y saludó a todo el mundo, hasta a los que no conocía.
vespertino ~ {piloto} recupera su lugar en {equipo} ~ La vuelta será en {lugar}, después de una recuperación que el equipo siguió día por día.
corde ~ El regreso ~ {pilotoApellido} se ajustó el casco en {lugar} con el cuidado de quien estrena algo que ya era suyo.
tercera ~ ¿Cuánto tarda en volver el ritmo? ~ {pilotoApellido} reaparece en {lugar}. Lo que más se pierde no es velocidad, es cuello.`),
  'quali.pole': N(0.4, 'pole', `
previa ~ Pole de {piloto} en {lugar} ~ {piloto} ({equipo}) marcó {tiempo} y largará primero. {^segundo} lo acompañará en la primera fila.
horquilla ~ {tiempo} y a otra cosa ~ {pilotoApellido} clavó la pole en {lugar} en la última salida. {segundo} venía mejorando y se quedó con las ganas.
tercera ~ Dónde ganó {pilotoApellido} la pole de {lugar} ~ En hacer su mejor vuelta cuando valía. {^segundo} quedó cerca y larga al lado, que en la primera curva puede ser casi lo mismo.
vespertino ~ {piloto} largará desde la primera posición ~ {equipo} se quedó con la clasificación en {lugar}. {^segundo} promete pelea para mañana.
corde ~ La vuelta limpia de {pilotoApellido} ~ {tiempo}. Hay vueltas que se escuchan distinto, y la de {lugar} fue de esas.
cordolo ~ {pilotoApellido}, dueño del sábado ~ Se tomó un minuto en el box, salió y dejó a {lugar} mirando el cronómetro.`),
  'quali.pole.first': N(0.7, 'pole', `
vespertino ~ Primera pole de {piloto} ~ {tiempo} en {lugar} para largar adelante de todos por primera vez. {equipo} lo recibió con aplausos en la calle de boxes.
previa ~ {piloto} logró su primera pole en la Fórmula 1 ~ Marcó {tiempo} con {equipo} en {lugar}. {^segundo} fue segundo.
escalon ~ {pilotoApellido} y la primera de muchas, ojalá ~ En {lugar} hizo {tiempo}. A su lado en la grilla va a estar {segundo}, y adelante, nadie.
horquilla ~ «¿Soy yo?» ~ La pantalla decía que sí: {pilotoApellido}, pole en {lugar} por primera vez. La cara cuando se sacó el casco vale la entrada.
corde ~ El estreno de {pilotoApellido} ~ Primera pole, primera fila, primera noche difícil. Mañana, en {lugar}, la hoja está en blanco.`),
  'quali.pole.surprise': N(0.7, 'pole', `
horquilla ~ ¡Paren todo: {equipo} larga primero! ~ {pilotoApellido} metió {tiempo} en {lugar} y los favoritos se quedaron revisando si andaba bien el cronómetro.
vespertino ~ Pole inesperada de {equipo} ~ {piloto} aprovechó el mejor momento de la pista en {lugar} y dejó a {segundo} en el segundo lugar.
tercera ~ La pole de {equipo}, ¿se sostiene el domingo? ~ {tiempo} en una vuelta es una cosa. Repetir ese ritmo con el tanque lleno y las gomas gastadas es otra, y eso {equipo} lo tiene que demostrar.
previa ~ {piloto} sorprendió con la pole en {lugar} ~ {equipo} largará primero. {^segundo} completa la primera fila.
goma ~ Alguien le puso nafta de la buena a {equipo} ~ {pilotoApellido}, pole en {lugar}. Los demás dicen que ellos también iban a hacer {tiempo}, pero les sonó el teléfono.`),
  'quali.shock': N(-0.5, 'qmal', `
previa ~ {piloto} quedó eliminado y larga {pos}.º ~ El piloto de {equipo} no pasó a la parte final de la clasificación en {lugar}. Era uno de los nombres que se esperaban en los primeros puestos.
horquilla ~ ¿{pilotoApellido}, {pos}.º? ¿En serio? ~ En serio. Tráfico, banderas y una vuelta que nunca llegó. {equipo} tiene trabajo para mañana.
vespertino ~ Sábado negro para {piloto} ~ Largará {pos}.º en {lugar}, lejos de donde se lo esperaba.
tercera ~ Cómo se quedó afuera {pilotoApellido} ~ Entre autos separados por nada, media vuelta floja alcanza para quedarse afuera. En {lugar} le toca largar {pos}.º y con trabajo por delante.
row ~ {pilotoApellido} tendrá una vista excelente ~ De los otros {pos} autos, más o menos. {equipo} calculó mal el tráfico en {lugar}.`),
  'quali.bothOut': N(-0.5, 'qmal', `
previa ~ {equipo}, eliminado en el primer corte en {lugar} ~ Ninguno de los dos autos avanzó en la clasificación. Los dos largarán desde las últimas filas.
vespertino ~ {equipo} se quedó sin sábado ~ Los dos autos quedaron afuera a la primera en {lugar}. La carrera se pone cuesta arriba.
tercera ~ {equipo} no encuentra la vuelta ~ Cuando se queda uno, se mira al piloto. Cuando se quedan los dos, se mira el auto. En {lugar} se quedaron los dos.
goma ~ Madrugó {equipo} ~ A los veinte minutos de la clasificación de {lugar} ya estaban guardando las herramientas. Llegan a tiempo para la merienda.
row ~ Un corte limpio ~ {equipo} se despidió en la primera parte. {lugar} los tuvo poco y los trató mal.`),
  'quali.gridPenalty': N(-0.2, 'fia', `
previa ~ {piloto} perderá {n|puesto|puestos} en la grilla de {lugar} ~ La sanción al piloto de {equipo} se aplicará en la largada. El resto de la grilla se reordena a partir de los lugares que quedan libres.
tercera ~ Lo que cuestan {n|puesto|puestos} en la grilla de {lugar} ~ Para {pilotoApellido} son más autos adelante, más aire sucio y menos goma al final. El daño depende de cuánto se pueda pasar.
vespertino ~ Sanción para {piloto} ~ Largará {n|lugar|lugares} más atrás en {lugar}.
kurven ~ La cuenta de los motores alcanzó a {equipo} ~ {pilotoApellido} retrocede {n|puesto|puestos}. El cupo anual no perdona a los que rompen temprano.
goma ~ A {pilotoApellido} le corrieron la silla ~ {n|puesto|puestos} para atrás en {lugar}. Desde ahí se ven mejor los carteles.`),
  'quali.mateGap': N(-0.1, 'duelo', `
tercera ~ {tiempo} entre los dos autos de {equipo} ~ Una brecha así nunca tiene una sola causa: algo de confianza, algo de temperatura de goma y algo de orgullo. {pilotoApellido} tuvo de las tres; {companero}, no.
chicana ~ {companero} no quiere hablar de {tiempo} ~ Es lo que le sacó {pilotoApellido} en clasificación. Con el mismo auto, aclara el equipo sin que nadie se lo pregunte.
previa ~ {pilotoApellido} superó a {companero} por {tiempo} ~ Los pilotos de {equipo} terminaron la clasificación separados por una diferencia poco habitual. La comparación con el compañero es la primera que miran los ingenieros.
vespertino ~ Dos autos iguales y {tiempo} de distancia ~ {companero} tendrá que explicar la clasificación en la reunión de {equipo}. {pilotoApellido} no va a tener que explicar nada.
row ~ {pilotoApellido} esperó a {companero} con un café ~ {tiempo} dan para eso y para leer el diario.`),
  'quali.wet': N(0.4, 'pole', `
horquilla ~ Pole pasada por agua para {pilotoApellido} ~ La pista cambiaba cada dos minutos. {pilotoApellido} salió cuando había que salir y en {lugar} no hubo más discusión.
vespertino ~ {piloto} fue el mejor bajo la lluvia de {lugar} ~ {equipo} acertó la goma y el momento. Mañana puede ser todo distinto.
tercera ~ El minuto que valió la pole en {lugar} ~ La pista estuvo en su mejor punto durante una sola vuelta y {pilotoApellido} estaba en ella.
previa ~ {piloto} logró la pole con piso mojado ~ El piloto de {equipo} largará primero en {lugar}. Las condiciones cambiaron a lo largo de la sesión y obligaron a esperar el momento justo.
corde ~ {pilotoApellido}, de memoria y a ciegas ~ En {lugar} casi no se veía. Hizo la vuelta igual.`),
  'sprint.win': N(0.4, 'gana', `
previa ~ {piloto} ganó el sprint de {lugar} ~ El piloto de {equipo} sumó los puntos de la carrera corta. Los ocho primeros de esa prueba suman.
horquilla ~ La corta fue de {pilotoApellido} ~ Un tercio de carrera, un tercio de vueltas y toda la bronca de los que largaron atrás. Mañana, la de verdad.
tercera ~ Lo que el sprint de {lugar} dice de la carrera ~ El sprint se corre con poca nafta y sin parar. {pilotoApellido} ganó esa carrera; la del domingo tiene otra longitud y pide otra paciencia.
vespertino ~ {equipo} pegó primero en {lugar} ~ {piloto} se quedó con el sprint y llega con ventaja anímica al domingo.
row ~ {pilotoApellido} ganó la carrera del trofeo chico ~ Da puntos, que es más útil, y un premio que nadie sabe dónde guardar.`),
  'practice.fast': N(0.2, 'neutro', `
previa ~ {piloto} fue el más rápido del viernes en {lugar} ~ El piloto de {equipo} encabezó la segunda práctica. Los tiempos del viernes suelen hacerse con cargas de nafta distintas entre un equipo y otro.
tercera ~ {pilotoApellido}, primero el viernes: ¿con cuánta nafta? ~ La vuelta fue buena. Con cuánta nafta se hizo es algo que {equipo} no va a contar en {lugar} ni en ningún otro lado.
vespertino ~ {equipo} empezó mejor que nadie en {lugar} ~ {piloto} marcó el mejor tiempo. Los viernes no dan puntos, pero dan sueño tranquilo.
goma ~ {pilotoApellido} es campeón mundial de los viernes ~ Título que se entrega todas las semanas y se devuelve el sábado. Esta vez, en {lugar}.
kurven ~ Equilibrio desde la primera salida ~ {pilotoApellido} casi no tocó la puesta a punto en {lugar}. Eso preocupa más a los rivales que el tiempo.`),
  'practice.rookie': N(0.3, 'joven', `
escalon ~ {piloto} se subió al auto de {equipo} en {lugar} ~ Una hora, un programa cargado y la orden de devolverlo entero. Cumplió con las tres cosas.
previa ~ {piloto} participó de la primera práctica con {equipo} ~ El piloto completó el plan previsto en {lugar}. Los equipos ceden algunas prácticas del año a quienes no son titulares.
horquilla ~ ¿Vieron quién manejaba? ~ {pilotoApellido} tuvo su hora de Fórmula 1 en {lugar}. Dicen que al bajar preguntó si podía dar una vuelta más.
vespertino ~ Una hora para mostrarse ~ {equipo} le dio a {piloto} la primera práctica de {lugar}. El reglamento lo pide; el piloto lo agradece.
tercera ~ Qué dejó la práctica de {pilotoApellido} ~ Una práctica así no se mide en la tabla de tiempos. {equipo} le pidió datos de goma y de aire en {lugar}, que no salen en la televisión.`),
  'testing.top': N(0.3, 'neutro', `
previa ~ {piloto} fue el más rápido de los ensayos ~ El piloto de {equipo} marcó {tiempo} en la jornada. Los equipos no informan con cuánta nafta se hizo cada vuelta.
tercera ~ {tiempo}: qué creer y qué no ~ {pilotoApellido} encabezó la tabla con {equipo}. Sin saber la nafta que llevaba, quítenle un segundo de entusiasmo.
vespertino ~ {equipo} lidera los ensayos ~ {piloto} quedó primero, en un día en que casi todos escondieron algo.
goma ~ {equipo}, campeón de febrero ~ {pilotoApellido} hizo {tiempo} y ya hay quien reservó hotel para la última fecha.
kurven ~ Muchas vueltas y un buen tiempo ~ Que {pilotoApellido} haya hecho {tiempo} importa menos que las vueltas sin parar que dio {equipo} después.`),
  'testing.trouble': N(-0.4, 'rotura', `
carga ~ {equipo} pasó más tiempo en el box que en la pista ~ Menos vueltas son menos datos y menos sustos descubiertos a tiempo. En los ensayos, lo que se pierde no se recupera.
previa ~ Problemas para {equipo} en los ensayos ~ El equipo completó menos vueltas de las previstas por fallas técnicas. El trabajo pendiente se reprogramó para lo que resta de los ensayos.
vespertino ~ Preocupación en {equipo} ~ Los ensayos sirven para descubrir problemas. {equipo} descubrió varios.
row ~ El auto de {equipo} es precioso detenido ~ Hubo mucho tiempo para apreciarlo.
horquilla ~ Otra vez la persiana baja ~ En {equipo} dicen que está todo controlado. Lo dicen muy rápido y mirando para adentro.`),
  'testing.sandbag': N(0, 'neutro', `
tercera ~ {equipo} está escondiendo algo ~ Los tiempos no coinciden con lo tranquilos que están en el garaje. No es un problema del auto: es un mensaje para nosotros.
chicana ~ Las sonrisas de {equipo} no cierran con los tiempos ~ Salieron lejos en la tabla y se fueron a comer contentos.
kurven ~ La nafta de {equipo} ~ Por el ritmo de la tanda larga, el auto llevaba mucha más carga de la que declararon.
previa ~ {equipo} terminó los ensayos lejos de los primeros puestos ~ El equipo aseguró que cumplió su programa de trabajo. La primera comparación directa llegará en la clasificación de la fecha inaugural.
row ~ {equipo} dice estar preocupado ~ Los rivales de {equipo} dicen estar preocupados por lo preocupado que dice estar {equipo}.`),
  'testing.form': N(0.1, 'neutro', `
tercera ~ Dónde está parado {equipo} ~ Corregidas gomas y nafta, queda un rango y no un puesto. El que diga que lo sabe con exactitud está vendiendo algo.
vespertino ~ {equipo}, una incógnita razonable ~ Dio muchas vueltas, no rompió y no deslumbró. Es más de lo que otros pueden decir.
previa ~ {equipo} completó su programa de ensayos ~ El equipo acumuló kilometraje con los dos pilotos. El plan incluyó tandas largas, ensayos aerodinámicos y práctica de largadas.
carga ~ Lo que {equipo} probó y casi nadie miró ~ Sensores, velocidad constante y caras serias: medir el aire es menos vistoso que marcar un tiempo, y sirve durante más meses.
horquilla ~ {equipo} hizo los deberes ~ No son los más rápidos, no son los más lentos y se los ve ordenados. Anótenlos con lápiz.`),
};
