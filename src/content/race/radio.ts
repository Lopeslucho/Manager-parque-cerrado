/** Ingeniero y piloto: lo que se dicen cuando le pasa algo a uno de tus autos. Frases de radio: cortas, con el dato adelante. */
import { D, I, type BancoCarrera } from './_kit';

export const RADIO: BancoCarrera = {
  // ───────────── boxes ─────────────
  'radio.box': I('box pone porSC porLluvia porSeca porGoma porCubrir porGanar porPinchado porDanos', `
    {q}, a boxes, a boxes. Ponemos {goma}, {porque}.
    A boxes, a boxes, {q}. Ponemos {goma}, {porque}.
    {q}, esta vuelta a boxes, a boxes. Ponemos {goma}, {porque}.
    {q}, a boxes, a boxes. Ponemos {goma}.
    A boxes, a boxes. Ponemos {goma}, {porque}. Cuidado con la línea.
    A boxes, a boxes. Ponemos {goma}. Clavá la frenada en el cajón, {q}.
    plan ~ {q}, a boxes, a boxes. Ponemos {goma}, según el plan.
    mojado ~ {q}, a boxes, a boxes. Ponemos {goma}. Ojo, la entrada está mojada.
    pierna ~ {q}, a boxes, a boxes. Ponemos {goma} y con eso llegamos al final.
    san ~ {q}, a boxes, a boxes. Ponemos {goma}. Primero se cumplen los {san} segundos.
  `),
  'radio.box.thisLap': I('boxEsta pone', `
    Entrás en esta vuelta. Ponemos {goma}.
    Entrás en esta vuelta, {q}. Ponemos {goma}.
    Entrás en esta vuelta. Ponemos {goma}. Dame todo hasta la línea.
    Entrás en esta vuelta. Ponemos {goma}. No dejes nada en la entrada.
    Entrás en esta vuelta. Ponemos {goma}, todo listo en el cajón.
    ad ~ Entrás en esta vuelta. Ponemos {goma}. {ad} sigue afuera.
  `),
  pitStop: I('paradaBien paradaMal', `
    {q} para en {t} s y pone {goma}.
    {q} para en {t} s y pone {goma}. Limpio, sin apuros.
    rapida ~ {q} para en {t} s y pone {goma}. ¡Paradón de los muchachos!
    rapida ~ {q} para en {t} s y pone {goma}. No se puede hacer mucho mejor.
    rapida ~ {q} para en {t} s y pone {goma}. Excelente el equipo.
    normal ~ {q} para en {t} s y pone {goma}. Buena parada.
    normal ~ {q} para en {t} s y pone {goma}. En tiempo.
    lenta ~ {q} para en {t} s y pone {goma}. Nos costó, hay que recuperarlo.
    lenta ~ {q} para en {t} s y pone {goma}. Demasiado lento. Lo revisamos después.
    mejorEq ~ {q} para en {t} s y pone {goma}. La mejor nuestra de hoy.
    ala ~ {q} para en {t} s y pone {goma}, con trompa nueva.
  `),
  pitError: I('paradaMal', `
    Problema en la parada de {q}: {lost} s perdidos.
    Problema en la parada: {lost} s. Es culpa nuestra, {q}. Seguí con lo tuyo.
    Problema en la parada, {q}. Se fueron {lost} s. Hay que recuperarlos en pista.
    Problema en la parada de {q}. {lost} s de más en el cajón.
    lost>=6 ~ Problema en la parada, {q}. Perdimos {lost} s. Perdón, te la complicamos.
    lost<3 ~ Problema en la parada, {q}: {lost} s. Se puede remontar.
  `),
  pitOut: I('pos dale', `
    Saliste {pos}.º. ¡Dale!
    Saliste {pos}.º. A fondo hasta que la goma tome temperatura.
    Saliste {pos}.º. Goma nueva: aprovechala ya.
    Saliste {pos}.º. Ojo con la línea blanca.
    libreAd ~ Saliste {pos}.º y con pista libre. ¡Dale!
    ad ~ Saliste {pos}.º. Adelante, {ad}.
    adPara ~ Saliste {pos}.º. {ad} todavía tiene que parar.
    at ~ Saliste {pos}.º, justo delante de {at}. Cuidate en la primera frenada.
    adComp ~ Saliste {pos}.º, detrás de {ad}. Es tu compañero.
    fria ~ Saliste {pos}.º. Goma dura: dale una vuelta para que entre.
    mojado ~ Saliste {pos}.º. La pista está mojada, tranquilo hasta que agarre.
    sinPara ~ Saliste {pos}.º. No paramos más: esta goma va hasta el final.
  `),
  'radio.heard.box': I('rivalBox', `
    Escuchamos que {el} entra a boxes.
    Escuchamos que llaman a boxes a {el}. Puede ser un amague.
    Escuchamos que {el} va a boxes. Vamos viendo.
    Escuchamos que a {el} lo mandan a boxes. Lo confirmamos cuando entre.
    Escuchamos que {el} entra a boxes. No te dejes llevar todavía.
    dEl ~ Escuchamos que {el} entra a boxes. Está a {dEl} s.
  `),
  'radio.sc.stay': I('seguiPista', `
    {q}, seguí en pista. No nos conviene parar.
    {q}, seguí en pista. No nos conviene parar: valen más los puestos.
    {q}, seguí en pista. No nos conviene parar con esta goma.
    Nos quedamos afuera. {q}, seguí en pista. No nos conviene parar.
  `),
  // ───────────── órdenes ─────────────
  'radio.order.refused': D('noDejo', `
    No lo voy a dejar pasar.
    No lo voy a dejar pasar. Que lo gane en la pista.
    No. Que me pase en la pista.
    No lo voy a dejar pasar, vengo cuidando la goma para esto.
    pos<=3 ~ No lo voy a dejar pasar. Estoy peleando el podio.
    pos<=10 ~ No lo voy a dejar pasar. Estos puntos son míos.
    final ~ No lo voy a dejar pasar. No a esta altura.
  `),
  'radio.order.obeyed': D('dejoPasar', `
    Bueno, lo dejo pasar.
    Bueno, lo dejo pasar. Después lo hablamos.
    Bueno, lo dejo pasar en la recta. Avisale.
    Bueno, lo dejo pasar. Pero si no se escapa, quiero el puesto de vuelta.
    Entendido. Lo dejo pasar.
    Entendido. Lo dejo pasar, por el equipo.
  `),
  'radio.order.hold': I('mantengan', `
    Mantengan posiciones.
    Mantengan posiciones. Los dos autos a casa.
    Mantengan posiciones y cuiden la goma.
    Mantengan posiciones. Nada de riesgos entre ustedes.
    final ~ Mantengan posiciones hasta la bandera.
  `),
  'radio.order.free': I('peleen', `
    Pueden pelear. Déjense lugar.
    Pueden pelear, pero limpio. Déjense lugar.
    Pueden pelear. Los dos autos tienen que llegar.
    Pueden pelear. El que esté más rápido, que pase.
  `),
  'radio.oppose': I('contrario', `
    Hacemos lo contrario que {o}.
    Hacemos lo contrario que {o}. Si para, seguimos; si sigue, paramos.
    Hacemos lo contrario que {o}. Prestá atención a la radio.
  `),
  'radio.oppose.stay': I('seguiPista', `
    {o} paró. Seguimos en pista.
    {o} paró. Seguimos en pista y aprovechamos el aire limpio.
    {o} paró. Seguimos en pista, como hablamos.
  `),
  'radio.oppose.box': I('contrario', `
    {o} sigue. Entramos nosotros.
    {o} sigue. Entramos nosotros, vamos por adentro.
    {o} sigue. Entramos nosotros y buscamos goma fresca.
  `),
  'radio.dummy': I('amague', `
    Todos a la calle de boxes. Que nos vean.
    Todos a la calle de boxes, con las gomas en la mano. Que nos vean.
    Todos a la calle de boxes. Y que se crean que paramos.
  `),
  // ───────────── errores y golpes ─────────────
  lockup: D('bloqueo', `
    Bloqueé. Perdón.
    Bloqueé. Va a vibrar un poco.
    Bloqueé adelante. Se me fue la frenada.
    Bloqueé. Fue error mío.
    Bloqueé, perdí un par de décimas.
    curva ~ Bloqueé en {curva}. Perdón.
    curva ~ Bloqueé en {curva}. ¿Cómo ven la goma?
    edadQ>=15 ~ Bloqueé. Esta goma ya no perdona.
    edadQ<=2 ~ Bloqueé. Todavía está fría la goma.
    mojado ~ Bloqueé. Está muy resbaloso.
    atacando ~ Bloqueé. Quise llegar a {ad} y me pasé.
    defiende ~ Bloqueé. Me la jugué por no dejar pasar a {at}.
    repite ~ Bloqueé de nuevo. Quizás haya que mover el reparto de frenos.
  `),
  puncture: D('pinchazo', `
    ¡Tengo una goma pinchada!
    ¡Tengo una goma pinchada! Voy a boxes.
    ¡Tengo una goma pinchada! Se me va el auto.
    ¡Tengo una goma pinchada! ¿Llego a boxes?
    final ~ ¡Tengo una goma pinchada! ¡Justo ahora, no!
  `),
  damage: I('danoAla danoPiso', `
    ala ~ Hay daño en el alerón delantero de {q}.
    ala ~ Hay daño en el alerón delantero, {q}. Fijate cómo dobla.
    ala ~ Hay daño en el alerón delantero. Estamos viendo cuánto perdemos.
    ala2 ~ Hay daño en el alerón delantero, {q}, y es grande. Lo vamos a tener que cambiar.
    !ala ~ {q} tiene daños en el piso.
    !ala ~ {q}, tenés daños en el piso. Estamos mirando cuánta carga falta.
    !ala ~ Vemos daños en el piso, {q}. Nada que se pueda arreglar en boxes.
    piso2 ~ {q}, tenés daños en el piso y se nota en los datos.
  `),
  mechanical: D('falla', `
    Algo anda mal. Parece {causa}.
    Algo anda mal, no me responde. Parece {causa}.
    c_engine ~ Algo anda mal con el motor. ¡No empuja!
    c_engine ~ Algo anda mal. Escucho un ruido feo atrás.
    c_turbo ~ Algo anda mal. Se cayó la presión del turbo.
    c_turbo ~ Algo anda mal con el turbo. No sopla.
    c_battery ~ Algo anda mal. La batería no entrega nada.
    c_battery ~ Algo anda mal: no tengo nada de eléctrico.
    c_mguk ~ Algo anda mal. El motor eléctrico no entra.
    c_electrical ~ Algo anda mal. Se me apagó el volante.
    c_electrical ~ Algo anda mal, se corta la electricidad.
    c_waterLeak ~ Algo anda mal. Se dispararon las temperaturas de agua.
    c_gearbox ~ Algo anda mal con la caja. No me entran los cambios.
    c_gearbox ~ Algo anda mal. Perdí la caja.
    c_hydraulics ~ Algo anda mal. La dirección se puso durísima.
    c_hydraulics ~ Algo anda mal: se fue la hidráulica.
    c_brakes ~ Algo anda mal con los frenos. El pedal se va al fondo.
    c_brakes ~ Algo anda mal. No tengo frenos.
    c_suspension ~ Algo anda mal. Siento algo suelto en la suspensión.
    c_overheating ~ Algo anda mal. Tengo todas las alarmas de temperatura.
    c_fuel ~ Algo anda mal, se corta. ¿Hay nafta?
  `),
  'start.turboLag': D('ahogado', `
    Se me ahogó en la largada.
    Se me ahogó en la largada. No tenía turbo.
    Se me ahogó en la largada, me pasaron todos.
    Se me ahogó en la largada. Hay que revisar el procedimiento.
    Se me ahogó en la largada. Solté bien, pero no empujó.
  `),
  // ───────────── gomas y batería ─────────────
  tyresCritical: D('gomaFin', `
    Las gomas se terminaron. No puedo más.
    Las gomas se terminaron. Cada vuelta es peor.
    Las gomas están al límite, no frenan ni doblan.
    No me queda goma. Decidan algo.
    Las gomas están al límite. Un par de vueltas y me voy afuera.
    at ~ Las gomas se terminaron. A {at} no lo aguanto así.
    final ~ Las gomas se terminaron, pero queda poco. Lo llevo como pueda.
  `),
  tyresGood: D('gomaBien', `
    Las gomas están bien, puedo apurar.
    Las gomas están bien, puedo apurar cuando quieran.
    Tengo goma, puedo apurar.
    Las gomas están bien. Si hay que ir más rápido, puedo apurar.
    edadQ>=12 ~ {edadQ} vueltas y las gomas están bien: puedo apurar.
    ad ~ Las gomas están bien, puedo apurar. ¿Vamos por {ad}?
  `),
  graining: D('virutas', `
    Se me están haciendo virutas adelante.
    Tengo virutas en las de adelante. No dobla.
    Virutas adelante. Voy a tener que limpiarlas.
    Se están haciendo virutas adelante. Necesito un par de vueltas más tranquilo.
    Siento virutas en las delanteras, se va de trompa.
  `),
  batteryLow: I('bateria', `
    Batería baja. Recargá esta vuelta.
    Batería baja, {q}. Levantá antes de frenar y recargá.
    Batería baja. Te quedaste sin despliegue para la recta.
    at ~ Batería baja, y {at} está cerca. Recargá en las lentas.
    ad ~ Batería baja. Recargá ahora y después volvemos sobre {ad}.
  `),
  // ───────────── clasificación ─────────────
  'quali.stayIn': I('alcanza', `
    Con lo que tiene {q}, alcanza. Guardamos el juego.
    Con lo que tiene {q}, alcanza. Un juego nuevo más para después.
    Con el tiempo de {q}, alcanza. Guardamos las gomas.
    holgado ~ Con lo que tiene {q}, alcanza. Guardamos el juego: hay {margen} s de aire.
  `),
  'radio.quali.goNow': I('salirYa', `
    noTime ~ {q} no tiene tiempo todavía: hay que salir ya.
    noTime ~ {q} sigue sin tiempo: hay que salir ya.
    !noTime ~ Última salida posible para {q} en {left} segundos.
    !noTime ~ Última salida posible para {q}: {left} segundos y se cierra.
  `),
  lastLap: I('q1', `
    Última vuelta.
    Última vuelta, {q}.
  `),
};

