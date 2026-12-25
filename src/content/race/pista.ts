/** Lo que cuenta el relator: pases, trompos, choques, tiempos, abandonos, bandera a cuadros. Corto, para leer de un vistazo. */
import { P, type BancoCarrera } from './_kit';

export const PISTA: BancoCarrera = {
  lightsOut: P('luces', `
    ¡Se apagan las luces! Arranca {gp}.
    ¡Se apagan las luces y largan!
    ¡Se apagan las luces! {vueltasT} vueltas por delante.
    pole ~ ¡Se apagan las luces! {pole} defiende la punta desde el primer cajón.
    pole ~ ¡Se apagan las luces! {pole} y {segundo}, en primera fila.
    mojado ~ ¡Se apagan las luces, con la pista mojada!
    noche ~ ¡Se apagan las luces en la noche de {lugar}!
    mia ~ ¡Se apagan las luces! {mia}, desde el {miaPos}.º lugar.
    mia ~ ¡Se apagan las luces! {mia} sale {miaPos}.º; {mia2}, {mia2Pos}.º.
    sprint ~ ¡Se apagan las luces! Sprint corta: {vueltasT} vueltas y casi nadie para.
  `),
  overtake: P('pasa puntaNueva', `
    {q} pasa a {o} y queda {pos}.º.
    {q} pasa a {o}. Ya es {pos}.º.
    Lo tiene, lo tiene... {q} pasa a {o} y sube al {pos}.º puesto.
    Puesto para {q}: pasa a {o} y es {pos}.º.
    {q} no espera más: pasa a {o} y queda {pos}.º.
    Cambio de puestos: {q} pasa a {o}. {pos}.º.
    {o} no puede sostenerlo. {q} pasa a {o} y va {pos}.º.
    Se terminó la resistencia de {o}: {q} es {pos}.º.
    {q} se saca de encima a {o} y queda {pos}.º.
    {q} deja atrás a {o} y es {pos}.º.
    {pos}.º puesto para {q}, que pasa a {o}.
    {q} resolvió el problema: pasa a {o} y sigue {pos}.º.
    curva ~ {q} pasa a {o} en {curva}. Es {pos}.º.
    curva ~ En {curva}, {q} pasa a {o} y queda {pos}.º.
    curva ~ Fue en {curva}: {q} pasa a {o}. {pos}.º.
    curva ~ {q} llega a {curva} al lado de {o} y sale adelante. {pos}.º.
    curva ~ {o} pierde el puesto en {curva}: {q} es {pos}.º.
    recta ~ {q} pasa a {o} en plena recta y queda {pos}.º.
    recta ~ En la recta no hubo discusión: {q} pasa a {o}. {pos}.º.
    recta ~ {q} toma la succión y pasa a {o}. Es {pos}.º.
    recta ~ {o} no tiene con qué defenderse en la recta. {q}, {pos}.º.
    modo ~ {q} usa el modo adelantamiento y pasa a {o}. Es {pos}.º.
    modo ~ Con batería extra, {q} pasa a {o} y queda {pos}.º.
    modo ~ Para esto es el modo adelantamiento: {q} pasa a {o}. {pos}.º.
    dGoma>=6 ~ {q} pasa a {o} con goma {dGoma} vueltas más nueva. {pos}.º.
    dGoma>=6 ~ La diferencia de goma se nota: {q} pasa a {o} y es {pos}.º.
    dGoma>=10 ~ {o} era presa fácil, con {gomaO} de {edadO} vueltas. {q} es {pos}.º.
    dGoma<=-6 ~ Y con goma más vieja: {q} pasa a {o} y queda {pos}.º.
    otraGoma ~ {q}, con {gomaQ}, pasa a {o}, que va con {gomaO}. {pos}.º.
    pos=3 ~ {q} pasa a {o} y se mete en zona de podio: {pos}.º.
    pos=3 ~ Vale un lugar en el podio: {q} pasa a {o} y es {pos}.º.
    pos=2 ~ {q} pasa a {o} y ahora va por la punta: {pos}.º.
    borde ~ {q} pasa a {o} y entra en los puntos: {pos}.º.
    borde ~ El último lugar que suma cambia de manos: {q} pasa a {o}.
    fuera ~ {q} pasa a {o} y queda {pos}.º, a tiro de los puntos.
    fondo ~ Más atrás, {q} pasa a {o} y queda {pos}.º.
    comp ~ Pase entre compañeros: {q} pasa a {o} y queda {pos}.º.
    comp ~ Los dos {eq}, rueda a rueda. {q} pasa a {o} y es {pos}.º.
    vuelve ~ ¡Se lo devuelve! {q} pasa a {o} y recupera el {pos}.º puesto.
    vuelve ~ No terminó la pelea: ahora {q} pasa a {o}. {pos}.º.
    vuelve>=2 ~ Van y vienen: otra vez {q} pasa a {o}. {pos}.º.
    inicio ~ Primera vuelta: {q} pasa a {o} y es {pos}.º.
    inicio ~ {q} aprovecha la largada y pasa a {o}. {pos}.º.
    final ~ Faltando {quedan|vuelta|vueltas}, {q} pasa a {o} y queda {pos}.º.
    final ~ ¡A esta altura! {q} pasa a {o} y es {pos}.º.
    ultima ~ ¡En la última vuelta! {q} pasa a {o} y queda {pos}.º.
    mojado ~ Con la pista mojada, {q} pasa a {o} y queda {pos}.º.
    mojado ~ {q} encuentra agarre donde {o} no. {pos}.º.
    ganados>=5 ~ {q} largó {larga}.º y sigue subiendo: pasa a {o} y es {pos}.º.
    ganados>=8 ~ Remontada seria de {q}: del {larga}.º al {pos}.º.
    rivalC ~ Puesto de campeonato: {q} pasa a {o}, que está a {difC|punto|puntos} en la tabla.
    liderO ~ {q} pasa a {o}, el líder del campeonato. {pos}.º.
    liderQ ~ El líder del campeonato avanza: {q} pasa a {o} y es {pos}.º.
  `),
  // cambio de líder: siempre se cuenta como tal
  'overtake.punta': P('puntaNueva', `
    {q} pasa a {o} y queda 1.º. ¡Cambió la punta!
    ¡Hay nuevo líder! {q} pasa a {o} y queda 1.º.
    La carrera cambia de dueño: {q} pasa a {o} y queda 1.º.
    ¡{q} a la punta! Pasa a {o} y queda 1.º.
    Y ahora manda {q}, que pasa a {o} y queda 1.º.
    {q} pasa a {o} y queda 1.º. Hay pista libre por delante.
    curva ~ ¡Cambio de líder en {curva}! {q} pasa a {o} y queda 1.º.
    recta ~ ¡En la recta! {q} pasa a {o} y queda 1.º.
    dGoma>=6 ~ La goma más nueva manda: {q} pasa a {o} y queda 1.º.
    vuelve ~ ¡Se lo devuelve! {q} pasa a {o} y queda 1.º otra vez.
    inicio ~ {q} pasa a {o} y queda 1.º. La carrera ya tiene otro líder.
    comp ~ Pelea interna por la punta: {q} pasa a {o} y queda 1.º.
    final ~ ¡Faltando {quedan|vuelta|vueltas}! {q} pasa a {o} y queda 1.º.
    ultima ~ ¡En la última vuelta! ¡{q} pasa a {o} y queda 1.º!
    ganados>=4 ~ {q} largó {larga}.º, pasa a {o} y queda 1.º.
    liderO ~ {q} pasa a {o}, el líder del campeonato, y queda 1.º.
  `),
  fastestLap: P('rapida', `
    Vuelta rápida de {q}: {tiempo}.
    Vuelta rápida para {q}, {tiempo}.
    Vuelta rápida: {q} gira en {tiempo}.
    Vuelta rápida de {q} con {gomaQ}: {tiempo}.
    ant ~ Vuelta rápida de {q}: {tiempo}. Le baja {mejora} a la de {ant}.
    ant ~ Vuelta rápida de {q}: {tiempo}. La tenía {ant}.
    suya ~ Vuelta rápida de {q}, que mejora la suya: {tiempo}.
    edadQ<=4 ~ Vuelta rápida de {q} con goma recién puesta: {tiempo}.
    edadQ>=15 ~ Vuelta rápida de {q} con goma de {edadQ} vueltas: {tiempo}. Hay ritmo.
    punta ~ Vuelta rápida del líder: {q}, {tiempo}.
    final ~ Vuelta rápida de {q} en el tramo final: {tiempo}.
    pos>10 ~ Vuelta rápida de {q}, desde el {pos}.º puesto: {tiempo}.
  `),
  bestTime: P('mejorTiempo', `
    Mejor tiempo de {q}: {tiempo}.
    Mejor tiempo para {q}, {tiempo}.
    Mejor tiempo: {q}, {tiempo}. Es el que hay que bajar.
    Mejor tiempo de {q} con {gomaQ}: {tiempo}.
    ant ~ Mejor tiempo de {q}: {tiempo}. Baja a {ant} por {mejora}.
    ant ~ Mejor tiempo de {q}, {mejora} más rápido que {ant}: {tiempo}.
    suya ~ Mejor tiempo otra vez de {q}, que mejora el suyo: {tiempo}.
    fin3 ~ Mejor tiempo de {q} con el reloj en contra: {tiempo}.
    mojado ~ Mejor tiempo de {q} en pista mojada: {tiempo}.
    seg3 ~ Mejor tiempo de {q}: {tiempo}. Por ahora, la pole es suya.
  `),
  pitStop: P('', `
    {q} para en {t} s y pone {goma}.
    {q}, a boxes: {t} s y sale con {goma}.
    Parada de {q}: {t} s, {goma}.
    {eq} cambia a {goma} el auto de {q}. {t} s.
    {t} s quieto {q}. Sale con {goma}.
    rapida ~ {t} s. Parada muy rápida de {eq} para {q}, que pone {goma}.
    rapida ~ Lo despachan en {t} s: {q} vuelve con {goma}.
    lenta ~ {t} s, demasiado: {eq} pierde tiempo con {q}.
    lenta ~ Parada larga de {q}, {t} s. Sale con {goma}.
    seca ~ {q} para en {t} s y pone {goma}: apuesta a que se seca.
    agua ~ {q} para en {t} s y pone {goma} para el agua.
    neutral ~ {q} aprovecha la neutralización: {t} s y {goma}.
  `),
  pitError: P('', `
    Problema en la parada de {q}: {lost} s perdidos.
    Algo salió mal en el cajón de {q}. Pierde {lost} s.
    {eq} se complica en la parada de {q}: {lost} s de más.
    {q} sigue quieto en boxes. Son {lost} s perdidos.
    Parada para el olvido de {eq}: {lost} s de más con {q}.
    lost>=8 ~ Desastre en la parada de {q}: {lost} s de más.
    pos<=6 ~ {q} peleaba arriba y pierde {lost} s en el cajón.
  `),
  offTrack: P('afuera', `
    {q} se va afuera y vuelve.
    {q} se va afuera, pierde tiempo y sigue.
    Se pasa de largo {q}. Vuelve a la pista.
    Error de {q}: se va afuera y vuelve.
    {q} pisa afuera de los límites y levanta para volver.
    curva ~ {q} se va afuera en {curva} y vuelve.
    curva ~ {^curva} le queda larga a {q}. Vuelve a la pista.
    grava ~ {q} se va afuera, a la grava, y logra salir.
    pasto ~ {q} se va afuera, pisa el pasto y vuelve.
    mojado ~ Con el piso mojado, {q} se va afuera y vuelve.
    inicio ~ {q} se va afuera en la primera vuelta y vuelve.
    edadQ>=18 ~ {q} se va afuera. Esa goma tiene {edadQ} vueltas.
    pelea ~ {q} se va afuera en plena pelea y vuelve.
  `),
  spin: P('trompo', `
    ¡Trompo de {q}!
    ¡Trompo de {q}! Pierde el auto y gira.
    ¡Trompo de {q}! Se le fue la cola.
    ¡Trompo de {q}! Trata de acomodar el auto.
    curva ~ ¡Trompo de {q} en {curva}!
    curva ~ ¡Trompo! {q} pierde el auto en {curva}.
    mojado ~ ¡Trompo de {q}! No hay agarre con esta agua.
    inicio ~ ¡Trompo de {q} en la primera vuelta!
    podio ~ ¡Trompo de {q}, que iba {pos}.º!
    punta ~ ¡Trompo del líder! ¡{q} pierde el auto!
    edadQ>=18 ~ ¡Trompo de {q}, con goma de {edadQ} vueltas!
    final ~ ¡Trompo de {q}, y faltando tan poco!
  `),
  crash: P('choque', `
    ¡Choque de {q}!
    ¡Choque de {q}! Se terminó ahí.
    ¡Choque! {q} pega contra las defensas.
    ¡Choque de {q}! Hay pedazos en la pista.
    curva ~ ¡Choque de {q} en {curva}!
    curva ~ ¡Choque! {q}, contra las defensas en {curva}.
    fuerte ~ ¡Choque fuerte de {q}! El auto queda destruido.
    leve ~ ¡Choque de {q}! No fue fuerte, pero el auto no sigue.
    mojado ~ ¡Choque de {q}! El agua se cobra otro auto.
    inicio ~ ¡Choque de {q} en la primera vuelta!
    podio ~ ¡Choque de {q}, que iba {pos}.º!
    punta ~ ¡Choque del líder! ¡{q}, afuera!
  `),
  contact: P('toque', `
    Se tocan {q} y {o}.
    Se tocan {q} y {o}, rueda con rueda.
    Se tocan {q} y {o}. A ver si hay daños.
    Contacto entre {q} y {o}.
    curva ~ Se tocan {q} y {o} en {curva}.
    curva ~ {q} y {o} llegan juntos a {curva} y se tocan.
    fuerte ~ Se tocan fuerte {q} y {o}. Fue un golpe serio.
    leve ~ Se tocan {q} y {o}, apenas.
    comp ~ ¡Se tocan los dos {eq}! {q} y {o}.
    comp ~ Se tocan {q} y {o}. Compañeros de equipo, y se va a hablar.
    inicio ~ Se tocan {q} y {o} en la primera vuelta.
    rivalC ~ Se tocan {q} y {o}, que pelean puesto a puesto en el campeonato.
  `),
  puncture: P('pinchazo', `
    {q} tiene una goma pinchada.
    {q} tiene una goma pinchada y todavía le falta llegar a boxes.
    Goma pinchada para {q}.
    {q} baja la velocidad: goma pinchada.
    edadQ>=18 ~ {q} tiene una goma pinchada. Llevaba {edadQ} vueltas con ella.
    podio ~ {q}, que iba {pos}.º, tiene una goma pinchada.
    final ~ ¡A esta altura! {q} tiene una goma pinchada.
  `),
  mechanical: P('potencia', `
    pot ~ {q} pierde potencia.
    pot ~ {q} pierde potencia y se corre de la línea.
    pot ~ {q} pierde potencia. Parece {causa}.
    {q} va lento. Parece {causa}.
    Problemas para {q}: parece {causa}.
    {q} baja el ritmo y se corre de la línea. Parece {causa}.
    Algo le pasa al auto de {q}. Parece {causa}.
    podio ~ {q}, que venía {pos}.º, va lento. Parece {causa}.
    punta ~ ¡Problemas para el líder! ¡{q} va lento!
    final ~ {q} va lento a {quedan|vuelta|vueltas} del final. Parece {causa}.
    ren ~ {q} va lento, pero intenta llegar a boxes.
  `),
  retire: P('abandona', `
    Abandona {q} por {causa}.
    Abandona {q}: {causa}.
    Abandona {q} por {causa}. Quedan {quedanAutos} en carrera.
    Se termina la carrera de {q}. {^causa}.
    iba<=3 ~ Abandona {q}, que iba {iba}.º, por {causa}.
    iba<=10 ~ Abandona {q} por {causa}. Iba {iba}.º y se le van los puntos.
    iba>10 ~ Abandona {q} por {causa}. Iba {iba}.º.
    iba=1 ~ ¡Abandona el líder! {q}, afuera por {causa}.
    lap<=2 ~ Abandona {q} por {causa}. Casi no llegó a correr.
    final ~ Abandona {q} por {causa}, faltando {quedan|vuelta|vueltas}.
    liderQ ~ Abandona {q}, líder del campeonato, por {causa}.
    segundoQ ~ Abandona el segundo auto de {eq}: {q}, por {causa}.
  `),
  finish: P('gana', `
    ¡Gana {q}!
    ¡Gana {q} en {lugar}!
    ¡Gana {q}! Victoria para {eq}.
    ¡Gana {q} {gpEn}!
    larga=1 ~ ¡Gana {q}! De la pole a la bandera a cuadros.
    larga>=6 ~ ¡Gana {q}, que había largado {larga}.º!
    larga>=3 ~ ¡Gana {q}! Largó {larga}.º y terminó adelante de todos.
    gana1 ~ ¡Gana {q}! Es su primera victoria del año.
    ganaN ~ ¡Gana {q}! Ya son {ganaN} victorias en el año.
    liderQ ~ ¡Gana {q}, el líder del campeonato!
    mojado ~ ¡Gana {q} en una carrera pasada por agua!
    sprint ~ ¡Gana {q} la sprint!
  `),
  // órdenes de equipo ajenas, y el cambio de puestos ya hecho
  'orden.cumplida': P('', `
    Orden de {eq}: {q} deja pasar a {o}.
    {q} se corre y pasa {o}. Lo pidió el muro de {eq}.
    Cambio de puestos en {eq}: {o} adelante de {q}.
    {eq} ordena y {q} cumple: pasa {o}.
    {q} levanta y deja pasar a {o}.
    {eq} acomoda sus autos: {o} pasa a estar delante de {q}.
  `),
  'orden.negada': P('', `
    {eq} le pide a {q} que deje pasar a {o}. No hace caso.
    Problemas en {eq}: {q} no quiere dejar pasar a {o}.
    {q} ignora la orden de {eq} y sigue delante de {o}.
    En la radio de {eq} hay discusión: {q} no cede el puesto.
    {q} dice que no. {o} se queda atrás, y en {eq} va a haber charla.
    debe ~ {q} tenía que devolverle el puesto a {o} por la parada, y se niega.
  `),
  lastLap: P('ultima', `
    ¡Entramos en la última vuelta!
    ¡Última vuelta! {lider} manda.
    dif ~ ¡Última vuelta! {lider} le lleva {dif} s a {segundo}.
    dif<=1.5 ~ ¡Última vuelta y está todo abierto! {segundo}, a {dif} s de {lider}.
    dif>=10 ~ ¡Última vuelta! {lider} la hace con {dif} s de aire.
    mojado ~ ¡Última vuelta, y con la pista mojada!
  `),
  eliminated: P('eliminado', `
    {q} queda eliminado: {pos}.º.
    {q} queda eliminado en la {seg}: {pos}.º.
    {q} no pasa el corte. Eliminado, {pos}.º.
    by ~ {q} queda eliminado por {by} s: {pos}.º.
    by ~ {q}, {pos}.º y eliminado. Le faltaron {by} s.
    porPoco ~ ¡Por {by} s! {q} queda eliminado, {pos}.º.
    sorpresa ~ Sorpresa en la {seg}: {q} queda eliminado, {pos}.º.
    sorpresa ~ Nadie lo esperaba: {q}, eliminado en la {seg}, {pos}.º.
    lejos ~ {q} queda eliminado, a {by} s del corte. {pos}.º.
  `),
};
