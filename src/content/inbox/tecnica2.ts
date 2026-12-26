/**
 * Tarea 11, complemento. Variantes de los correos técnicos que no pasan por el objeto mail: 5 claves, 3 variantes cada una.
 * Escrito contra el commit 71e5ef1 de main (26-12-2026). Sintaxis de las llaves: src/content/text.ts.
 *
 * TECNICA2        asunto y texto. El asunto 1 va con el texto 1, y así.
 * TECNICA2_DATOS  por clave: de qué línea sale, qué trae cada variable y qué partes cambian según el caso.
 *
 * CÓMO SE ARMA (el orden importa)
 *   1. Elegir la variante i, de 0 a 2, y usarla para el asunto, el texto y todas las partes.
 *   2. Para cada parte, buscar el primer caso que se cumple («si no» es el último) y reemplazar {parte} por texto[i].
 *      Se reemplaza en la plantilla ANTES de fill(), porque ese texto puede traer variables adentro.
 *      Puede quedar vacío: fill() saca los espacios de más.
 *   3. Llamar a fill() renglón por renglón con las variables, como hace mailText en business/texts.ts.
 *
 * En «vars», «hoy» es la expresión del código que trae ese valor. Vacío: el código no la usa suelta en este correo.
 * «ya existe» quiere decir que el juego ya calcula una variable con ese nombre. Las demás son nombres propuestos.
 * Ningún texto marca el género de quien escribe. El de un piloto sólo aparece con {g:…|…|…}.
 */
export interface Caso { si: string; cuando: string; texto: string[] }
export interface Datos { origen: string; firma: string; condicion?: string; vars: Record<string, { hoy: string; trae: string }>; partes?: Record<string, Caso[]> }