/** Lo que siente el piloto en las prácticas. La primera de cada grupo es la grabada. */
export const DEVOLUCION: BancoCarrera = {
  'fb.vague': D('fb.vague', `
    No sé bien qué decirte. Necesito más vueltas.
    Todavía no lo tengo claro. Dame otra tanda.
    Fueron pocas vueltas para sacar algo en limpio.
    No quiero mandarte para el lado equivocado. Quiero probar más.
    Entre el tráfico y la goma, no llegué a sentir nada claro.
  `),
  'fb.understeer.fast': D('fb.understeer.fast', `
    En las rápidas no dobla: la trompa se va para afuera.
    En las rápidas giro el volante y tarda en contestar.
    Le falta trompa en las curvas rápidas. Tengo que levantar para que entre.
    En las rápidas empuja de adelante. No me deja llevar velocidad.
    En las rápidas espero y espero a que doble. Falta carga adelante.
  `),
  'fb.understeer.slow': D('fb.understeer.slow', `
    En las lentas le cuesta meter la trompa.
    En las lentas no gira. Llego tarde al vértice.
    Subvira en las lentas: si acelero antes, me voy largo.
    En las lentas necesito más volante del que quisiera.
    En las horquillas se abre. Me falta apoyo adelante.
  `),
  'fb.oversteer.fast': D('fb.oversteer.fast', `
    La cola está nerviosa en las rápidas. No me puedo confiar.
    En las rápidas se mueve de atrás. Entro con el freno en la cabeza.
    Atrás se suelta justo cuando apoyo en las rápidas.
    En las rápidas estoy corrigiendo todo el tiempo.
    Le falta apoyo atrás en las rápidas. Así no puedo ir a fondo.
  `),
  'fb.oversteer.exit': D('fb.oversteer.exit', `
    Al salir de las lentas se me va la cola.
    A la salida patina de atrás y tengo que esperar para acelerar.
    Cuando piso el acelerador, se cruza.
    En la salida de las lentas no me puedo apurar: se va de cola.
    Pierdo mucho a la salida. Atrás no agarra.
  `),
  'fb.topspeed.low': D('fb.topspeed.low', `
    Nos falta punta. En la recta me comen.
    En la recta no camina. Mucho alerón, para mí.
    Al final de la recta se queda. Los demás siguen subiendo.
    En curva está bien, pero lo devolvemos todo en la recta.
    Falta velocidad final. Así no vamos a pasar a nadie.
  `),
  'fb.grip.fast.low': D('fb.grip.fast.low', `
    Le falta agarre en las curvas rápidas.
    En las rápidas flota. Necesito más carga.
    En las rápidas se desliza de las cuatro.
    No tengo apoyo en las rápidas. Voy a medio gas donde otros van a fondo.
    Pide alerón en las curvas rápidas.
  `),
  'fb.bounce.straight': D('fb.bounce.straight', `
    Rebota mucho al final de la recta. Me cuesta ver el punto de frenada.
    En la recta golpea contra el piso. Así no se puede.
    Va muy bajo: rebota cuando agarra velocidad.
    Cabecea al final de la recta y llego incómodo a la frenada.
    El piso pega en la recta. Subilo un poco.
  `),
  'fb.floor.high': D('fb.floor.high', `
    El auto está alto, le falta apoyo del piso.
    Lo siento parado en el aire. El piso no trabaja.
    Se puede bajar más: no está tocando en ningún lado.
    Está alto. Falta la carga que tiene que dar el piso.
  `),
  'fb.kerbs.harsh': D('fb.kerbs.harsh', `
    Está muy duro. En los pianos me sacude entero.
    No puedo usar los pianos: rebota y pierde contacto.
    Copia mal los pianos. Tengo que esquivarlos y ahí se va el tiempo.
    En cada piano salta. Aflojale a la suspensión.
    Es una tabla. Los pianos me sacan de la línea.
  `),
  'fb.platform.lazy': D('fb.platform.lazy', `
    Se mueve mucho, tarda en apoyarse.
    En los cambios de dirección llega tarde.
    Rola demasiado. No sé cuándo termina de apoyar.
    Está blando: cuando cambio de lado, espera una eternidad.
    Le falta firmeza. Apoya, duda y recién ahí dobla.
  `),
  'fb.traction.poor': D('fb.traction.poor', `
    No tracciona. Patina cada vez que acelero.
    A la salida patina una rueda y ahí pierdo todo.
    Cuesta poner la potencia en el piso.
    Sale mal de las lentas: mucho giro de rueda, poco empuje.
    Tengo que acelerar de a poquito. Falta tracción.
  `),
  'fb.brakes.frontLock': D('fb.brakes.frontLock', `
    Bloqueo adelante en las frenadas fuertes.
    Si freno donde quiero, bloquea adelante.
    Se me clavan las delanteras. Llevá un poco de freno para atrás.
    En las frenadas largas humean las de adelante.
    Tengo que soltar el freno antes de tiempo para no bloquear adelante.
  `),
  'fb.brakes.rearLock': D('fb.brakes.rearLock', `
    Se me bloquea atrás al frenar.
    Al frenar se mueve de atrás. Me da poca confianza.
    Entro a las curvas medio cruzado: bloquea el eje trasero.
    Freno y la cola se quiere adelantar. Mandá reparto para adelante.
    En las frenadas fuertes atrás se clava.
  `),
  'fb.temps.high': D('fb.temps.high', `
    Está recalentando. Hay que abrir más.
    Las temperaturas suben en cada vuelta. Necesita aire.
    Tuve que levantar para enfriarlo. Abrí la refrigeración.
    Detrás de otro auto se va a cocinar. Abrilo.
  `),
  'fb.cooling.open': D('fb.cooling.open', `
    De temperatura vamos sobrados. Se puede cerrar y ganar punta.
    Está frío. Cerrá un poco y nos llevamos velocidad gratis.
    Sobra refrigeración. Estamos regalando punta.
    Las temperaturas están muy abajo. Hay margen para cerrar.
  `),
  'fb.great': D('fb.great', `
    Está perfecto. No toques nada.
    Así. Dejalo así.
    Hace lo que le pido. Para mí está.
    Hace mucho que no lo sentía tan bien. No lo toquen.
    Si mañana está así, vamos a andar bien.
  `),
  'fb.good': D('fb.good', `
    Está bien, cerca de lo que quiero.
    Muy buen auto. Falta un detalle, nada más.
    Me gusta. Le puedo sacar un poco más con otra tanda.
    Vamos bien. No cambiaría mucho.
    Está cómodo. Queda poco por encontrar.
  `),
  'fb.ok': D('fb.ok', `
    Se puede manejar, pero hay más.
    Es un punto de partida. Falta trabajo.
    No está mal, pero no me da ventaja en ningún lado.
    Se deja llevar. Rápido, todavía no.
    Está a mitad de camino. Sigamos probando.
  `),
};
