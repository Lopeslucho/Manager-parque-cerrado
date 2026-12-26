/** Dirección de carrera habla siempre igual, como en la realidad: acá varía el motivo, no el oficio. El muro sí conversa. */
import { C, W, type BancoCarrera } from './_kit';

export const DIRECCION: BancoCarrera = {
  yellow: C('amarilla doble', `
    !doble ~ Bandera amarilla en el sector {sector}.
    doble ~ Doble amarilla en el sector {sector}.
    !doble trompo ~ Bandera amarilla en el sector {sector}: trompo de {q}.
    !doble toque ~ Bandera amarilla en el sector {sector}: incidente con {q}.
    !doble lento ~ Bandera amarilla en el sector {sector}: {q}, lento.
    doble quieto ~ Doble amarilla en el sector {sector}: {q}, detenido.
    doble choque ~ Doble amarilla en el sector {sector}: choque de {q}.
    doble trompo ~ Doble amarilla en el sector {sector}: trompo de {q}.
  `),
  vscStart: C('vsc', `
    Safety Car virtual.
  `),
  scStart: C('sc', `
    Safety Car en pista.
    choque ~ Safety Car en pista por el choque de {q}.
    quieto ~ Safety Car en pista: {q} quedó detenido.
    n=2 ~ Safety Car en pista por segunda vez.
    n>=3 ~ Safety Car en pista. Es el {n}.º de la carrera.
  `),
  redFlag: C('roja', `
    Bandera roja. La sesión se detiene.
    min ~ Bandera roja. La sesión se detiene unos {min} minutos.
    choque ~ Bandera roja. La sesión se detiene por el choque de {q}.
  `),
  rainStart: C('llueve', `
    Empieza a llover.
    leve ~ Empieza a llover. Por ahora es poca agua.
    fuerte ~ Empieza a llover, y con ganas.
  `),
  rainHeavy: C('llueveFuerte', `
    Llueve fuerte.
    Llueve fuerte en el circuito.
  `),
  rainStop: C('noLlueve', `
    Dejó de llover.
    mojado ~ Dejó de llover. La pista sigue mojada.
  `),
  noAction: C('sinSancion', `
    {q}: sin sanción.
    w_racingIncident ~ {q}, incidente de carrera: sin sanción.
    w_positionReturned ~ {q} devolvió el puesto: sin sanción.
    w_noConsequence ~ {q}, sin consecuencias para nadie: sin sanción.
  `),
};
export const MURO: BancoCarrera = {
  'crossover.I': W('inter', `
    Ya conviene goma intermedia.
    Con esta agua ya conviene goma intermedia.
    !venia_W ~ La lisa pierde más de lo que cuesta parar: ya conviene goma intermedia.
    Los tiempos se cruzaron: ya conviene goma intermedia.
    venia_W ~ Hay menos agua: ya conviene goma intermedia.
  `),
  'crossover.W': W('lluvia', `
    Ya conviene goma de lluvia.
    venia_I ~ La intermedia no saca más agua: ya conviene goma de lluvia.
    Hay charcos en la línea: ya conviene goma de lluvia.
    Se puso feo: ya conviene goma de lluvia.
  `),
  'crossover.S': W('lisa', `
    Ya conviene goma lisa.
    Hay una línea seca: ya conviene goma lisa.
    venia_I ~ La intermedia se está comiendo: ya conviene goma lisa.
    Los tiempos se cruzaron: ya conviene goma lisa.
  `),
  planChange: W('planNuevo', `
    Plan nuevo para {q}.
    fin ~ Plan nuevo para {q}: para en la vuelta {fin}.
    fin ~ Plan nuevo para {q}: esta goma va hasta la vuelta {fin}.
    fin ~ Plan nuevo para {q}. La parada pasa a la vuelta {fin}.
    sinFin ~ Plan nuevo para {q}: con esta goma, hasta el final.
  `),
  'quali.danger': W('filo', `
    Al filo del corte: {q} adentro, {o} afuera.
    Al filo del corte: {q} pasa por ahora y {o} se queda.
    left ~ Al filo del corte: {q} adentro, {o} afuera, y quedan {left} segundos.
  `),
  'dec.gone': W('bandera', `
    La pregunta ya no corre: se levantó la bandera.
    No hace falta decidir: se levantó la bandera.
  `),
  'dec.hecho': W('decidido', `
    {q} {hizo}.
    Anotado: {q} {hizo}.
    Hecho. {q} {hizo}.
    De acuerdo: {q} {hizo}.
    igual ~ {q} {hizo}. Pensábamos lo mismo.
    igual ~ {q} {hizo}. Era lo nuestro también.
  `),
  'dec.expiro': W('decidimos', `
    {q} {hizo}. No contestaste a tiempo y decidió el muro.
    No contestaste a tiempo: {q} {hizo}.
    No contestaste a tiempo y hubo que resolver: {q} {hizo}.
  `),
  'dec.contra': W('contra', `
    {q} {hizo}. Lo decidiste contra el consejo del muro.
    {q} {hizo}, contra el consejo del muro. Queda anotado.
    {q} {hizo}. Va contra el consejo del muro: ojalá salga.
  `),
  'podium.guest.ask': W('podio', `
    ¿Quién sube al podio con el piloto?
    Es podio. ¿Quién sube al podio con el piloto?
    Falta un nombre: ¿quién sube al podio con el piloto?
  `),
};
