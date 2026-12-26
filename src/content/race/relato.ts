/**
 * Lo que el ingeniero le va diciendo al piloto vuelta a vuelta, y lo que el piloto contesta. `n` es la cuenta regresiva («Quedan tres»).
 * `ad` y `at`: el de adelante y el de atrás; `gA` y `gD`: a cuántos segundos. Elige `ui/screens/carrera/relato.ts` según lo que pasa en pista.
 */
import { D, I, type BancoCarrera } from './_kit';

const Q = 'q1 q2 q3 q4 q5 ad at';
export const RELATO: BancoCarrera = {
  // ───────────── cuenta regresiva ─────────────
  'q.ataque': I(`${Q} ahora gomaRival presente`, `
    {n}. {ad} a {gA}. Es ahora, dale.
    {n}. Lo tenés ahí, a {gA}. Guardá batería para la recta y tirate.
    {n}. {ad} está a {gA}. Vamos por él.
    {n}. {ad} a {gA}. Es ahora: no hay nada que guardar.
    {n}. {gA} con {ad}. Si se equivoca, tenés que estar ahí.
    viejo>=5 ~ {n}. {ad} está a {gA} y su goma tiene {viejo} vueltas más. Vamos por él.
    podioAd ~ {n}. {ad} a {gA}. Es ahora: ahí está el podio.
    puntaAd ~ {n}. {ad} a {gA}. Es ahora, dale: es la carrera.
    bordeAd ~ {n}. {ad} a {gA}, y ahí empiezan los puntos. Es ahora.
    campAd ~ {n}. {ad} a {gA}, y en la tabla también lo tenés al lado. Vamos por él.
    dificil ~ {n}. {ad} a {gA}. Acá cuesta pasar. Si se equivoca, tenés que estar ahí.
  `),
  'q.defensa': I(`${Q} defende`, `
    {n}. {at} a {gD} atrás. Tapá el interior.
    {n}. Aguantalo. {at} está a {gD}.
    {n}. {at} te respira en la nuca, {gD}. Batería en la salida de las lentas.
    {n}. {at} a {gD} atrás. Cuidá la salida de la última curva.
    {n}. Aguantalo, falta muy poco. {at} a {gD}.
    podio ~ {n}. {at} a {gD} atrás. Es podio: tapá el interior.
    punta ~ {n}. {at} a {gD} atrás. Es tu carrera. Tapá el interior.
    borde ~ {n}. {at} a {gD} atrás. Es el último lugar que suma: aguantalo.
    dificil ~ {n}. {at} a {gD} atrás. Acá no se pasa fácil: tapá el interior y listo.
    campAt ~ {n}. Aguantalo. {at} está a {gD}, y es puesto contra puesto en la tabla.
  `),
  'q.llega': I(`${Q} llega ritmo`, `
    {n}. {ad} a {gA}: llegás en {falA}. No aflojes.
    {n}. {ad} a {gA}. En {falA} estás con él. No aflojes.
    {n}. Alcanza el tiempo: {ad} a {gA}, llegás en {falA}. No aflojes.
    podioAd ~ {n}. El podio está a {gA}. A {ad} llegás en {falA}. No aflojes.
  `),
  'q.viene': I(`${Q} viene perfectas`, `
    {n}. {at} llega en {falD}. Necesito dos vueltas perfectas.
    {n}. {at} a {gD} atrás y llega en {falD}. Necesito dos vueltas perfectas.
    podio ~ {n}. {at} llega en {falD} y quiere tu podio. Necesito dos vueltas perfectas.
    borde ~ {n}. {at} llega en {falD} y estás en el último lugar que suma. Necesito dos vueltas perfectas.
  `),
  'q.comp': I(`${Q} companero`, `
    {n}. Tenés a tu compañero a {gC}. Entre ustedes, sin riesgos.
    {n}. {comp} está a {gC}: es tu compañero. Los dos autos a casa.
    {n}. A {gC} está tu compañero. Nada de sorpresas.
  `),
  'q.atras': I(`${Q} noLlega`, `
    {n}. {at} a {gD} atrás. Mantené este ritmo y no llega.
    {n}. {gD} con {at} atrás. No le regales nada.
    {n}. {at} a {gD} atrás. Si no te equivocás, no llega.
    {n}. {at} quedó a {gD} atrás. No le regales nada.
  `),
  'q.adelante': I(`${Q} presente`, `
    {n}. {ad} a {gA}. Si se equivoca, tenés que estar ahí.
    {n}. Dame todo lo que quede: {ad} a {gA}.
    {n}. {ad} a {gA}. Es difícil. Dame todo lo que quede igual.
    viejo>=8 ~ {n}. {ad} a {gA}, con goma muy gastada. Dame todo lo que quede.
  `),
  'q.solo': I('q1 q2 q3 q4 q5 solo', `
    {n}. Estás solo, {pos}.º. Traelo a casa.
    {n}. Sin riesgos: {pos}.º está bien.
    {n}. Estás solo. Cuidá el auto y evitá los pianos.
    {n}. Sin riesgos: no tenés a nadie cerca.
    puntos ~ {n}. Sin riesgos: {pos}.º son puntos.
    podio ~ {n}. Estás solo, {pos}.º, y eso es podio. Traelo a casa.
    punta ~ {n}. Estás solo adelante. Traelo a casa.
    !puntos ~ {n}. Sin riesgos, pero si alguien falla, que nos encuentre cerca.
  `),
  // ───────────── los de al lado paran ─────────────
  boxGana: I('boxGana', `
    {ad} entró a boxes: le ganás el puesto.
    Paró {ad}. Ese puesto es nuestro.
    {ad} entró a boxes: le ganás el puesto. A sostenerlo.
    Paró {ad}, y vos ya cumpliste. Ese puesto es nuestro.
  `),
  boxAd: I('boxAd', `
    {ad} entró a boxes. Pista libre: dame todo en esta vuelta.
    Para {ad}. Empujá ahora, que se define acá.
    {ad} a boxes. Necesito dos vueltas fuertes.
    {ad} entró a boxes. Pista libre: cada décima cuenta ahora.
    Para {ad}. Empujá ahora: si salimos adelante, es acá.
    edadYo>=15 ~ {ad} a boxes. Necesito dos vueltas fuertes, exprimí lo que queda de goma.
  `),
  boxAt: I('boxAt', `
    Paró {at}. Va a venir fuerte con goma nueva.
    {at} entró a boxes para pasarnos ahí. Estamos mirando.
    Paró {at}. Ahora corre contra el reloj con goma nueva.
    Paró {at}. Con goma nueva va a recortar: te aviso si hay que contestar.
    {at} entró a boxes para pasarnos ahí. No regales nada en esta vuelta.
    {at} entró a boxes para pasarnos ahí. Si contestamos, es en la próxima.
    viejo2>=0 ~ Paró {at}. Con goma nueva y la tuya usada, cada vuelta cuenta.
  `),
  // ───────────── la pelea ─────────────
  tiro: I('ad modoAd ataca gomaRival', `
    Estás a {gA} de {ad}. Tenés el modo adelantamiento.
    {ad} a tiro, {gA}. Elegí bien dónde.
    {gA} con {ad}. Presionalo, que se equivoque.
    {ad} a {gA}. Modo adelantamiento, usalo en la recta.
    {gA} con {ad}. Va manejando con los espejos. Elegí bien dónde.
    {ad} a {gA}. Paciencia y elegí bien dónde.
    viejo>=5 ~ {ad} a tiro, {gA}. Su goma tiene {viejo} vueltas más.
    viejo<=-5 ~ {ad} a {gA}, con goma más nueva que la tuya. Si vas a ir, elegí bien dónde.
    otraGoma ~ {ad} a {gA}, con {gomaAd}. Vos vas con {gomaYo}. Elegí bien dónde.
    facil ~ {ad} a {gA}. Acá se puede pasar: tenés el modo adelantamiento.
    dificil ~ {ad} a {gA}. Acá cuesta pasar. Presionalo, que se equivoque.
    podioAd ~ {ad} a {gA}, y ese puesto es podio. Elegí bien dónde.
    puntaAd ~ {gA} con {ad}, por la punta. Tenés el modo adelantamiento.
    bordeAd ~ {ad} a {gA}. Pasarlo es entrar en los puntos. Elegí bien dónde.
    campAd ~ {ad} a {gA}. En la tabla está a {campDif|punto|puntos}. Presionalo, que se equivoque.
    mojado ~ {ad} a {gA}. Buscá la parte que agarra y elegí bien dónde.
    bateria ~ {ad} a {gA}, y tenés batería de sobra. Elegí bien dónde.
  `),
  atras: I('at modoAt defende', `
    {at} está a {gD}. Tiene el modo adelantamiento.
    Defendé: {at} a {gD}.
    {at} encima, {gD}. Cuidá la salida de la última curva.
    {at} a {gD} atrás. Batería en la salida de las lentas.
    {at} a {gD} atrás. Una sola maniobra de defensa, y limpia.
    Defendé tranquilo: {at} a {gD}. Tapá el interior.
    viejo2>=5 ~ {at} a {gD} atrás, y tu goma tiene {viejo2} vueltas más. Tapá el interior.
    viejo2<=-5 ~ {at} a {gD} atrás, pero su goma está peor. Aguantalo.
    otraGoma2 ~ {at} a {gD} atrás, con {gomaAt}. Cuidá la salida de la última curva.
    dificil ~ {at} a {gD} atrás. Acá cuesta pasar: tapá el interior y que se desgaste.
    podio ~ {at} a {gD} atrás. Estás defendiendo un podio: tapá el interior.
    punta ~ {at} a {gD} atrás. La punta es tuya, defendé.
    borde ~ {at} a {gD} atrás, y ese {pos}.º puesto vale un punto. Defendé.
    campAt ~ {at} a {gD} atrás. En la tabla está a {campDif2|punto|puntos}: defendé.
    mojado ~ {at} a {gD} atrás. Con este piso, tapá el interior y frená derecho.
  `),
  caza: I('ad ritmo llega gomaRival', `
    {ad} a {gA}. Le sacás {rA} por vuelta.
    Vas a alcanzar a {ad} en {falA}. Buen ritmo.
    {gA} con {ad} y bajando. Seguí así.
    {ad} a {gA}. En {falA} lo tenés. Seguí así.
    Le estás sacando {rA} por vuelta a {ad}. No aflojes.
    {ad} a {gA} y perdiendo ritmo contra vos. Seguí así.
    viejo>=5 ~ {ad} a {gA}: su goma tiene {viejo} vueltas más.
    podioAd ~ {gA} con {ad}, que va {posAd}.º. Hay podio adelante. Seguí así.
    bordeAd ~ {ad} a {gA}, y ahí están los puntos. Seguí así.
    ganados>=4 ~ Largaste {larga}.º y ahora vas por {ad}, a {gA}. Buen ritmo.
  `),
  viene: I('at vieneRapido viene', `
    {at} viene más rápido: {gD}, y baja {rD} por vuelta.
    Ojo atrás: {at} te alcanza en {falD}.
    poco ~ {at} a {gD} atrás. Necesitamos dos décimas más.
    poco ~ {at} te descuenta {rD} por vuelta. Está a {gD} atrás. Necesitamos dos décimas más.
    {at} viene más rápido, te descuenta {rD} por vuelta. Está a {gD} atrás.
    mucho ~ {at} viene más rápido: {rD} por vuelta. No lo vas a sostener por ritmo, elegí bien dónde defender.
    Ojo atrás: {at}, a {gD}, te alcanza en {falD}.
    viejo2>=5 ~ {at} viene más rápido, con goma {viejo2} vueltas más nueva: {gD}.
    adCerca ~ Ojo atrás: mientras peleás con {ad}, {at} te alcanza en {falD}.
    podio ~ Ojo atrás: {at} te alcanza en {falD} y viene por tu podio.
  `),
  // ───────────── gomas y aire sucio: habla el piloto ─────────────
  goma: D('gomaCae', `
    Se me empiezan a ir las de atrás.
    Pierdo agarre a la salida de las curvas. ¿Cuánto falta para parar?
    horario ~ La delantera izquierda ya no responde igual.
    antihorario ~ La delantera derecha ya no responde igual.
    Pierdo agarre en las lentas. Esto se está cayendo.
    Se me empiezan a ir las de atrás en cada salida.
    edadYo>=12 ~ {edadYo} vueltas con esta goma y pierdo agarre. Vayan pensando.
    ad ~ Pierdo agarre y se me escapa {ad}. ¿Paramos?
    at ~ Pierdo agarre, y {at} lo sabe.
    gomaYoS ~ El blando se está entregando. Pierdo agarre atrás.
    gomaYoH ~ Hasta el duro se está cayendo. Pierdo agarre.
    gomaYoI ~ Pierdo agarre. A esta intermedia no le queda dibujo.
  `),
  gomaFin: D('gomaFin', `
    Las gomas están al límite. Así no puedo seguir mucho más.
    No me queda goma. Paremos ya.
    Las gomas están al límite. En la próxima vuelta me voy largo.
    No me queda goma, muchachos. Hagan lugar en el cajón.
    edadYo>=18 ~ Las gomas están al límite: {edadYo} vueltas y se terminó.
    at ~ No me queda goma para sostener a {at}.
    !quedaParar ~ Las gomas están al límite y hay que llegar. Voy a cuidar lo que pueda.
  `),
  sucio: D('sucio', `
    No puedo seguir a {ad} tan de cerca. Se me calientan las gomas.
    Soy más rápido, pero no tengo por dónde pasar.
    Me estoy comiendo todo el aire de {ad}. Hagan algo con la estrategia.
    No puedo seguir a {ad} en las rápidas, se me lava la trompa.
    dificil ~ Acá no tengo por dónde pasar. Hay que ganarle a {ad} en boxes.
    vueltasDetras>=8 ~ Hace {vueltasDetras} vueltas que miro el mismo alerón. No tengo por dónde pasar.
    viejo>=5 ~ Tengo mejor goma que {ad} y no tengo por dónde pasar.
    at ~ No puedo seguir a {ad} así, y encima lo tengo a {at} atrás.
  `),
  // ───────────── el parte: puesto, diferencias y plan ─────────────
  info: I('pos ad at punta plan hastaFinal parar pone', `
    {parte} {plan}
  `),
  plan: I('plan', `
    Seguimos con el plan.
    El plan no cambia.
    Vamos según el plan.
    El plan sigue igual.
    El plan se mantiene, tranquilo.
  `),
  planPara: I('parar pone', `
    Pensamos parar en {falP} y poner {gomaP}.
    Pensamos parar en {falP}. Van {gomaP}.
    Pensamos parar en {falP} y poner {gomaP}, si no pasa nada raro.
  `),
  planFin: I('hastaFinal', `
    Con esta goma, hasta el final.
    No paramos más: con esta goma, hasta el final.
    Cuidá lo que te queda: con esta goma, hasta el final.
    Ya no hay paradas. Con esta goma, hasta el final.
  `),
  // ───────────── situaciones de carrera ─────────────
  remonta: I('', `
    Largaste {larga}.º y vas {pos}.º. Gran trabajo hasta acá.
    Van {ganados} puestos ganados desde la largada. No te conformes.
    Del {larga}.º al {pos}.º. Así se corre.
    Ya recuperaste {ganados} puestos. Ahora, a no perderlos en boxes.
    puntos ~ Largaste {larga}.º y estás en los puntos. Cuidalo.
    ganados>=8 ~ {ganados} puestos ganados. El garaje entero está mirando tu auto.
  `),
  perdio: I('', `
    Largaste {larga}.º y estás {pos}.º. Falta mucho, no te apures.
    Perdimos {perdidos} puestos. De a uno: el primero es {ad}.
    No fue la largada que queríamos. Vas {pos}.º y el ritmo está.
    {pos}.º por ahora. Tranquilo, que en boxes hay carrera.
    Vas {pos}.º. La carrera es larga y las gomas van a hablar.
    Se complicó temprano: del {larga}.º al {pos}.º. Ordenate y vamos por {ad}.
    adCerca ~ Vas {pos}.º, pero {ad} está ahí nomás. Uno por vez.
  `),
  mitad: I('', `
    Mitad de carrera. {pos}.º. Hidratate y seguí igual.
    Mitad de carrera, {pos}.º. El auto está sano.
    Estamos en la mitad. Vas {pos}.º.
    Mitad de carrera. Lo difícil viene ahora: {pos}.º y a concentrarse.
    ganados>=3 ~ Mitad de carrera: largaste {larga}.º y vas {pos}.º.
    puntos ~ Mitad de carrera y estás en los puntos, {pos}.º.
  `),
  mejorVuelta: I('ritmo', `
    {tpo}. Tu mejor de la carrera. Seguí así.
    Muy buena esa: {tpo}. Seguí así.
    {tpo}, y con la goma que tenés. Buen ritmo.
    {tpo}. Es lo mejor que hiciste hoy. Seguí así.
    edadYo>=12 ~ {tpo} con goma de {edadYo} vueltas. Buen ritmo.
    pos<=10 ~ {tpo}, y en los puntos. Buen ritmo.
    Ahí está: {tpo}. Seguí así.
  `),
  comp: I('', `
    {comp} va {posC}.º, con {gomaC}.
    Tu compañero está {posC}.º, con {gomaC}. Hizo {tpoC} en la última.
    compParo ~ {comp} ya paró: puso {gomaC} y gira en {tpoC}.
    Para que sepas: {comp}, {posC}.º, con {gomaC}.
    compAd ~ {comp} está justo adelante, con otra goma. No te enganches.
    compAt ~ {comp} viene pegado. Si hay que cambiar algo, lo decimos nosotros.
  `),
  nafta: I('', `
    Así no llega la nafta: levantá antes de las frenadas largas.
    Estamos gastando de más. Levantá antes de frenar hasta que te avise.
    La nafta viene justa. Necesito que levantes en las rectas largas.
    Falta nafta para llegar así. Bajá el consumo ahora y no al final.
    final ~ Muy justos de nafta. Levantá temprano, que llegar es lo primero.
    Si seguimos con este gasto, no hay nafta para la bandera. Levantá antes de frenar.
    adCerca ~ Estamos cortos de nafta. Aprovechá la succión de {ad} y levantá temprano.
  `),
  sancion: I('', `
    Tenemos {san} s de sanción. Lo hablamos con dirección de carrera después.
    quedaParar ~ Tenemos {san} s de sanción. Se cumplen en la parada.
    Nos dieron {san} s. Hay que sacarle esa ventaja al que venga atrás.
    Son {san} s de castigo, {q}. Ya está, no te calientes. A manejar.
    quedaParar ~ Los {san} s los cumplimos en el cajón, antes de tocar las gomas.
    !quedaParar ~ Son {san} s que se suman al final. Necesito aire con el de atrás.
  `),
  limites: I('', `
    Van {faltas} faltas por límites de pista. Cuidá las salidas.
    Ojo con los bordes: {faltas} faltas ya.
    {faltas} faltas por límites de pista. No nos regales una sanción.
    faltas>=3 ~ Tercera falta. La próxima es sanción: metete para adentro.
    faltas>=3 ~ No te queda margen con los límites. Ni una más.
    Dirección de carrera te contó {faltas} salidas. Adentro de la línea, por favor.
    final ~ {faltas} faltas por límites. A esta altura, una sanción nos mata.
  `),
  azul: I('', `
    Bandera azul. Dejalo pasar sin perder tiempo.
    Bandera azul. Elegí la recta y levantá ahí.
    Bandera azul. Te está doblando: dejalo ir.
    Azules. Que pase en un lugar que no te cueste.
    Bandera azul. Abrile y pegate atrás, que te sirve la succión.
  `),
  abandonoAd: I('', `
    Abandonó {caido}. Ese puesto es tuyo.
    {caido} quedó afuera. Subís a {pos}.º.
    Se paró {caido}, que iba adelante. Ahora sos {pos}.º.
    {caido} no va más. {pos}.º, y a seguir.
    Afuera {caido}. Heredás el {pos}.º puesto.
    puntos ~ Abandonó {caido}. Vas {pos}.º, en los puntos.
    pos<=3 ~ Quedó afuera {caido}. {pos}.º: estás en zona de podio.
  `),
  // ───────────── campeonato en vivo ─────────────
  campPiloto: I('', `
    tituloHoy ~ Así como está la carrera, sos campeón. Traelo a casa.
    lidera ~ Así como está la carrera, sos líder del campeonato.
    sube ~ Con este puesto pasás a {campRival} en el campeonato: serías {campPos}.º.
    baja ~ Con estos puestos, {campRival} te pasa en el campeonato.
    corta ~ En la tabla, hoy le estás descontando {campCorte|punto|puntos} a {campRival}.
    pierde ~ En la tabla, hoy {campRival} te está sacando {campCorte|punto|puntos}.
    sube ~ Si terminás así, dejás atrás a {campRival} en el campeonato.
    corta ~ {campCorte|punto|puntos} menos con {campRival} en la tabla, si esto termina así.
    baja ~ Ojo con {campRival}: si esto termina así, te deja atrás en el campeonato.
    baja ~ Hoy {campRival} te está ganando el lugar en la tabla. Un puesto más y se arregla.
    pierde ~ {campRival} viene sumando {campCorte|punto|puntos} más que vos. Es el que tenés arriba en la tabla.
    pierde ~ Si termina así, {campRival} se te va {campCorte|punto|puntos} más en el campeonato.
    corta ~ Vas mejor que {campRival}, y es el que tenés arriba en la tabla: {campCorte|punto|puntos} menos.
    lidera ~ No quería distraerte, pero así como está la carrera, el líder del campeonato sos vos.
    lidera ~ Si termina así, salís de acá como líder del campeonato.
    tituloHoy ~ Con este puesto alcanza para el título. Nada de heroísmos.
    tituloHoy ~ Hoy se puede cerrar el campeonato. Traelo entero.
  `),
  campEquipo: I('', `
    subeE ~ Con estos puestos, {eq} pasa a {eqRival} en el campeonato de equipos.
    subeE ~ Si esto termina así, {eq} queda {eqPos}.º entre los equipos.
    bajaE ~ Con estos puestos, {eqRival} nos pasa en el campeonato de equipos. Cada lugar cuenta.
    sumaE ~ Los dos autos en los puntos: hoy {eq} suma {eqHoy}.
    unoE ~ Por ahora {eq} suma {eqHoy|punto|puntos}, y son todos tuyos.
    subeE ~ Hoy le estamos ganando el lugar a {eqRival} en el campeonato de equipos. Cuidá ese auto.
    bajaE ~ {eqRival} nos está pasando en el campeonato de equipos. Si aparece un hueco, usalo.
    sumaE ~ Están sumando los dos: {eqHoy|punto|puntos} para {eq} si termina así.
    sumaE ~ Dos autos en los puntos, {eqHoy} para {eq}. No hagamos macanas.
    unoE ~ Sos el único auto nuestro que suma: {eqHoy|punto|puntos}. Cuidalo.
    unoE ~ {eqHoy|punto|puntos} para {eq}, y los estás trayendo vos.
    bajaE ~ Con estos puestos perdemos un lugar contra {eqRival} entre los equipos. Vale plata a fin de año.
  `),
  // ───────────── clima ─────────────
  lluviaViene: I('', `
    El radar muestra lluvia en unos {lluMin} minutos: {lluProb}.
    Puede llover en {lluMin} minutos, {lluProb}. Contame si ves gotas en la visera.
    Hay una nube que nos interesa. {lluMin} minutos, {lluProb}.
    Lluvia posible en {lluMin} minutos, {lluProb}. No gastes la goma antes de tiempo.
    Meteorología da {lluProb} de lluvia en unos {lluMin} minutos.
    {lluMin} minutos para una posible lluvia, {lluProb}. Vamos a estirar la decisión todo lo que se pueda.
    Ojo con el plan: {lluProb} de lluvia en {lluMin} minutos.
  `),
  gotas: D('', `
    Caen unas gotas.
    Tengo agua en la visera.
    Está lloviendo un poco en el sector {secMojado}.
    Empieza a mojar. Por ahora se puede con esta goma.
    Llueve en el sector {secMojado}. El resto está seco.
    Gotas. Poquitas, pero hay.
    secMojado ~ Gotas en el sector {secMojado}. ¿Qué dice el radar?
  `),
  resbala: D('', `
    Está muy resbaloso. Con lisas no se puede.
    No hay agarre. Voy en puntas de pie.
    ¡Es hielo! Decidan rápido.
    Con esta goma no llego a la próxima curva.
    El sector {secMojado} está imposible con lisas.
    Se me va de todos lados. Necesito otra goma.
    Perdí todo el agarre. ¿Qué hacen los demás?
  `),
  seca: D('', `
    Hay una línea seca. Se está secando rápido.
    La línea ya casi está. Las intermedias se calientan.
    Estoy buscando los charcos para enfriar la goma.
    Se seca. Decime cuándo.
    Afuera de la línea sigue mojado, pero en la línea ya hay agarre.
    Con esta goma ya sobra dibujo. Se mueve toda.
    secMojado ~ Sólo queda agua en el sector {secMojado}. Vayan preparando las lisas.
  `),
  // ───────────── banderas: lo que el ingeniero agrega ─────────────
  sc: I('', `
    Safety Car. Respetá el tiempo del volante y cerrá la distancia.
    Safety Car, Safety Car. Bajá el ritmo y mantené temperatura en las gomas.
    Safety Car. Estamos viendo si nos conviene parar. Atento.
    Safety Car. Andá por encima del tiempo mínimo, sin apurarte.
    ventaja>=8 ~ Safety Car. Se nos van {ventaja} s de ventaja. No hay nada que hacer.
    atraso>=8 ~ Safety Car. Nos regalan {atraso} s: cerrá la distancia con {ad}.
    recienParo ~ Safety Car, y nosotros recién paramos. Paciencia.
    edadYo>=12 ~ Safety Car, y tu goma ya está usada. Viene justo para parar.
  `),
  vsc: I('', `
    Safety Car virtual. Respetá el tiempo del volante.
    Safety Car virtual. Andá por encima del tiempo mínimo, no arriesgues una sanción.
    Safety Car virtual. Cuidá la temperatura de las gomas.
    Safety Car virtual. Puede ser corto: atento a la radio.
    Safety Car virtual. Nadie gana nada acá: respetá los tiempos y ordenate.
    edadYo>=12 ~ Safety Car virtual, y tu goma ya está usada. Estamos haciendo la cuenta.
  `),
  scEntra: I('', `
    Se va el Safety Car. Calentá gomas y frenos.
    El Safety Car entra. Batería llena para la relargada.
    Se va el Safety Car. Pegate a {ad} y no pases antes de la línea.
    punta ~ Se va el Safety Car y mandás vos. Elegí cuándo acelerar.
    at ~ Se va el Safety Car. {at} está pegado atrás, no te dejes sorprender.
    viejoAt>=5 ~ Se va el Safety Car. {at} tiene goma más nueva: ojo en la primera frenada.
    viejoAd>=5 ~ Se va el Safety Car. {ad} tiene la goma gastada: es tu momento.
  `),
  roja: I('', `
    Bandera roja. Traelo despacio a la calle de boxes.
    Bandera roja. Entrás y te quedás en la fila, sin pasar a nadie.
    Bandera roja. Se puede cambiar goma. Te decimos en boxes.
    Bandera roja. Vas {pos}.º. Tranquilo, hay tiempo para pensar.
  `),
  // ───────────── después de la bandera ─────────────
  'fin.gana': D('gane', `
    ¡Vamos! ¡Vamos, carajo! ¡Qué carrera, muchachos!
    ¡Sí! ¡Sí! ¡Gracias, gracias a todos!
    ¡Ganamos! ¡No lo puedo creer! ¡Gracias a la fábrica entera!
    ¡Qué auto me dieron hoy! ¡Gracias!
    ¡Vamos, equipo! ¡Esto es de todos!
    larga>=5 ~ ¡Desde el {larga}.º lugar! ¡Vamos, carajo!
    larga=1 ~ ¡De punta a punta! ¡Gracias, muchachos!
    mojado ~ ¡Qué difícil estuvo la pista! ¡Pero ganamos!
    gana1 ~ ¡La primera del año! ¡Vamos!
    dosPodio ~ ¡Y los dos autos arriba! ¡Qué día para {eq}!
  `),
  'fin.podio': D('gane', `
    ¡Podio! ¡Qué bien, muchachos! ¡Gracias!
    ¡Sí! ¡Gracias, gracias a todos! Se lo merecían.
    {pos}.º. ¡Qué buen trabajo hicimos hoy!
    ¡Podio! Ese auto estaba para esto.
    pos=2 ~ Segundo. Estuvo cerca. La próxima vamos por más.
    ganados>=3 ~ ¡Del {larga}.º al podio! ¡Qué carrera!
    larga<pos ~ Largué {larga}.º y quería más, pero un podio es un podio.
    mojado ~ ¡Podio con este piso! ¡Gracias por las decisiones!
  `),
  'fin.puntos': D('', `
    {pos}.º. Son buenos puntos. Gracias, equipo.
    Puntos para casa. Buen trabajo de todos.
    Hicimos lo que se podía. {pos}.º está bien.
    Contento. El auto respondió hasta el final.
    ganados>=4 ~ Largué {larga}.º y sumamos. Me voy contento.
    perdidos>=3 ~ Sumamos, pero el auto estaba para más. Hay que revisarlo.
    borde ~ Un punto. Costó una carrera entera, pero está.
    larga<=3 ~ Largando tan adelante, esperaba otra cosa. Lo vemos adentro.
  `),
  'fin.nada': D('decepcion', `
    Perdón, equipo. Hoy no pude.
    No hubo ritmo. Lo siento, muchachos.
    No teníamos auto para más. Hay que trabajar.
    Hoy no. A mirar los datos y a la próxima.
    porPoco ~ A un puesto de sumar. Duele.
    ganados>=4 ~ Pasé a unos cuantos, pero no alcanzó para sumar.
    perdidos>=4 ~ Largué {larga}.º y terminamos ahí. No entiendo qué pasó.
    lap ~ Carrera larga la de hoy. Gracias por no aflojar.
  `),
  'fin.camp': I('', `
    lidera ~ Sos el nuevo líder del campeonato. {campPts} puntos. Disfrutalo.
    campPos ~ Quedás {campPos}.º en la tabla, con {campPts} puntos. Descansá, que te lo ganaste.
    campPos ~ Con lo de hoy llegás a {campPts} puntos: {campPos}.º en el campeonato.
    sube ~ Ganaste un lugar en el campeonato: {campPos}.º, y {campRival} queda atrás.
    campeon ~ ¡Sos campeón del mundo! ¡Campeón del mundo!
    lidera ~ Y una cosa más: sos líder del campeonato, por {campVent|punto|puntos}.
    campPos ~ En el campeonato quedás {campPos}.º, con {campPts} puntos.
    sube ~ Le pasaste a {campRival}: {campPos}.º en el campeonato.
  `),
};