export const TECNICA2: Record<string, { subject: string[]; body: string[] }> = {
  // tech/nextcar.ts:108
  'conceptOpen': {
    subject: [
      'Concepto del auto {anioProx}: tres opciones',
      '¿Qué auto queremos para {anioProx}?',
      'Auto {anioProx}: falta elegir el rumbo',
    ],
    body: [
      'Necesito que elijas el concepto del auto {anioProx}. Hay tres caminos:\n\n• Romper con todo: puede llevarnos arriba, pero funciona en una ventana chica. Si falla, el túnel nos va a dar datos equivocados durante medio año.\n• Evolucionar lo que hay: seguir desarrollando lo que ya entendemos.\n• Ir a lo seguro: barato y confiable, con menos margen para crecer.\n\nTenés hasta fin de octubre, y conviene no esperar: cada semana que ganamos es trabajo que se aprovecha. Si acertamos, lo vamos a saber recién en la pretemporada.',
      'A fin de octubre se cierra la decisión sobre el auto {anioProx}. Cuanto más tarde elijas, menos semanas útiles nos quedan.\n\nLo más ambicioso tiene mucho techo y poco margen de error: puede meternos en la pelea o dejarnos medio año trabajando con datos falsos del túnel. Lo más barato es confiable, pero tiene menos para crecer. En el medio está la evolución del auto que ya conocemos.\n\nNinguno se puede comprobar antes de la pretemporada.',
      'Para avanzar con el auto {anioProx} me falta una respuesta tuya: cuánto riesgo querés correr.\n\nCon mucho riesgo, buscamos pelear arriba con un auto difícil de poner a punto, y si sale mal el túnel nos engaña por medio año. Con riesgo medio, mejoramos lo que ya entendemos. Con poco, gastamos menos y tenemos un auto confiable, aunque con menos para crecer.\n\nHay tiempo hasta fin de octubre. Si lo definís pronto, tenemos más semanas de trabajo. El resultado se ve en la pretemporada.',
    ],
  },
  // tech/nextcar.ts:113
  'conceptChosen': {
    subject: [
      'Auto {anioProx}: elegimos el concepto',
      'El concepto del auto {anioProx} ya está definido',
      'Decidimos el auto {anioProx} sin tu respuesta',
    ],
    body: [
      'Se venció el plazo y había que encargar los moldes, así que lo resolvimos en la dirección técnica. {concepto}',
      '{concepto}\n\nNo esperamos más tu respuesta porque los moldes se encargan ahora.',
      'Esperamos todo lo que pudimos. Ahora hay que pedir los moldes, y sin una definición tuya la tomamos nosotros.\n\n{concepto}',
    ],
  },
  // tech/facilities.ts:111
  'facilityDone': {
    subject: [
      'Terminó la obra en {instalacion}',
      '{instalacion} sube a nivel {nivel}',
      'Fin de obra: nivel {nivel} en {instalacion}',
    ],
    body: [
      'Ya está hecha la obra: {instalacion} pasó a nivel {nivel}. {efecto}',
      '{efecto}\n\nEso es lo que te da {instalacion} en nivel {nivel}. La obra ya terminó.',
      'Los trabajos en {instalacion} terminaron y ya no complican el día a día. Quedó en nivel {nivel}.\n\n{efecto}',
    ],
  },
  // tech/facilities.ts:132
  'facilityDown': {
    subject: [
      'Perdimos un nivel en {instalacion}',
      '{instalacion} quedó en nivel {nivel}',
      'Faltó mantenimiento en {instalacion}',
    ],
    body: [
      'Por falta de mantenimiento, {instalacion} bajó a nivel {nivel}. Para recuperar lo perdido hay que pagar una obra.',
      'No se mantuvo como hacía falta y ahora se nota: {instalacion} perdió un nivel. Eso ya no se arregla con mantenimiento, hace falta una obra nueva.',
      'Si querés volver al nivel anterior en {instalacion}, hay que hacer una obra. El estado llegó a ser tan malo que perdimos un nivel, y hoy está en {nivel}.\n\nEs lo que pasa cuando el mantenimiento queda corto durante mucho tiempo.',
    ],
  },
  // tech/facilities.ts:134
  'facilityWorn': {
    subject: [
      'Mantenimiento pendiente: {instalacion}',
      'Se está deteriorando {instalacion}',
      '{instalacion} necesita mantenimiento',
    ],
    body: [
      '{instalacion} está por debajo de la mitad de su estado y ya rinde menos. Con lo que se paga hoy de mantenimiento, va a seguir empeorando.',
      'Lo que se paga de mantenimiento no alcanza. El estado de {instalacion} ya bajó de la mitad y se nota en el rendimiento.\n\nPara frenar la caída hay que cubrir mejor ese gasto.',
      'Todavía hay tiempo de corregirlo: {instalacion} rinde menos porque su estado cayó a menos de la mitad. Si el gasto en instalaciones sigue igual, la baja continúa.',
    ],
  },
};

export const TECNICA2_DATOS: Record<string, Datos> = {
  'conceptOpen': {
    origen: 'src/core/mgmt/tech/nextcar.ts:108', firma: 'Dirección técnica',
    condicion: 'm === 7: se manda en julio si todavía no hay concepto elegido',
    vars: {
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene, ya existe' },
    },
  },
  'conceptChosen': {
    origen: 'src/core/mgmt/tech/nextcar.ts:113', firma: 'Dirección técnica',
    condicion: 'm >= 11: noviembre, y nadie eligió',
    vars: {
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene, ya existe' },
    },
    partes: {
      concepto: [
        { si: 't.nextCar.concept!.id === \'balanced\'', cuando: 'alcanzó la plata para el equilibrado', texto: [
          'Vamos con una evolución equilibrada del auto actual.',
          'Seguimos por la línea equilibrada: evolucionar lo que tenemos.',
          'El auto nuevo va a ser una evolución equilibrada del actual.',
        ] },
        { si: 'si no', cuando: 'quedó \'safe\': no alcanzó para el equilibrado', texto: [
          'Con la caja que hay, sólo alcanzó para un concepto conservador, basado en el auto actual.',
          'Elegimos un concepto conservador sobre la base del auto de este año, porque no había plata para otra cosa.',
          'El auto nuevo va a ser conservador, con la base del actual. Con esta caja no había margen para más.',
        ] },
      ],
    },
  },
  'facilityDone': {
    origen: 'src/core/mgmt/tech/facilities.ts:111', firma: 'Dirección técnica',
    vars: {
      instalacion: { hoy: 'art(key)', trae: 'instalación con artículo, «el túnel de viento», «la fábrica»' },
      nivel: { hoy: 'f.level', trae: 'nivel nuevo, número de 2 a 10' },
      efecto: { hoy: 'EFFECT[key](facLevel(t, key))', trae: 'una o dos frases completas, con punto. Ya cambian según la instalación y el nivel: ver EFECTO_CASOS' },
    },
  },
  'facilityDown': {
    origen: 'src/core/mgmt/tech/facilities.ts:132', firma: 'Operaciones',
    condicion: 'f.condition <= 12 && f.level > 1',
    vars: {
      instalacion: { hoy: 'art(k)', trae: 'instalación con artículo' },
      nivel: { hoy: 'f.level', trae: 'nivel en el que quedó, ya descontado' },
    },
  },
  'facilityWorn': {
    origen: 'src/core/mgmt/tech/facilities.ts:134', firma: 'Operaciones',
    condicion: 'si no, before >= 50 && f.condition < 50',
    vars: {
      instalacion: { hoy: 'art(k)', trae: 'instalación con artículo' },
    },
  },
};

