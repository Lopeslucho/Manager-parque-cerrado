/** Lo que escribe la gente debajo de cada nota. Usuarios inventados; las frases que piden una variable ausente se descartan. */
export const USUARIOS = `turbo.del.oeste gomablanda_ curva8 elabuelodelaf1 noti_no_soy boxboxbeto lapiz_y_cronometro martina.frena DRSnunca parrillero23 undercut_emocional la.recta.larga pipo_boxes tuercas.sueltas vuelta53 mate_y_formacion
nico.del.alambrado seba_en_la_tribuna la_colo_de_boxes chicanero ruedatraseraizq noentendinada_f1 clipping_mental sofi.sectormorado kerb_lover elprofe_aero tito.ruedas domingo.temprano safetycarlos lloviznaf1 unodelfondo grilla.y.asado
camila.a.fondo ingeniero_de_sillon p11_otravez el_del_paraguas interlagos.eterno banderaverde_ mecanico_jubilado vero.lapida neutro_en_boxes f1.con.mi.viejo cuatroruedas_y_fe loctite99 ruso.de.quilmes sinfrenos.club paragolpes_no_hay
laura_subvira gonza.sobrevira telemetriando hincha.desde.antes tarjetapaddock_no medio.segundo elmuroescucha dos.paradas agus_en_la_escapatoria pianitos.y.tierra radio.cortada piso_nuevo_vida_nueva trompo.elegante yoloviprimero reglamento_en_mano
julia.vueltarapida cachoslick intermedio.siempre bati_la_visera el.de.la.manta curvaciega abandono_vuelta1 ruta3.a.fondo monoplaza_usado pelado.de.la.goma cero.puntos.club tribuna.sur.f1 ana.con.casco lapmasrapida quien.dijo.box`.split(/\s+/);

