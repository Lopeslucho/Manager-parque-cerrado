/**
 * La pregunta de cada decisión en vivo: título y detalle, uno por renglón. Los botones quedan fijos (textos.ts › decision): se eligen de memoria y con apuro.
 * Variables: yo, rival, costo (s de la parada), edad (vueltas de la goma), cruce (vueltas hasta que convenga la otra goma), dif, gana, pierde, fin, cae, grados, quedan.
 */
const l = (x: string): string[] => x.split('\n').map((t) => t.trim()).filter(Boolean);
export interface TextoCaso { titulo: string[]; detalle: string[] }
const c = (titulo: string, detalle: string): TextoCaso => ({ titulo: l(titulo), detalle: l(detalle) });

export const DECISIONES: Record<string, TextoCaso> = {
  sc: c(`
    Safety Car. ¿{yo} entra a boxes?
    Safety Car. ¿Paramos a {yo}?
    Safety Car en pista: ¿parada para {yo}?
    Sale el Safety Car. ¿Aprovechamos con {yo}?`, `
    Parar ahora cuesta {costo} s. Su goma tiene {edad}.{mate}
    La parada baja a {costo} s mientras dure. Lleva {edad} con esta goma.{mate}
    Son {costo} s en vez de una parada entera, y su goma tiene {edad}.{mate}
    Parar ahora cuesta {costo} s.{mate}`),
  vsc: c(`
    Safety Car virtual. ¿{yo} entra a boxes?
    Safety Car virtual. ¿Paramos a {yo}?
    Virtual: todos van lento. ¿Entra {yo}?`, `
    Parar ahora cuesta {costo} s y se puede terminar en cualquier momento. Su goma tiene {edad}.
    Cuesta {costo} s sólo si llega antes de que lo levanten. Lleva {edad} con esta goma.
    La cuenta cierra en {costo} s, pero nadie avisa cuándo termina.`),
  rain: c(`
    {estado}. ¿Cambiás la goma de {yo}?
    {estado}. ¿{yo} entra por otra goma?
    {estado}. ¿Cuándo para {yo}?`, `
    {cuando} La parada cuesta {costo} s.
    {cuando} Entrar y salir son {costo} s.`),
  dry: c(`
    Se está secando. ¿{yo} pasa a lisas?
    La pista se seca. ¿Lisas para {yo}?
    Aparece la línea seca. ¿{yo} se la juega con lisas?`, `
    {cuando} La parada cuesta {costo} s.
    {cuando} Entrar y salir son {costo} s; el primero que acierta gana más que eso.`),
  cover: c(`
    {rival} te quiere ganar el puesto en boxes
    {rival} puede parar antes y pasar a {yo}
    ¿Cubrimos a {rival}?`, `
    Está a {dif} s de {yo}. Si para antes que vos, con goma nueva te pasa.
    Viene {dif} s atrás de {yo}. Con una vuelta de goma nueva puede salir adelante.
    Son {dif} s con {yo}. El que para primero tiene goma nueva cuando el otro todavía sufre la vieja.`),
  undercut: c(`
    Le podés ganar el puesto a {rival} en boxes
    Hay chance de pasar a {rival} parando antes
    ¿Adelantamos la parada para ganarle a {rival}?`, `
    {yo} está a {dif} s. Con goma nueva recupera unos {gana} s antes de que {rival} pueda contestar.
    La diferencia es de {dif} s y la goma nueva da unos {gana} s en la vuelta de salida.
    {rival} está {dif} s adelante. Parando primero, {yo} le descuenta cerca de {gana} s.`),
  extend: c(`
    Le toca parar a {yo}, pero sale en tráfico
    Si {yo} para ahora, cae detrás de {rival}
    ¿Paramos a {yo} en tráfico o esperamos?`, `
    Si entra ahora, vuelve detrás de {rival}. Esperar unas vueltas puede dejarlo con pista libre.
    Saldría pegado a {rival} y ahí se arruina la goma nueva. Unas vueltas más pueden abrir el hueco.
    El plan dice ahora, pero {rival} está justo donde saldría. Estirar cuesta goma; parar, tiempo detrás de otro.`),
  tyres: c(`
    La goma de {yo} no llega
    A {yo} se le termina la goma antes de lo previsto
    El plan de {yo} no cierra: la goma se cae`, `
    El plan la llevaba hasta la vuelta {fin}, pero el muro la ve caer en la {cae}.
    Tenía que durar hasta la vuelta {fin}. Con lo que gasta, en la {cae} se cae.
    La cuenta da vuelta {cae}; el plan pedía la {fin}. Algo hay que cambiar.`),
  wing: c(`
    {yo} tiene roto el alerón delantero
    Alerón delantero roto en el auto de {yo}
    ¿Le cambiamos la trompa a {yo}?`, `
    Pierde {pierde} s por vuelta. Cambiarlo agrega unos 7 s a la parada.
    Son {pierde} s en cada vuelta que siga así. La trompa nueva suma unos 7 s en el cajón.`),
  heat: c(`
    El motor de {yo} está a {grados} grados
    {grados} grados en el motor de {yo}
    Temperatura alta: {yo}, {grados} grados`, `
    Si sigue así, se puede romper antes de la bandera.
    A esta temperatura se come la vida del motor, y puede no llegar.
    Necesita aire o menos exigencia. Ignorarlo es apostar el auto.`),
  swap: c(`
    {yo} viene más rápido que {rival}
    {yo} tiene mejor ritmo que {rival}
    ¿Le pedimos a {rival} que deje pasar a {yo}?`, `
    Está a {dif} s y gira {pierde} s por vuelta mejor. ¿Le pedís a {rival} que lo deje pasar?
    Le saca {pierde} s por vuelta y está a {dif} s. Se puede ordenar el cambio o dejar que corran.
    Son {dif} s de diferencia y {pierde} s por vuelta de ritmo. Trabados, pierden los dos.`),
  swapBack: c(`
    {yo} perdió el puesto con {rival} por la parada
    A {yo} le costó el puesto nuestra parada
    ¿Le devolvemos el lugar a {yo}?`, `
    Fue culpa de los boxes, no del piloto. ¿Le devolvés el lugar?
    El error fue nuestro y {rival} quedó adelante sin pasarlo. Los dos van a mirar lo que hagas.`),
  penalty: c(`
    {yo} tiene que cumplir la sanción
    ¿En qué vuelta cumple la sanción {yo}?`, `
    Hay dos vueltas de plazo. Conviene elegir la que lo deje con menos tráfico.
    Se puede cumplir ahora o en la próxima. La diferencia es dónde vuelve a la pista.`),
  red: c(`
    Bandera roja. ¿Con qué goma relarga {yo}?
    Bandera roja. ¿Qué le ponemos a {yo}?
    Carrera parada. ¿Goma para la relargada de {yo}?`, `
    Quedan {quedan}. El cambio es gratis para todos.
    Faltan {quedan} y nadie pierde tiempo por cambiar. Todos van a elegir de nuevo.`),
  grid: c(`
    Hay agua en el pronóstico. ¿Con qué larga {yo}?
    Puede llover. ¿Goma de largada para {yo}?
    Cielo dudoso. ¿Con qué goma sale {yo}?`, `
    Última oportunidad de cambiar la goma en la grilla.
    Es ahora: cuando se vaya la gente de la grilla, no se toca más.`),
};
