/** Piezas, autos nuevos, instalaciones y motores. `pieza` trae artículo; `pl` vale 1 si es plural (lo pone index.ts). */
import { N, type Banco } from './_kit';

export const TECNICA: Banco = {
  'tech.upgrade.announce': N(0.3, 'tecnica', `
carga ~ {equipo} cambia {pieza} en {lugar} ~ El auto llega con una versión nueva de {pieza}. Recién con dos o tres tandas largas se va a saber si lo que daba el túnel aparece en el asfalto.
previa ~ {equipo} estrena {pieza} en {lugar} ~ El equipo informó la novedad en la lista de cambios que se entrega a la FIA antes de la actividad. Los rivales también tendrán acceso a ese documento.
tercera ~ Qué mirar el viernes en el auto de {equipo} ~ Viene con novedades en {pieza}. Si en la primera hora los dos autos salen con especificaciones distintas, es que todavía están comparando.
vespertino ~ Novedades en el camión de {equipo} ~ El equipo trajo a {lugar} una evolución de {pieza}. Son meses de trabajo que se juzgan en una tarde.
kurven ~ {equipo} pone a prueba {pieza} ~ Los sensores van a ocupar medio auto durante la primera práctica de {lugar}. Después llega la parte difícil, que es creerles.
chicana ~ Biombos en el box de {equipo} ~ En {lugar} taparon el auto cada vez que pasaba un fotógrafo. Tanta timidez tiene que ver con {pieza}.`),
  'tech.upgrade.works': N(0.5, 'tecnica', `
carga ~ Los números cierran en {equipo} ~ Lo que se midió en {lugar} coincide con lo que prometía el túnel. El cambio en {pieza} se queda en el auto.
tercera ~ Dónde gana {equipo} con la evolución ~ El auto cambió {pieza} y en {lugar} se notó en la tanda larga más que en la vuelta rápida. Es la clase de mejora que rinde los domingos.
previa ~ {equipo} confirma su última evolución ~ El equipo se mostró conforme con el rendimiento de {pieza} en {lugar} y mantendrá la especificación. Los próximos cambios partirán de esa base.
vespertino ~ {equipo} acertó ~ No todas las piezas que salen de una fábrica mejoran un auto. La que {equipo} llevó a {lugar} lo hizo.
kurven ~ Túnel y pista, de acuerdo ~ Para {equipo} es casi tan valioso como las décimas: si las herramientas dicen la verdad sobre {pieza}, la próxima evolución también va a servir.
horquilla ~ En {equipo} andan con otra cara ~ Pregunté por {pieza} y me contestaron con una sonrisa y nada más. En {lugar} eso alcanza como respuesta.`),
  'tech.upgrade.fails': N(-0.4, 'tecnica', `
carga ~ {equipo} busca lo que se perdió entre el túnel y {lugar} ~ La novedad en {pieza} no dio lo previsto. Van a comparar versiones hasta entender en qué momento el aire hizo otra cosa.
tercera ~ La mejora de {equipo} que no aparece en los tiempos ~ Cambiaron {pieza} y en {lugar} el auto quedó donde estaba. Volver atrás también cuesta: una práctica entera, para empezar.
previa ~ {equipo} admite que su evolución no rindió lo esperado ~ El equipo analizará los datos de {pieza} recogidos en {lugar}. No se descarta volver a la versión anterior en la próxima fecha.
vespertino ~ Preguntas en {equipo} ~ La pieza nueva no trajo tiempo y el gasto ya está hecho. Con el tope vigente, cada intento fallido ocupa el lugar de otro.
chicana ~ Alguien está desatornillando en {equipo} ~ La evolución de {pieza} vino a {lugar} con mucha fe y se volvería a la fábrica en una caja sin etiqueta.
kurven ~ Cuando el modelo se equivoca ~ {equipo} tiene un problema más grande que {pieza}: no saber todavía por qué el cálculo daba bien.`),
  'tech.analysis': N(0.1, 'tecnica', `
carga ~ De cerca: {pieza} de {equipo} ~ Hay un cambio de volumen que a simple vista parece menor y que modifica hacia dónde va el aire sucio de las ruedas. Las fotos las sacamos con teleobjetivo y paciencia.
kurven ~ {equipo} tomó otro camino con {pieza} ~ Donde los demás buscan carga máxima, eligieron una carga que no se vaya cuando el auto se mueve. Los pilotos suelen agradecerlo antes que el cronómetro.
tercera ~ ¿Vale la pena copiar a {equipo}? ~ Miramos {pieza} con calculadora: entre diseño, moldes y túnel, un rival tardaría unas seis semanas en tener algo parecido.
vespertino ~ Lo que {equipo} hizo distinto ~ Los ingenieros de otros equipos se detuvieron más de la cuenta frente a su auto. Miraban {pieza}.
corde ~ {^pieza} de {equipo}, o el gusto por el detalle ~ Hay piezas que se entienden recién cuando el auto dobla. Ésta es una de ésas.`),
  'tech.copy': N(-0.1, 'tecnica', `
carga ~ {equipo} y {rival}, separados al nacer ~ La versión nueva de {pieza} de {equipo} se parece demasiado a la que {rival} ya usaba. El reglamento permite mirar; lo que no permite es pedir los planos.
chicana ~ Parecido razonable ~ {equipo} apareció con {pieza} y en el box de {rival} se rieron, pero poco.
tercera ~ Copiar también es difícil ~ {equipo} tomó una idea de {rival} para {pieza}. La forma se copia en semanas; entender por qué funciona lleva más.
row ~ {rival} se siente halagado, dice, apretando los dientes ~ {equipo} mostró una evolución muy inspirada en la suya. La inspiración tenía hasta los mismos radios.
previa ~ {equipo} presentó una solución similar a la de {rival} ~ La semejanza en {pieza} fue advertida por los equipos rivales. No hay reclamos formales.`),
  'tech.launch': N(0.4, 'lanzamiento', `
vespertino ~ {equipo} mostró el {chasis} ~ El auto de {anio} salió de la oscuridad entre luces y discursos. Lo que importa se verá cuando dé diez vueltas seguidas.
previa ~ {equipo} presentó su auto para {anio} ~ Se trata del {chasis}, con el que el equipo afrontará la temporada. La primera salida a pista servirá para comprobar los sistemas.
carga ~ {chasis}: lo que se ve y lo que falta ~ Las fotos oficiales esquivan el piso con mucha elegancia. En el resto hay decisiones claras: laterales más chicos y la suspensión en otro ángulo.
horquilla ~ Ya tiene nombre y ya queremos escucharlo ~ {equipo} presentó el {chasis}. Lindo es, y en febrero son todos lindos.
row ~ {equipo} revela un auto que probablemente no sea su auto ~ El {chasis} brilló en el escenario. La versión que va a correr sigue tapada con una lona a cincuenta metros.
corde ~ El {chasis} se deja mirar ~ Un auto nuevo es una promesa con ruedas. {equipo} hizo la suya para {anio}.`),
  'tech.nextYear': N(-0.1, 'tecnica', `
tercera ~ {equipo} ya trabaja para {anio} ~ El auto actual casi no va a recibir piezas. Con las horas de túnel contadas, cada hora de hoy es una que falta mañana.
carga ~ Se apagan las luces para el auto actual de {equipo} ~ La mayor parte del equipo de diseño pasó al proyecto {anio}. Lo que quede por estrenar ya estaba dibujado.
vespertino ~ {equipo} mira al año que viene ~ Es una decisión que nadie anuncia y que se nota en los camiones, que llegan con menos cajas. El objetivo es {anio}.
balance ~ Cuánto apuesta {equipo} a {anio} ~ Resignar puestos ahora cuesta premios. Llegar tarde al auto nuevo cuesta más.
row ~ {equipo} se despide de su auto con cariño y sin repuestos ~ Lo que queda del calendario será una larga prueba para {anio}. Los pilotos se enteraron, suponemos.`),
  'tech.facility': N(0.3, 'plata', `
balance ~ {equipo} invierte en {instalacion} ~ Es gasto de capital, con tope propio. Se paga hoy y rinde dentro de dos o tres autos.
previa ~ {equipo} amplía su fábrica ~ La obra corresponde a {instalacion}, según informó el equipo. La inversión en infraestructura tiene un límite propio, separado del presupuesto operativo.
carga ~ Para qué sirve lo que está construyendo {equipo} ~ Mejorar {instalacion} no hace más rápido al auto actual. Hace menos equivocados a los próximos.
vespertino ~ Hay grúas en la fábrica de {equipo} ~ Los vecinos preguntaron y la respuesta fue {instalacion}. Hay equipos que construyen cuando ganan; otros, para volver a ganar.
kurven ~ Ladrillos antes que alerones ~ {equipo} eligió poner dinero en {instalacion}. El beneficio no va a salir en ninguna tabla de tiempos de este año.`),
  'tech.directive': N(-0.2, 'fia', `
previa ~ La FIA emitió una directiva técnica sobre {pieza} ~ La aclaración alcanza a todos los equipos y obliga a {equipo} a revisar su diseño. Las directivas no modifican el reglamento: aclaran cómo se interpreta.
carga ~ Una directiva que apunta a {pieza} ~ El texto no nombra a nadie. En el paddock coinciden en que {equipo} es quien más tiene que cambiar.
tercera ~ Cuánto puede perder {equipo} con la directiva ~ Rehacer {pieza} lleva semanas y consume presupuesto. El tiempo por vuelta es la parte más fácil de recuperar.
vespertino ~ La FIA fijó un límite ~ Una página y media alcanzó para cambiarle el mes a {equipo}. El tema es {pieza}.
row ~ Llegó una carta de la FIA y nadie quiere abrirla ~ Trata sobre {pieza}. En {equipo} la leyeron tres veces, la última con un abogado.`),
  'tech.pu.upgrade': N(0.3, 'tecnica', `
kurven ~ {motorista} trae una nueva especificación ~ Más rendimiento de la parte eléctrica y una combustión revisada. Los equipos clientes la reciben al mismo tiempo que el oficial, como manda el reglamento.
previa ~ {motorista} actualiza su unidad de potencia ~ La nueva versión estará disponible para los equipos que usan sus motores. El reglamento sólo admite mejoras en los plazos y con las condiciones que fija la FIA.
carga ~ Qué cambia en el motor de {motorista} ~ Desde afuera, nada. Adentro, lo suficiente para que haya que rehacer los mapas de energía de cada circuito.
tercera ~ Lo que valen unos caballos más de {motorista} ~ En pistas de recta larga puede ser una décima. En las otras, poder usar menos alerón y llegar igual.
vespertino ~ {motorista} mueve sus fichas ~ El motor nuevo llega con promesas y con kilometraje de banco. Falta el de verdad.`),
  'tech.pu.deal': N(0.3, 'plata', `
previa ~ {equipo} usará motores {motorista} desde {anio} ~ El acuerdo fue confirmado por ambas partes. El cambio obliga a rediseñar la parte trasera del chasis y la refrigeración.
kurven ~ {motorista} suma a {equipo} ~ Un cliente más significa más kilómetros y más datos. También más motores para fabricar antes de {anio}.
vespertino ~ {equipo} cambia de motor ~ Desde {anio} llevará unidades {motorista}. En la fábrica hay que rediseñar todo lo que va detrás del piloto.
balance ~ Lo que hay detrás del pase de {equipo} a {motorista} ~ El reglamento pone precio máximo a los motores para clientes. Lo que se negocia es lo demás: caja, soporte y prioridad cuando algo se rompe.
carga ~ Un motor nuevo mueve medio auto ~ Refrigeración, caja, reparto de peso: {equipo} tiene hasta {anio} para acomodar todo alrededor de la unidad {motorista}.`),
  'tech.pu.failures': N(-0.4, 'rotura', `
previa ~ {motorista} acumula {n|rotura|roturas} de motor en la temporada ~ El fabricante investiga las causas junto a sus equipos. Cada piloto que excede el cupo de elementos recibe una penalización en la grilla.
kurven ~ {motorista} tiene un problema que ya no es casualidad ~ Van {n|caso|casos}. Mientras aparece la solución, los equipos van a correr con mapas más conservadores.
tercera ~ La cuenta de motores que preocupa a los clientes de {motorista} ~ Con {n|rotura|roturas}, alguno va a pagar sanción en la grilla antes de fin de año.
horquilla ~ Otro humito, otro motor {motorista} ~ Llevamos {n} en el año. A esta altura, en el box ya saben dónde está el matafuego sin mirar.
vespertino ~ {motorista}, en deuda ~ {n|rotura|roturas} en una temporada son muchas para una marca que vende confiabilidad.`),
  'tech.pu.own': N(0.4, 'tecnica', `
balance ~ {equipo} va a construir su propio motor ~ El plan apunta a {anio}. Es la inversión más grande que puede hacer un equipo y la que más tarda en devolver algo.
previa ~ {equipo} anuncia un proyecto de unidad de potencia propia ~ El objetivo es utilizarla desde {anio}. Un desarrollo de ese tipo lleva varios años y requiere un banco de pruebas propio.
kurven ~ El camino más largo ~ {equipo} quiere motor propio en {anio}. Hacen falta bancos de prueba, varios cientos de personas y aceptar que los primeros van a romperse.
vespertino ~ {equipo} no quiere depender de nadie ~ Hacer un motor es otra empresa adentro de la empresa. El plazo es {anio}.
carga ~ La ventaja de dibujar el auto y el motor en la misma oficina ~ {equipo} la quiere tener en {anio}. Hasta entonces hay que comprar uno y hacer otro.`),
  'tech.weight': N(-0.2, 'tecnica', `
carga ~ Al auto de {equipo} le sobran {n|kilo|kilos} ~ Cada diez kilos cuestan alrededor de tres décimas por vuelta. Van a empezar por la pintura, como todos.
tercera ~ {n|kilo|kilos} de más: la cuenta de {equipo} ~ Parte de la diferencia con los de adelante no es aerodinámica, es balanza.
previa ~ {equipo} trabaja para bajar el peso de su auto ~ El exceso estimado es de {n|kilo|kilos} sobre el mínimo reglamentario. Diez kilos de más representan cerca de tres décimas por vuelta en un circuito medio.
goma ~ {equipo}, a dieta ~ Tiene que bajar {n|kilo|kilos}. Le sacaron pintura, soportes y el imán de la heladera.
kurven ~ Fibra más fina, noches más largas ~ {equipo} rehace piezas que ya funcionaban para sacar {n|kilo|kilos}. Es trabajo que no luce y rinde en todas las pistas.`),
  'tech.spares': N(-0.3, 'tecnica', `
previa ~ {equipo}, con pocos repuestos ~ El equipo no dispone de unidades suficientes para reemplazar {pieza} en caso de un nuevo golpe. La fábrica aceleró la producción para cubrir la próxima fecha.
carga ~ Queda una y hay que cuidarla ~ En {equipo} cuentan las cajas del camión: si se rompe {pieza}, el auto vuelve a la especificación anterior.
vespertino ~ {equipo} corre con lo justo ~ Los golpes y los plazos de fabricación dejaron al equipo sin respaldo para {pieza}.
horquilla ~ Con cuidadito, por favor ~ Es lo que les pidieron a los pilotos de {equipo}. No hay más repuestos de {pieza} y la fábrica no llega.
tercera ~ Lo que cambia cuando no hay repuesto ~ {equipo} va a arriesgar menos en las prácticas. No se hace una tanda al límite si {pieza} es lo último que queda en el estante.`),
};