/**
 * Qué puede traer {efecto} en facilityDone. Es sólo referencia: el texto ya está en EFFECT (tech/facilities.ts) y también lo usa la ficha
 * de la instalación, así que conviene llamarlo y no copiarlo. l = facLevel(t, key), que al terminar la obra es el nivel nuevo.
 * «mejor / peor / igual»: pctVs(m) dice «un N % mejor que un equipo medio», «un N % peor…» o «como un equipo medio», según el signo de m - 1.
 */
export const EFECTO_CASOS: Record<string, { frase: string; cambia: string[] }> = {
  windTunnel: { frase: 'Riesgo de que una pieza no correlacione: {n} puntos de cada cien respecto de un túnel de nivel 7. Cada corrida rinde {m}.', cambia: ['n = -4,5 × (l - 7), con signo', 'm = pctVs(1 + 0,035 × (l - 7)): peor si l < 7, igual si l es 7, mejor si l > 7'] },
  cfd: { frase: 'La etapa de cálculo va {m} y las estimaciones salen {x} ajustadas.', cambia: ['m = pctVs(1 + 0,05 × (l - 6)): peor si l < 6, igual si l es 6, mejor si l > 6', 'x = «más» si l >= 6; si no, «menos»'] },
  simulator: { frase: 'La puesta a punto arranca {x} de lo ideal y las piezas se validan en pista {m}.', cambia: ['x = «cerca» si l >= 6; si no, «lejos»', 'm = pctVs(1 + 0,05 × (l - 6))'] },
  factory: { frase: 'Una pieza tarda {p} y podés tener {c} en producción sin atrasarte.', cambia: ['p = pctDays(1,42 - 0,06 × l): «un N % más que el plazo normal» si l < 7, «el plazo normal» si l es 7, «un N % menos…» si l > 7', 'c = factoryCapacity(l), número'] },
  designOffice: { frase: 'Los ingenieros rinden {m} y el auto del año que viene avanza al mismo ritmo.', cambia: ['m = pctVs(1 + 0,03 × (l - 6))'] },
  pitTraining: { frase: 'El plantel de boxes entrena {x}: menos errores y paradas más parejas.', cambia: ['x = «con material de primera» si l >= 6; si no, «con lo justo»'] },
  academy: { frase: 'Los juveniles crecen {x} y elegir tu academia les resulta {y}.', cambia: ['x = «más rápido» si l >= 6; si no, «despacio»', 'y = «tentador» si l >= 7; si no, «una opción más»'] },
  hq: { frase: 'Entran hasta {n} ingenieros. También pesa en el ánimo de la fábrica y en las visitas de patrocinadores.', cambia: ['n = engineerCapacity(l), número'] },
};
