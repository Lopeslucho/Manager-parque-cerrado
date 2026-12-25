/** Política, finanzas, afición y prensa. */
import { N, type Banco } from './_kit';

export const PODER: Banco = {
  'pol.proposal': N(0, 'fia', `
previa ~ Llega a votación: {propuesta} ~ La iniciativa fue presentada por {equipo} y se tratará en la próxima reunión de la comisión. En la comisión votan los equipos, la FIA y la Fórmula 1.
vespertino ~ {equipo} mueve el tablero ~ La propuesta es {propuesta}. Hacen falta votos, y en ese edificio los votos se consiguen en los pasillos.
tercera ~ A quién le sirve la propuesta de {equipo} ~ El tema: {propuesta}. Como siempre, conviene mirar quién la presenta antes de leer los fundamentos.
balance ~ Se discute {propuesta} ~ Cada equipo hizo su cuenta y ninguna da igual. {equipo} necesita convencer a los que salen empatados.
row ~ {equipo} presenta una idea por el bien del deporte ~ La idea es {propuesta}. Que además le convenga es una coincidencia que nos alegra a todos.
kurven ~ Lo que habría que cambiar en los autos si se aprueba ~ La propuesta es {propuesta}. Los ingenieros quieren una respuesta rápida, sea cual sea.`),
  'pol.passed': N(0.1, 'fia', `
previa ~ Aprobado: {propuesta} ~ La medida entrará en vigencia en {anio}. El texto definitivo será redactado por los departamentos técnicos de la FIA.
vespertino ~ Los equipos votaron y habrá cambios en {anio} ~ Se aprobó {propuesta}. Los que perdieron la votación pidieron la palabra para dejarlo asentado.
tercera ~ Quién gana con lo que se aprobó ~ Desde {anio}: {propuesta}. Los equipos con más margen para adaptarse ya empezaron; los otros empiezan hoy.
balance ~ La votación que ya mueve presupuestos ~ {^propuesta}, desde {anio}. Hay partidas que se reescriben esta misma tarde.
row ~ La comisión alcanzó un consenso ~ Es decir, se aprobó {propuesta} para {anio} y nadie quedó del todo contento.`),
  'pol.rejected': N(0, 'fia', `
previa ~ La comisión rechazó la propuesta: {propuesta} ~ No alcanzó los votos necesarios. Puede volver a presentarse con modificaciones.
vespertino ~ Se cayó {propuesta} ~ Había más apoyo en los pasillos que en la sala. Suele pasar cuando hay que levantar la mano.
tercera ~ Por qué no salió ~ La iniciativa era {propuesta}. Bastó que tres equipos hicieran la cuenta con otros números.
chicana ~ Prometieron el voto y a la hora de votar miraron el techo ~ Tema: {propuesta}. Alguien va a recordar esas caras.
row ~ La propuesta fue recibida con mucho interés y ningún voto de más ~ Se trataba de {propuesta}. Volverá, con otro título.`),
  'pol.protest': N(-0.2, 'fia', `
previa ~ {equipo} protestó el auto de {rival} ~ El reclamo apunta a {pieza}. Los comisarios citaron a las dos partes.
vespertino ~ {equipo} llevó a {rival} ante los comisarios ~ La discusión es sobre {pieza}. Protestar cuesta un depósito y, a veces, una relación.
carga ~ {^pieza} de {rival}, bajo la lupa ~ {equipo} sostiene que no se ajusta a la norma. Las plantillas de control van a decir más que los abogados.
chicana ~ Un sobre bajo la puerta de los comisarios ~ Lo dejó {equipo}. Adentro había fotos de {pieza} de {rival}, sacadas desde bastante cerca.
row ~ {equipo} lamenta tener que protestar a {rival} ~ Lo lamentó en tres copias, con anexos. El tema es {pieza}.`),
  'pol.guilty': N(-0.5, 'fia', `
previa ~ {equipo}, sancionado por {pieza} ~ La resolución establece: {causa}. El equipo puede apelar.
vespertino ~ Los comisarios fallaron contra {equipo} ~ El caso era por {pieza}. La sanción: {causa}.
carga ~ Lo que no pasó el control ~ El fallo sobre {pieza} de {equipo} deja una referencia para todos. Más de uno va a revisar su propio auto esta semana.
balance ~ La factura del fallo para {equipo} ~ {^causa}. A eso hay que sumarle rediseñar lo que quedó afuera de la norma.
chicana ~ Culpables ~ {equipo} había dicho que estaba tranquilo. Fue por {pieza}, y la sanción es ésta: {causa}.`),
  'pol.cleared': N(0.2, 'fia', `
previa ~ {equipo}, sin sanción ~ Los comisarios no encontraron infracción en el expediente por {pieza}. El caso queda cerrado.
vespertino ~ Los comisarios le dieron la razón a {equipo} ~ La consulta sobre {pieza} quedó cerrada. El que reclamó pierde el depósito y un poco de cara.
carga ~ Pasó el control ~ {^pieza} de {equipo} {?pl|son legales|es legal}. A partir de hoy, los demás equipos tienen permiso para copiar.
row ~ {equipo} es inocente y lo va a mencionar todo el fin de semana ~ El asunto era {pieza}. Las camisetas están en camino.
tercera ~ Una idea que sobrevive ~ Con el visto bueno sobre {pieza}, {equipo} conserva su ventaja y gana algo mejor: tiempo hasta que los otros la imiten.`),
  'pol.cap.minor': N(-0.4, 'plata', `
previa ~ {equipo} acordó una sanción por el tope de gastos ~ La infracción fue considerada menor. La multa es de {monto}.
balance ~ {equipo} se pasó por poco y paga {monto} ~ La multa se absorbe. Las horas de túnel que se pierden, no tanto.
vespertino ~ {equipo} gastó de más ~ La FIA dio por menor el exceso y aplicó una multa de {monto}. Los rivales prefieren hablar de la palabra «exceso» antes que de la palabra «menor».
tercera ~ Qué vale un exceso menor ~ {monto} de multa y menos desarrollo. Los rivales de {equipo} ya hicieron la conversión a décimas.
row ~ Un pequeño error de {monto} ~ {equipo} aclara que fue una diferencia de criterio contable. Los contadores del resto tenían el otro criterio.
previa ~ La FIA revisa las cuentas de {equipo} ~ El expediente por el tope de gastos está abierto. Todavía no hay una conclusión oficial.
balance ~ Preguntas sobre los gastos de {equipo} ~ La administración del tope pidió documentación adicional. Suele empezar así, y suele terminar en silencio.
chicana ~ Alguien pidió facturas en {equipo} ~ No fue el dueño. Fue la FIA, y las quiere ordenadas por fecha.
tercera ~ Qué puede pasar con {equipo} y el tope de gastos ~ Hay dos categorías de infracción y un abismo entre ellas. Hasta que la FIA hable, son todas cuentas ajenas.
row ~ {equipo} colabora plenamente con la FIA ~ Es lo que se dice cuando llegan a buscar las carpetas.`),
  'pol.cap.material': N(-0.8, 'plata', `
previa ~ {equipo} pierde puntos por exceder el tope de gastos ~ La FIA consideró material la infracción. La multa es de {monto}.
vespertino ~ El fallo que cambia la tabla ~ {equipo} se excedió por mucho y pagará con dinero, {monto}, y con puntos. Lo segundo no se consigue en ningún banco.
balance ~ El año que {equipo} pagó dos veces ~ Primero gastó de más, después vino la multa de {monto}. Los patrocinadores están leyendo sus contratos con lupa.
tercera ~ Lo que compró {equipo} con ese dinero ~ Más piezas, y más temprano. Por eso la infracción material se castiga con puntos: porque los puntos salieron de ahí.
row ~ El tope era un límite, no una sugerencia ~ {equipo} lo descubrió en un documento de la FIA que incluye la cifra de {monto}.`, true),
  'pol.cap.clean': N(0.2, 'plata', `
previa ~ Todos los equipos cumplieron el tope de gastos de {anio} ~ La FIA entregó los certificados sin observaciones. El control abarca los gastos de rendimiento y deja afuera, entre otros, los sueldos de los pilotos.
balance ~ Cuentas claras en {anio} ~ Ningún equipo se pasó. En los departamentos de administración hubo torta.
vespertino ~ Sin infractores ~ La revisión del ejercicio {anio} terminó con todos adentro del límite. Hace unos años nadie lo hubiera apostado.
row ~ Diez departamentos contables celebran {anio} ~ La fiesta fue sobria y cada gasto quedó debidamente registrado.
tercera ~ Nadie se pasó en {anio}, y eso también es un dato ~ Si todos gastan lo mismo, la diferencia entre el primero y el último es de ideas. Duele más.`),
  'pol.espionage': N(-0.6, 'fia', `
vespertino ~ Documentos de {equipo} en manos equivocadas ~ La FIA abrió una investigación que involucra también a {rival}. Hay antecedentes en este deporte y ninguno terminó bien.
previa ~ La FIA investiga una filtración de información entre {equipo} y {rival} ~ Ambos equipos aseguraron que van a colaborar. La investigación incluirá registros informáticos y correos.
chicana ~ Un pendrive, dos equipos ~ Lo que era de {equipo} habría aparecido en {rival}. Nadie sabe cómo llegó, y todos tienen una teoría.
carga ~ Qué se puede aprender de un plano ajeno ~ Menos de lo que se cree y más de lo que se admite. El caso entre {equipo} y {rival} se va a decidir por lo que se haya usado.
balance ~ Lo que arriesga cada uno ~ {equipo} dice ser víctima. Para {rival}, si se prueba el uso, la multa sería lo de menos.`, true),
  'pol.concorde': N(0.3, 'fia', `
previa ~ Hay acuerdo: los equipos firmaron el nuevo Pacto de la Concordia ~ El documento regirá hasta {anio}. El documento fija el reparto del dinero entre los equipos y la forma de gobierno del campeonato.
balance ~ Cómo se reparte la torta hasta {anio} ~ El nuevo acuerdo fija premios, cuotas y cuántos lugares hay en la mesa. Los que firmaron primero dicen que consiguieron lo mejor.
vespertino ~ Paz hasta {anio} ~ Los equipos, la FIA y los dueños comerciales firmaron. Hubo meses de amenazas que hoy todos llaman «conversaciones».
row ~ Concordia, literalmente ~ Se firmó hasta {anio}. La palabra significa armonía y fue elegida por gente con sentido del humor.
corde ~ Las firmas ~ El pacto que ordena la Fórmula 1 tiene vida hasta {anio}. En la foto sonríen todos; las letras chicas no salen en las fotos.`),
  'pol.ban': N(-0.6, 'fia', `
previa ~ {piloto}, suspendido para {lugar} ~ El piloto de {equipo} alcanzó el límite de puntos en la superlicencia. El reemplazante será informado por el equipo antes de la primera práctica.
vespertino ~ {piloto} no correrá en {lugar} ~ Doce puntos en doce meses. Es una regla simple y {equipo} la veía venir.
tercera ~ Lo que cuesta un domingo sin {pilotoApellido} ~ {equipo} tendrá que correr en {lugar} con un reemplazante. Son puntos que casi seguro no estarán a fin de año.
chicana ~ {pilotoApellido} mira la próxima por televisión ~ No puede correr en {lugar}. En {equipo} ya habían llamado al suplente «por si acaso» la semana pasada.
horquilla ~ Afuera por una carrera ~ {pilotoApellido} se pierde {lugar}. A veces la vuelta más cara es la que no te dejan dar.`),
  'pol.penaltyPoints': N(-0.2, 'fia', `
previa ~ {piloto} suma {n|punto|puntos} de penalización en su licencia ~ El límite es de doce en un período de doce meses. Al alcanzarlo, el piloto pierde una carrera.
tercera ~ {pilotoApellido} y la cuenta de los doce puntos ~ Lleva {n}. Los más viejos se van a vencer, y hasta entonces hay maniobras que no le conviene intentar.
vespertino ~ {piloto}, al borde ~ Con {n|punto|puntos} en la licencia, cada roce puede costarle una carrera.
horquilla ~ Despacito, {pilotoApellido} ~ {n|puntito|puntitos} en el carnet. Un toque más y nos quedamos sin verte un domingo.
row ~ {pilotoApellido} colecciona puntos de los que nadie quiere ~ Tiene {n}. Con doce no hay premio: hay sillón.`),
  // ───────────── Finanzas ─────────────
  'fin.sponsor.new': N(0.3, 'plata', `
previa ~ {equipo} y {patrocinador} anunciaron un acuerdo ~ La marca tendrá presencia en el auto y en la ropa del equipo. No se dieron a conocer las cifras.
balance ~ {patrocinador} llega a {equipo} ~ Es una entrada de dinero que el equipo ya tenía anotada con lápiz. Ahora puede pasarla en tinta.
vespertino ~ {equipo} suma un respaldo ~ {patrocinador} se incorpora como patrocinador. Los pilotos ya grabaron el video y uno de los dos hasta parece cómodo.
row ~ {patrocinador} descubre una pasión por la Fórmula 1 ~ La pasión tiene contrato, metros cuadrados y ubicación acordada en el auto de {equipo}.
goma ~ {equipo} agrega un logo ~ {patrocinador} ya está en el auto. Quedaba un hueco al lado de otro hueco.`),
  'fin.sponsor.title': N(0.5, 'plata', `
previa ~ {patrocinador} será el patrocinador principal de {equipo} ~ El acuerdo modifica el nombre oficial con el que se inscribe el equipo. El cambio debe ser aprobado antes de figurar en la lista de inscriptos.
balance ~ {equipo} vendió la parte más cara del auto ~ {patrocinador} pasa a ser patrocinador principal. Con eso se paga buena parte de lo que el tope no cubre.
vespertino ~ {equipo} tendrá apellido nuevo ~ {patrocinador} se suma al nombre. Los relatores van a tardar tres carreras en decirlo de corrido.
row ~ El nombre completo de {equipo} ya no entra en una línea ~ {patrocinador} pagó para estar adentro. Los comentaristas piden aire.
horquilla ~ A practicar, que cambió el nombre ~ {equipo} ahora viene con {patrocinador} incluido. Nosotros le vamos a seguir diciendo como siempre, no se enojen.`),
  'fin.sponsor.left': N(-0.3, 'plata', `
previa ~ {patrocinador} deja de patrocinar a {equipo} ~ El equipo confirmó la finalización del vínculo comercial. Los logos serán retirados en las próximas fechas.
balance ~ {equipo} pierde a {patrocinador} ~ Queda un espacio libre en el auto y uno más grande en el presupuesto. La búsqueda ya empezó.
vespertino ~ {patrocinador} se baja del auto de {equipo} ~ El comunicado habla de una etapa cumplida. Nadie quiso precisar qué se había cumplido.
chicana ~ Se despega una calcomanía ~ {patrocinador} se va de {equipo}. Con aire caliente sale fácil.
row ~ {patrocinador} «reorienta su estrategia de marca» ~ La reorientó en dirección contraria a {equipo}.`),
  'fin.sponsor.renewed': N(0.3, 'plata', `
previa ~ {patrocinador} renueva con {equipo} hasta {n} ~ Las partes extendieron el acuerdo vigente. El monto no fue informado.
balance ~ {equipo} conserva a {patrocinador} ~ Retener una marca cuesta menos que salir a buscarla. El contrato llega hasta {n}.
vespertino ~ {patrocinador} sigue en {equipo} ~ Hubo resultados discutibles y hubo renovación igual. La relación llegará por lo menos hasta {n}.
row ~ {patrocinador} y {equipo} renuevan sus votos ~ Hasta {n}, en la salud, en la enfermedad y en los fines de semana sin puntos.
horquilla ~ Los que se quedan también son noticia ~ {patrocinador} firmó con {equipo} hasta {n}. Bien ahí.`),
  'fin.loan': N(-0.3, 'plata', `
balance ~ {equipo} pidió prestados {monto} ~ Cubre el funcionamiento hasta los próximos cobros. El interés no cuenta en el tope, pero cuenta.
previa ~ {equipo} tomó un préstamo de {monto} ~ El equipo aseguró que su operación no corre riesgos. Los intereses quedan fuera del límite presupuestario.
vespertino ~ {equipo} compra tiempo ~ Un crédito de {monto} aleja los problemas unos meses. Después hay que devolverlo, con el auto que haya.
chicana ~ {monto}, firmados un viernes a la tarde ~ {equipo} pasó por el banco. Los viernes a la tarde se firman las cosas que no se quieren contar un lunes.
row ~ {equipo} descubre las ventajas del dinero ajeno ~ Son {monto}. Las desventajas llegan por correo, una vez por mes.`),
  'fin.trouble': N(-0.6, 'plata', `
balance ~ {equipo} atraviesa problemas de caja ~ Hay pagos atrasados y proveedores que piden garantías. Con la temporada en marcha, cada semana cuenta.
vespertino ~ Horas difíciles en {equipo} ~ La situación financiera preocupa en la fábrica. Los autos van a correr; lo que no se sabe es con cuántas piezas nuevas.
previa ~ {equipo} reconoce dificultades financieras ~ El equipo busca alternativas para garantizar su continuidad. El personal fue informado en una reunión interna.
balance ~ El rojo de {equipo} llega a {monto} ~ El número salió de gente que lo vio escrito. Los premios de fin de año están lejos y los sueldos, cerca.
chicana ~ En {equipo} apagan las luces cuando se van, y no por ecología ~ Hay facturas esperando y alguien que ya no atiende un número.
tercera ~ Cómo se nota la falta de plata en un auto ~ Primero dejan de llegar piezas nuevas. Después dejan de llegar repuestos. {equipo} está entre las dos cosas.`, true),
  'fin.sale': N(0.1, 'plata', `
balance ~ {equipo} tiene nuevos dueños ~ La operación se cerró después de semanas de revisar cuentas. Ahora hay que saber si compraron un equipo para competir o para vender mejor.
previa ~ Se concretó la venta de {equipo} ~ El cambio de titularidad fue informado a la FIA. Los nuevos dueños no anunciaron cambios inmediatos en la conducción.
vespertino ~ {equipo} cambia de manos ~ En la fábrica preguntaron tres cosas: quiénes son, qué quieren y si se van a mudar.
row ~ {equipo} ya tiene quien pague ~ Los nuevos dueños dicen que no van a cambiar nada. Vinieron con una lista.
horquilla ~ Mucha suerte a los nuevos de {equipo} ~ Un consejo gratis: antes de cambiar el color del auto, pregúntenle a la gente.`, true),
  'fin.stake': N(0.2, 'plata', `
balance ~ {socio} compra el {parte} % de {equipo} ~ La operación se cerró en {monto}. {dueno} conserva el control y suma alguien más a quien rendirle cuentas.
previa ~ {equipo} suma un socio minoritario ~ {socio} se queda con el {parte} % del equipo. El traspaso fue informado a la FIA y la conducción no cambia.
vespertino ~ Hay una silla nueva en la mesa de {equipo} ~ La ocupa {socio}, que puso {monto} por el {parte} %. En la fábrica preguntan si alcanza para una máquina nueva.
tercera ~ Cuánto vale hoy {equipo} ~ Si el {parte} % costó {monto}, la cuenta es fácil. Hace unos años no la hacía nadie.
row ~ {equipo} vendió un pedazo ~ El {parte} %, para {socio}. Lo que manda sigue siendo de {dueno}.`, true),
  'fin.prize': N(0.2, 'plata', `
balance ~ {equipo} cobró {monto} en premios ~ Es lo que corresponde al puesto {pos} de constructores. Se reparte en cuotas y se gasta de una vez.
previa ~ {equipo} recibirá {monto} por su {pos}.º puesto ~ El dato surge del reparto de premios de la temporada. El pago se realiza en cuotas a lo largo de la temporada siguiente.
tercera ~ Lo que valió cada punto de {equipo} ~ {monto} por terminar {pos}.º. Hagan la división y van a entender por qué se pelean tanto por un décimo puesto.
vespertino ~ El puesto {pos} tiene precio ~ Para {equipo} fueron {monto}. Un lugar más arriba habría sido otra fábrica.
row ~ {equipo} terminó {pos}.º y le pagaron por eso ~ {monto}. Hay trabajos peores.`),
  'fin.owner': N(0.3, 'plata', `
balance ~ Los dueños de {equipo} ponen {monto} ~ El aporte no levanta el tope de gastos. Sirve para obras, sueldos altos y dormir mejor.
previa ~ {equipo} recibe un aporte de {monto} de sus accionistas ~ Los fondos se destinarán a la operación del equipo. El aporte no modifica el límite de gasto permitido por el reglamento.
vespertino ~ Respaldo para {equipo} ~ {monto} de los dueños, en un momento en que hacían falta. Los dueños suelen acordarse de estas cosas.
chicana ~ {monto} y una llamada larga ~ El dinero para {equipo} llegó a la mañana. La lista de lo que esperan a cambio llegó a la tarde.
row ~ {equipo} agradece a sus dueños su infinita generosidad ~ Infinita, o {monto}, lo que se agote primero.`),
  'fin.ownerCut': N(-0.4, 'plata', `
balance ~ Los dueños de {equipo} recortan su aporte en {monto} por año ~ Lo que falte tendrá que salir de patrocinadores o de no gastar. Lo segundo es más rápido.
previa ~ {equipo} recibirá {monto} menos de sus accionistas ~ El ajuste se aplicará de forma anual. El equipo deberá cubrir la diferencia con ingresos propios.
vespertino ~ {equipo} tendrá que arreglarse con menos ~ Son {monto} por año. El directorio lo llamó «una etapa de madurez».
chicana ~ Se cerró un poco la canilla en {equipo} ~ {monto} menos. Los mismos que pedían podios ahora piden comprobantes.
tercera ~ {monto} menos: dónde se va a notar en {equipo} ~ No en el auto actual. En las obras que no se empiezan y en el ingeniero que acepta otra oferta.`),
  'fin.fine': N(-0.3, 'plata', `
previa ~ {equipo}, multado con {monto} ~ El motivo: {causa}. La suma se destina a los programas que administra la FIA.
balance ~ {monto} menos en la caja de {equipo} ~ La multa es por {causa}. No es lo que cuesta, es lo que se podría haber hecho con eso.
vespertino ~ Multa para {equipo} ~ La FIA fijó {monto} por {causa}. El equipo la va a pagar sin discutir, que ya es una forma de decir algo.
row ~ {equipo} contribuye con {monto} al bienestar de la FIA ~ La contribución fue involuntaria y se debe a {causa}.
goma ~ {monto} por {causa} ~ {equipo}, avisame la próxima y te lo hago yo por la mitad.`),
  'fin.layoffs': N(-0.6, 'plata', `
vespertino ~ {equipo} reduce su plantel en {n|persona|personas} ~ Son oficios que no aparecen en la transmisión. En la fábrica fue un día silencioso.
previa ~ {equipo} anunció {n|despido|despidos} ~ El equipo explicó que busca ordenar sus cuentas. Las áreas afectadas no fueron precisadas.
balance ~ Lo que ahorra {equipo} con {n|salida|salidas} ~ Los números mejoran este trimestre. La experiencia perdida se paga más adelante, y en otra columna.
horquilla ~ Un saludo para {n|trabajador|trabajadores} de {equipo} ~ Se quedaron sin trabajo hoy. Ellos también ganaban y perdían los domingos.
tercera ~ Qué se pierde cuando se van {n|persona|personas} ~ Tiempo de fabricación, sobre todo. En {equipo} las piezas van a tardar más en llegar al camión.`),
  // ───────────── Afición y prensa ─────────────
  'fans.euphoria': N(0.6, 'gana', `
horquilla ~ La gente de {equipo} no duerme ~ Llamaron a la radio a las tres de la mañana para cantar. Los dejamos, cómo no los vamos a dejar.
vespertino ~ Hay fiesta alrededor de {equipo} ~ Se agotaron las gorras, aparecieron banderas viejas y en la puerta de la fábrica hay gente sacándose fotos con el cartel.
cordolo ~ {equipo} y su pueblo ~ En las buenas aparecen todos. En las tribunas de {equipo} se notaba, además, quiénes habían estado antes.
balance ~ La euforia también factura ~ Las ventas de {equipo} subieron en pocos días. En el área comercial piden otro resultado así antes de fin de mes.
goma ~ Hinchas de {equipo} aprenden a festejar ~ Hay tutoriales. El paso uno es soltar la calculadora.`),
  'fans.anger': N(-0.5, 'mal', `
vespertino ~ Los hinchas de {equipo} perdieron la paciencia ~ Hubo carteles y silbidos. Pedían explicaciones más que resultados, que es una forma de seguir queriendo.
horquilla ~ Llamó mucha gente de {equipo}, y no para saludar ~ Los escuchamos a todos. Algunos cortaban y volvían a llamar.
cordolo ~ La tribuna de {equipo} habla ~ No insultó a nadie. Se dio vuelta y miró para el otro lado, y se entendió.
chicana ~ Redes en llamas ~ En {equipo} cerraron los comentarios durante dos horas. Cuando los abrieron había más.
goma ~ Hincha de {equipo} busca hobby ~ Ofrece a cambio tres camisetas, una gorra y nueve años de sufrimiento.`),
  'fans.poll': N(0.2, 'neutro', `
previa ~ {piloto}, elegido por el {n} % de los aficionados ~ El piloto de {equipo} figura entre los más votados de la encuesta mensual. La votación se realiza entre usuarios registrados.
vespertino ~ La gente quiere a {pilotoApellido} ~ El {n} % lo puso como su preferido. La popularidad no da puntos, y a {equipo} le vende camisetas.
balance ~ Cuánto vale el {n} % de {pilotoApellido} ~ En la próxima renovación, su representante va a llevar esta encuesta impresa y a color.
horquilla ~ Votaron, y ganó el cariño ~ {pilotoApellido} se llevó el {n} %. Yo también voté, y no pienso decir por quién.
goma ~ {n} % para {pilotoApellido} ~ El resto de los votos fue para «cualquiera menos el que me arruinó la apuesta».
corde ~ {pilotoApellido}, el favorito ~ {n} de cada cien. No hay cronómetro para eso.`),
  'press.quote': N(0, 'neutro', `
previa ~ {jefe}: «{frase}» ~ Lo dijo el jefe de equipo de {equipo} ante la prensa. La declaración fue hecha en la sala de conferencias.
vespertino ~ La frase de {jefe} ~ «{frase}». La respuesta del jefe de {equipo} fue corta, y por eso va a durar.
chicana ~ «{frase}» ~ Habló {jefe}. En otros boxes ya la subrayaron.
horquilla ~ Escuchen lo que dijo {jefe} ~ «{frase}». Así, tal cual, y después pidió agua.
row ~ {jefe} habló y, contra la costumbre, dijo algo ~ «{frase}». En {equipo} el jefe de prensa cerró los ojos un segundo.`),
  'press.contradiction': N(-0.5, 'jefe', `
chicana ~ {jefe} había dicho otra cosa ~ La frase era «{frase}». El archivo es gratis y no se olvida.
vespertino ~ Las palabras de {jefe}, contra los hechos ~ Declaró: «{frase}». Lo que pasó después en {equipo} fue en otra dirección.
horquilla ~ Busquen la grabación ~ {jefe}, textual: «{frase}». Bueno. No.
tercera ~ Lo que se dijo y lo que se hizo en {equipo} ~ «{frase}», prometió {jefe}. Puede haber cambiado el contexto. Falta que alguien lo explique.
row ~ {jefe} se cita a sí mismo, sin querer ~ «{frase}» envejeció como la leche. En {equipo} prefieren mirar hacia adelante.`, true),
  'press.skip': N(-0.3, 'jefe', `
previa ~ {jefe} no asistió a la conferencia de prensa ~ {equipo} no dio explicaciones sobre la ausencia. La asistencia es obligatoria para los convocados y la ausencia puede tener multa.
vespertino ~ Una silla vacía ~ {jefe} volvió a faltar a la rueda de prensa. Cuando el que tiene que hablar no habla, hablan los demás.
chicana ~ El micrófono de {jefe} quedó encendido ~ No había nadie detrás. En {equipo} dicen que fue la agenda.
horquilla ~ Lo esperamos y no vino ~ Teníamos tres preguntas buenas para {jefe}. Las guardamos, que no se vencen.
row ~ {jefe} respondió a todas las preguntas con su ausencia ~ Es una técnica conocida. La FIA suele responderle con una multa a {equipo}.`),
  'press.war': N(-0.2, 'jefe', `
chicana ~ {jefe} y {rival}, a los tirones ~ Empezó con una indirecta y ya nadie se molesta en disimular. Mañana comparten ascensor.
vespertino ~ Cruce entre {equipo} y {rival} ~ Las declaraciones subieron de tono. Los dos equipos se cuidan de nombrar al otro y todo el mundo entiende igual.
horquilla ~ Se dijeron de todo, con mucha educación ~ {jefe} por un lado, {rival} por el otro. Es mejor que una serie.
row ~ {equipo} y {rival} intercambian respetos ~ Los respetos llegaron por medio de periodistas y con destinatario mal disimulado.
tercera ~ Para qué sirve pelearse en público ~ Distrae, presiona a los comisarios y une hacia adentro. {jefe} lo sabe, y en {rival} también.`),
};