const B = (x: string): string[] => x.trim().split('\n').map(l => l.trim()).filter(Boolean);
export const REACCIONES: Record<string, string[]> = {
  gana: B(`
¡Vamos {pilotoApellido} todavía!
Desperté a todo el edificio. No me arrepiento.
Se lo merecía hace rato
¿Alguien tiene la vuelta de honor completa? La cortaron para poner una propaganda
{equipo} haciendo las cosas bien. Guardo captura porque no sé cuánto dura
Mi viejo no dijo nada en toda la carrera y al final aplaudió dos veces. Es lo máximo que lo vi festejar.
El muro hoy, impecable. También hay que decirlo cuando sale bien
Yo dije el viernes que ganaba y me trataron de loco en el grupo
La tranquilidad con la que manejó las últimas diez vueltas no es normal
Que alguien le avise a los del pronóstico
¿Y {segundo}? Dignísimo lo suyo también
Ganó y encima cuidó las gomas, qué envidia`),
  podio: B(`
No lo tenía nadie. NADIE.
Hace años que espero ver a {equipo} ahí arriba
Me emocioné como un tonto con la foto
{pilotoApellido} metió la carrera de su vida
Se nota cuando un podio lo festeja hasta el que barre el box
Bajen un cambio, fue una carrera rara. Pero qué lindo.
Guardá ese champán, por si tarda otro
Había que estar ahí cuando los otros fallaron, y estuvo
Le puse tres pesos a esto y ahora invito yo
Los del canal no sabían ni a quién enfocar`),
  puntos: B(`
Un puntito es un puntito
{equipo} suma y yo respiro
Esto en constructores vale una fortuna, aunque nadie lo comente
Carrerón de {pilotoApellido}, y lo mostraron dos segundos
Así se construye. De a poco y sin gritar.
¿Cuántos puestos ganó en la largada? Porque ahí se me fue el ojo
Me conformo. Hace un mes no me conformaba con esto, me conformaba con menos.
Bien el muro, bien el piloto, bien todos, me voy a dormir la siesta
Los de adelante tienen auto. Estos tienen ganas.
Firmo una así todas las carreras`),
  mal: B(`
Ya ni me enojo, y eso es lo que me preocupa
{equipo} me debe varios domingos
¿Alguien en esa fábrica mira las carreras?
Yo sigo con la camiseta puesta igual
Traduzco el comunicado: no tienen idea
El año que viene. Siempre el año que viene.
A mi hijo le dije que elija otro equipo. No me hizo caso, pobre.
No es mala suerte si pasa todas las semanas
Falta auto. No le busquen más vueltas.
Me levanté a las seis para esto
Cambien algo, lo que sea, aunque sea el color
Y mañana hay que ir a trabajar y aguantar a los del otro equipo`),
  caos: B(`
Necesito una silla y un vaso de agua
Explíquenme quién iba primero en la vuelta 20 porque yo me perdí
La mejor carrera del año, y no entendí ninguna decisión
Safety car, bandera, safety car. Mi abuela pensó que se había roto la tele.
Los comisarios van a dormir ahí adentro
Carreras así una vez cada tanto, por el corazón
Entraron en los puntos equipos que ni sabían el camino
¿Quedó algún alerón sano?
Que no se queje nadie de aburrimiento por un mes
Los mecánicos merecen el lunes libre. Y el martes.`),
  aburrida: B(`
Me dormí en la vuelta 12 y me desperté en la 40. Mismo orden.
Terminé ordenando el placard
Hasta el relator bostezó, lo escuché
Lo mejor fue la propaganda del yogur
No todas pueden ser un carrerón. Pero esta exageró.
Que alguien moje la pista
Con autos más chicos se podía pasar, y no me canso de decirlo
¿Hubo carrera?`),
  boxes: B(`
La rueda trasera derecha. Siempre es la trasera derecha.
Hasta mi gomería es más rápida y te ceban mate
No la pone un mecánico, la pone la presión
Veinte personas para cuatro ruedas y una no salió
Pobre el de la pistola, lo enfocaron como cuarenta veces
En el simulador esa estrategia era perfecta, seguro
Yo lo estaba gritando en casa: ¡ahora, ahora!
Las paradas también se entrenan, {equipo}
Se define por esto un campeonato, acuérdense
Bueno, pero qué lindo cuando sale bien`),
  fia: B(`
El reglamento es clarísimo hasta que hay que aplicarlo
¿Y lo del otro la carrera pasada? ¿Eso no?
Leí el documento entero. Tienen razón los comisarios, lo siento.
Cuarenta minutos para decidir lo que vimos todos
Que publiquen las telemetrías y listo
Me parece justo, y eso que soy hincha
La regla está mal, la sanción está bien. Las dos cosas pueden ser ciertas.
Siempre a los mismos
Los abogados de este deporte ganan más que los pilotos del fondo
Alguien me explica con dibujitos
Si fuera otro equipo no pasaba nada (esto lo dicen los hinchas de todos los equipos)`),
  orden: B(`
Yo no lo dejaba pasar ni loco
El equipo le paga, el equipo decide. Así de feo es.
¿Para qué ponen dos autos si corre uno?
La cara de los ingenieros valía la entrada
Dentro de cinco años lo cuentan riéndose. Hoy no.
{companero} tenía mejor goma, era lógico
Que lo arreglen antes de la próxima largada, por favor
La radio fue una obra de arte
Hoy se rompió algo en {equipo}, y no fue el auto`),
  rotura: B(`
Justo hoy. JUSTO HOY.
Se rompe siempre cuando va bien, nunca cuando va último
¿De qué lado salía el humo? Pregunta un mecánico jubilado
Pobre {pilotoApellido}, no tuvo la culpa de nada
Otra vez lo mismo. Alguien tiene que mirar ese auto con cariño.
La imagen de él sentado en el pasto me partió
Ahora a rezar para que no haya sanción en la grilla
Yo tuve un auto así. También era lindo.
Es la parte que nunca aparece en las propagandas`),
  choque: B(`
Lo importante es que está bien
Lo vi veinte veces y cada vez le doy la razón a otro
Ninguno de los dos iba a levantar. Listo, es eso.
Incidente de carrera y a otra cosa
Se cerró. Punto.
Había lugar, un auto entero
Cuando dijo «estoy bien» por la radio, recién ahí volví a respirar
Los fierros se arreglan
Esa curva se cobra uno todos los años
Los del taller ya están llorando
¿Hacía falta en la vuelta que iban?`),
  plata: B(`
Pensé que estábamos hablando de autos
¿Eso cuenta en el tope? Pregunto en serio
Con esa plata yo le pongo asfalto a mi barrio
Mientras paguen los sueldos de la fábrica, que hagan lo que quieran
A los contadores también habría que darles champán
El dinero no da décimas. Bueno, sí da.
Me preocupa más la gente que trabaja ahí que el auto
¿Y esto en qué se va a notar en la pista?
Otra marca que no sé qué vende
Los que saben de números, ¿es grave o es muy grave?`),
  lesion: B(`
Fuerza, {pilotoApellido}
Que vuelva cuando esté bien, no cuando haga falta
Suerte también para el que se sube, que no la tiene fácil
Primero la persona, después el piloto
Te esperamos
No hay punto que valga eso
Se van a extrañar esos sábados`),
  pole: B(`
Qué vueltaza, por favor
El último sector no lo puedo explicar
Mañana se larga, hoy se festeja
Vi la cámara de a bordo tres veces. En ninguna se le mueve.
Largar adelante no es ganar, me enseñó la vida
La cara de {segundo} cuando vio el tiempo
Clasificar así con ese auto es de mago
Pongan esa vuelta en un museo
Con el auto que tiene hoy, mañana no lo ven
Yo sigo pensando que faltó un minuto de sesión`),
  qmal: B(`
Mañana toca remar
¿Quién lo mandó a la pista en ese momento?
El tráfico en la última vuelta es una lotería y nosotros nunca compramos
Prefiero que falle el sábado y no el domingo. Miento, prefiero que no falle.
Con goma nueva mañana capaz que sorprende
Apagué la tele antes de la segunda parte
Hay carrera. Larga, pero hay.
No se puede perder la clasificación por no saber contar dos minutos`),
  duelo: B(`
Mismo auto, distinto idioma
Los domingos se empareja, no se apuren
A ver los datos con la misma nafta y el mismo motor
{companero} lo sabe mejor que nadie, no hace falta echarle más leña
Son décimas que se pagan en la renovación
Me gusta que se peleen, eso empuja al equipo
Cada pista es un mundo. En la próxima capaz se da vuelta.`),
  joven: B(`
Yo lo vi correr en la F3 y lo dije. No tengo pruebas, pero lo dije.
No lo quemen, por favor
Con esa edad yo no sabía estacionar
Qué manera de no ponerse nervioso
Ojalá le den tiempo. No le van a dar tiempo.
Hay futuro, señores
Falta mucho, y qué lindo que falte
A este me lo guardo en favoritos
Las categorías chicas son lo mejor del fin de semana, no me discutan
La cara de la gente en la tribuna cuando pasó`),
  neutro: B(`
Interesante
Guardo para leerlo con el mate
¿Falta mucho para la próxima carrera?
Buen dato, no lo tenía
Primera vez que un título dice lo mismo que la nota
Vine por el título y me quedé por los comentarios
El viernes no significa nada y lo miro igual
Que sea lo que tenga que ser, pero que sea temprano
Me lo contó mi cuñado antes, y eso que no mira F1
¿Alguien hace un resumen del resumen?
Necesito que empiece ya
Todos opinando y nadie leyó la nota`),
  titulo: B(`
¡Campeones! Escribo temblando y con faltas de ortografía
Lo vi con mi hermano por teléfono, cada uno en su casa, gritando lo mismo
Un año entero para esta media hora
Se terminó, se terminó, se terminó
Felicitaciones hasta de los que somos de otro equipo
Nadie sabe lo que costó. Bueno, ellos sí.
Mañana no trabajo. Lo sabe mi jefe, que tampoco trabaja.
El mejor del año. No el mejor auto: el mejor.
Saquen la foto y cuélguenla en la cocina
Pensar que en la tercera fecha lo daban por muerto`),
  pelea: B(`
No quiero que se termine nunca este campeonato
Quiero que se termine ya, no aguanto más
Hice las cuentas en una servilleta y me dio empate
El que tenga un domingo malo, pierde
Mi psicólogo me preguntó por qué hablo tanto de puntos
A esta altura gana el que duerme
Que se defina en la pista y no en un escritorio, es lo único que pido
{rivalPiloto} no está terminado, ojo
Ya avisé en casa que ese domingo no existo
Por fin un año en que hay que mirar todas`),
  tecnica: B(`
No entendí nada y quiero saber más
¿Eso cuánto es en segundos?
El túnel dice una cosa, el asfalto dice otra. Historia de siempre.
Yo a simple vista lo veo igual
Paciencia, las piezas nuevas tardan en entenderse
Si anda, en un mes lo tienen todos
A mí mostrame el cronómetro
Me encanta esta parte del deporte y no se lo puedo contar a nadie
Mirá el borde de abajo, ahí está la diferencia
Que alguien le ponga flechitas a la foto
Una pieza no arregla un auto. Dos tampoco. Pero por algo se empieza.
Cuarenta personas trabajando para que nosotros digamos «parece igual»
Mañana la copia media grilla con otro color
Quiero creer
En la foto está hermosa. En la pista vemos.
¿Y la versión vieja la venden? Tengo una pared libre
Que la prueben los dos autos y después hablamos
Mi teoría es que esto lo pensaron para el año que viene
Que no se rompa el viernes, es todo lo que pido
Leí tres veces la palabra «vórtice» y sigo igual
A {equipo} le tengo paciencia, pero que sea la última`),
  lanzamiento: B(`
¡Qué lindo es, por favor!
Muestren el piso, cobardes
El año pasado también era lindo
Le falta color
Ya lo tengo de fondo de pantalla
Eso es una maqueta, el de verdad está en la fábrica
Este año sí. No me pregunten por qué, pero sí.
Los laterales me dan miedo
¿Y anda?`),
  fichaje: B(`
Esto me lo esperaba tanto como la lluvia en el desierto
Buen negocio para los dos, creo
Cambia de equipo y yo no sé qué hacer con la camiseta
Hasta que no lo vea con el buzo puesto, no lo creo
¿Y quién ocupa el lugar que deja?
El simulador va a echar humo
Firmaron. Ahora a dejar de hablar y a correr
Pagaría por ver la primera reunión
Que le vaya bien, salvo contra nosotros
Le tengo fe, no sé por qué pero le tengo fe`),
  despedida: B(`
Gracias por tanto
Me acompañó media vida y no lo sabe
Que el último aplauso sea de pie
Uno crece y se le van retirando los pilotos. Qué cosa.
Se va por la puerta grande
Mi hija tiene ese nombre en la gorra. Ahora hay que explicarle.
Lo voy a extrañar hasta cuando ganaba y me daba bronca
Hoy no importa de qué equipo es cada uno`),
  personal: B(`
Nadie habla de ellos y son los que hacen el auto
El fichaje más importante del mes y va a tener cuatro comentarios
Meses de licencia mirando el techo, qué trabajo
A ver si ahora aparecen esas décimas
No lo conocía y ya leí tres notas
Los planos se quedan, las ideas se van
Suerte en la nueva oficina
Esto se va a notar en el auto del año que viene, no en este`),
  jefe: B(`
Los jefes duran menos que las gomas blandas
Ojalá la próxima vez hable menos y pare a tiempo
A mí me gusta cómo trabaja, qué quieren que les diga
Cambian al de arriba y el auto sigue doblando igual
La silla más incómoda del mundo
Que alguien le baje el volumen a esa pelea
Con ese presupuesto cualquiera. Bueno, cualquiera no.
Dijo lo que pensaba. Ya es raro.
Los dueños también tendrían que dar la cara
Se vienen semanas movidas en {equipo}`),
  rumor: B(`
Fuente: confía
Lo mismo dijeron el año pasado de otro
Cuando el río suena, a veces es el lavarropas
Me encantan los rumores, no me los saquen
Ya hice la gorra
El representante escribió esta nota, no me convencen de otra cosa
Si es mentira, qué bien contada
En dos semanas lo desmienten y en tres lo confirman
Mi primo conoce a alguien que conoce a alguien. Es cierto.
¿Podemos tener un miércoles tranquilo?
Lo creo a medias. La mitad que me conviene.`),
};
/** nombres que usan otras partes del juego */
export const ANIMO_ALIAS: Record<string, string> = { win: 'gana', podium: 'podio', points: 'puntos', bad: 'mal', anger: 'mal', euphoria: 'gana', chaos: 'caos', dull: 'aburrida', rumor: 'rumor', title: 'titulo', neutral: 'neutro', crash: 'choque', money: 'plata', tech: 'tecnica' };
