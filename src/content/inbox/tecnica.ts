/**
 * Tarea 11. Variantes de los correos técnicos: 19 claves, 3 variantes cada una.
 * Escrito contra el commit 2aeec34 de main (26-12-2026). Sintaxis de las llaves: src/content/text.ts.
 *
 * TECNICA        asunto y texto. El asunto 1 va con el texto 1, y así.
 * TECNICA_DATOS  por clave: de qué línea sale, qué trae cada variable y qué partes cambian según el caso.
 *
 * CÓMO SE ARMA (el orden importa)
 *   1. Elegir la variante i, de 0 a 2, y usarla para el asunto, el texto y todas las partes.
 *   2. Para cada parte, buscar el primer caso que se cumple («si no» es el último) y reemplazar {parte} por texto[i].
 *      Se reemplaza en la plantilla ANTES de fill(), porque ese texto puede traer variables adentro.
 *      Puede quedar vacío: fill() saca los espacios de más.
 *   3. Llamar a fill() renglón por renglón con las variables, como hace mailText en business/texts.ts.
 *   4. Si la clave tiene «renglon», armar un renglón por piloto con renglon[i] y juntarlos en {lista}.
 *
 * En «vars», «hoy» es la expresión del código que trae ese valor. Vacío: el código no la usa suelta en este correo.
 * «ya existe» quiere decir que el juego ya calcula una variable con ese nombre. Las demás son nombres propuestos.
 * Ningún texto marca el género de quien escribe. El de un piloto sólo aparece con {g:…|…|…}.
 */
export interface Caso { si: string; cuando: string; texto: string[] }
export interface Datos { origen: string; firma: string; condicion?: string; vars: Record<string, { hoy: string; trae: string }>; partes?: Record<string, Caso[]>; renglon?: string[] }

export const TECNICA: Record<string, { subject: string[]; body: string[] }> = {
  // tech/mails.ts:45
  'designDone': {
    subject: [
      'Planos cerrados: {diseno}',
      '{diseno}: cuánto promete y cuándo llega',
      'Ya se fabrica {diseno}',
    ],
    body: [
      'El diseño de {pieza} está terminado y la fábrica ya trabaja en {unidades|unidad|unidades}. La primera entrega es el {fecha}.\n\nEl túnel calcula {ganancia} s por vuelta, con la mejora más clara en {areas}. {confianza}',
      'Terminamos el diseño de {pieza}. En números:\n\n• Mejora prevista: {ganancia} s por vuelta, según el túnel.\n• Dónde se nota: {areas}.\n• En fabricación: {unidades|unidad|unidades}.\n• Primera entrega: {fecha}.\n\n{confianza}',
      '{confianza} La cuenta del túnel es de {ganancia} s por vuelta y sale sobre todo de {areas}.\n\nLos planos de {pieza} ya están en la fábrica. Encargamos {unidades|unidad|unidades} y la primera sale el {fecha}.',
    ],
  },
  // tech/mails.ts:52
  'crashTestFailed': {
    subject: [
      'Ensayo de choque fallido: {parte}',
      'La FIA no aprobó {parte}',
      'Se atrasa {parte}',
    ],
    body: [
      'Sumale unos {dias} días y {monto} al proyecto. {parte} no llegó a absorber la energía que pide la FIA y así no se puede homologar. Vamos a reforzar el laminado y ensayar otra vez.',
      'Falló el ensayo de choque de {parte}. La FIA exige que absorba más energía y, hasta que lo logremos, no hay homologación.\n\n• Qué hacemos: refuerzo del laminado y un ensayo nuevo.\n• Atraso: unos {dias} días.\n• Costo extra: {monto}.',
      'Tenemos que repetir el ensayo de choque de {parte}. En el primero la estructura absorbió menos energía de la necesaria y la FIA no la homologó.\n\nLa solución es agregar refuerzo en el laminado. Entre rehacer la pieza y volver a ensayarla se van unos {dias} días y {monto} que no estaban en el plan.',
    ],
  },
  // tech/mails.ts:60
  'verdictOk': {
    subject: [
      '{piezaCorta}: el túnel tenía razón',
      '{lugar} confirmó los números',
      'Buenas noticias con {pieza}',
    ],
    body: [
      'El túnel decía {prometido} s por vuelta para {pieza} y en {lugar} medimos {real}. Está dentro de lo previsto, así que pasa a ser la especificación de referencia.',
      'En {lugar} cerró todo: {real} s por vuelta con {pieza}, contra {prometido} del túnel. No hace falta corregir nada. De ahora en más partimos de esta especificación.',
      'Revisamos vuelta por vuelta lo que pasó en {lugar} con {pieza}.\n\n• Túnel: {prometido} s por vuelta.\n• Pista: {real} s por vuelta.\n\nLos dos datos coinciden lo suficiente. Esta versión queda como base, y lo próximo se diseña a partir de ella.',
    ],
  },
  // tech/mails.ts:64
  'verdictPartial': {
    subject: [
      '{piezaCorta}: sirve, con menos ganancia',
      '{piezaCorta}: una parte de la mejora no apareció',
      '{piezaCorta} en {lugar}: resultado a medias',
    ],
    body: [
      'La pieza nueva suma {real} s por vuelta. El túnel había dado {prometido}, y la diferencia está sobre todo en {falta}.\n\nLa dejamos en el auto, porque igual mejora. Lo que faltó en {lugar} lo buscamos en la próxima evolución.',
      'Esperábamos {prometido} s por vuelta y en {lugar} salieron {real}. Nos quedamos cortos en {falta}, pero es mejor que lo que teníamos y la pieza sigue en el auto. Ya anotamos lo que falta para la versión que viene.',
      'No es un fracaso, pero tampoco lo que habíamos calculado.\n\n• En el túnel: {prometido} s por vuelta.\n• En {lugar}: {real} s por vuelta.\n• Dónde falta: {falta}.\n\nConviene dejar la pieza en el auto. La próxima evolución va a salir de estos datos.',
    ],
  },
  // tech/mails.ts:68
  'verdictFail': {
    subject: [
      '{piezaCorta}: el túnel se equivocó',
      '{piezaCorta}: mal resultado en {lugar}',
      'Mala noticia sobre {pieza}',
    ],
    body: [
      'En {lugar} vimos que el túnel se equivocó con {pieza}. {resultado}\n\nDesde Autos y piezas podés volver a la versión anterior mientras aerodinámica busca qué pasó. Lo que medimos sirve para corregir el modelo, y el próximo intento va a partir de una base mejor.',
      '{resultado} Eso medimos en {lugar}, y no se parece a lo que prometía el túnel para {pieza}.\n\nLa especificación anterior sigue disponible en Autos y piezas, por si querés usarla hasta que aerodinámica encuentre la causa. Con estos datos ya corregimos el modelo para el próximo intento.',
      'Lo que el túnel prometía para {pieza} no apareció en la pista.\n\n• Medición en {lugar}: {resultado}\n• Qué podés hacer ahora: volver a la especificación anterior desde Autos y piezas.\n• Qué hacemos nosotros: aerodinámica busca la causa y corrige el modelo.\n\nEl trabajo no se tira. El próximo diseño arranca con mejor información.',
    ],
  },
  // tech/mails.ts:73
  'noSpares': {
    subject: [
      'No queda {piezaSola} de repuesto',
      'Falta de repuestos: {piezaSola}',
      'El auto de {piloto} vuelve a una versión anterior',
    ],
    body: [
      'No nos queda ninguna unidad en condiciones de la última especificación. {piloto} va a correr con {anterior} hasta que llegue otra de la fábrica.',
      'El auto de {piloto} sale con {anterior}. No es lo que queríamos, pero se acabaron las unidades de la última versión y la fábrica tiene que hacer otra.',
      'Buscamos en el depósito y no hay más unidades de la última especificación de {piezaSola}.\n\nPor ahora le montamos {anterior} a {piloto}. Cuando la fábrica entregue una nueva, la cambiamos.',
    ],
  },
  // tech/mails.ts:79
  'emergency': {
    subject: [
      'Pieza de emergencia para {piloto}',
      'Urgente: fabricar repuestos de {piezaSola}',
      '{piloto} corre con una pieza reparada',
    ],
    body: [
      'Se nos terminaron los repuestos de {piezaSola}. Anoche los mecánicos armaron lo que pudieron con partes reparadas, así {piloto} tiene con qué correr.\n\nNo esperes un buen rendimiento. Hay que mandar a fabricar repuestos cuanto antes.',
      'Necesitamos repuestos de {piezaSola} ya. El auto de {piloto} sale con una pieza armada durante la noche con partes reparadas. Alcanza para correr, y poco más.',
      'Los mecánicos pasaron la noche trabajando en el auto de {piloto}. No había ningún repuesto de {piezaSola}, así que juntaron partes reparadas y armaron una pieza para poder salir.\n\nVa a aguantar la carrera, pero rinde menos que una normal. Si no entran repuestos a fabricación ahora, nos puede volver a pasar.',
    ],
  },
  // tech/mails.ts:85
  'noMoney': {
    subject: [
      'Proyectos en pausa por falta de caja',
      'Falta plata para seguir desarrollando',
      'Caja insuficiente para desarrollo',
    ],
    body: [
      'No alcanzó la caja para pagar {gasto}. Frenamos los proyectos hasta que entre plata o decidas cancelarlos.',
      'Tenés dos caminos con los proyectos del auto: conseguir fondos o cancelarlos. Mientras tanto quedan parados, porque no hubo con qué pagar {gasto}.',
      'Tocaba pagar {gasto} y no había fondos.\n\nLos proyectos quedaron detenidos y se retoman cuando haya caja. Si preferís liberar ese gasto, podés cancelarlos.',
    ],
  },
  // tech/mails.ts:88
  'launch': {
    subject: [
      'Pretemporada: primer balance del {chasis}',
      'Lo que dejó la pretemporada del {chasis}',
      '{chasis}: ya sabemos qué auto tenemos',
    ],
    body: [
      '{impresion} {fuertes} {flojos}\n\n{total}{decision}',
      '{total} {impresion}\n\nEso sale de comparar los datos de la pretemporada con lo que teníamos calculado. {fuertes} {flojos}{decision}',
      'Terminó la pretemporada y ya hay datos firmes. {impresion} {total} {fuertes} {flojos}{decision}',
    ],
  },
  // tech/mails.ts:96
  'directive': {
    subject: [
      'Directiva técnica sobre {pieza}',
      'Hay que corregir {pieza} por una directiva',
      'Cambió un criterio sobre {pieza}',
    ],
    body: [
      'Con la nueva interpretación del reglamento, una parte del diseño de {pieza} ya no es legal. La corrección entra en la próxima carrera y cuesta unos {perdida} s por vuelta.',
      'El auto pierde unos {perdida} s por vuelta desde la próxima carrera. La causa es una directiva técnica nueva, que deja fuera de norma una parte de {pieza} y obliga a modificar el diseño.',
      'Una solución que hasta ahora se aceptaba en {pieza} dejó de estar permitida.\n\n• Plazo: la próxima carrera.\n• Qué se hace: corregir esa parte del diseño.\n• Qué cuesta: unos {perdida} s por vuelta.',
    ],
  },
  // tech/mails.ts:102
  'atr': {
    subject: [
      'Cupo de ensayos: {pct} %',
      'Túnel y CFD: lo que te corresponde',
      'Período de ensayos aerodinámicos: {pct} %',
    ],
    body: [
      'Tu equipo figura en la posición {pos} de constructores y por eso le corresponde el {pct} %. Son {corridas} corridas de túnel y {cfd} cálculos de CFD para un período de unas ocho semanas. Lo que quede sin usar no pasa al siguiente.',
      'Asignación del período:\n\n• Cupo: {pct} %, por la posición {pos} en constructores.\n• Túnel: {corridas} corridas.\n• CFD: {cfd} cálculos.\n• Duración: unas ocho semanas.\n\nEl saldo no es acumulable.',
      'Quedan habilitadas {corridas} corridas de túnel y {cfd} cálculos de CFD. El período dura unas ocho semanas y no se puede guardar nada para el próximo.\n\nEl cupo es del {pct} %, según la posición {pos} en el campeonato de constructores.',
    ],
  },
  // tech/pu.ts:106
  'puAssigned': {
    subject: [
      'Motor {anioProx}: decidió la FIA',
      '{asignado} nos va a dar el motor',
      'Se venció el plazo para firmar motor',
    ],
    body: [
      'El 1 de junio llegó sin un contrato firmado y la FIA nos asignó a {asignado}, el motorista con menos equipos. Es por un año y al precio máximo: {monto}.\n\nPara elegir nosotros, el acuerdo tiene que estar firmado antes de esa fecha.',
      '{asignado} va a ser nuestro motorista en {anioProx}. No lo elegimos: se venció el plazo y el reglamento obliga al que tiene menos equipos a proveernos.\n\n• Duración: un año.\n• Precio: {monto}, el máximo permitido.\n\nPara poder elegir, había que firmar antes del 1 de junio.',
      'Vamos a pagar {monto} por el motor de {anioProx}, el máximo que permite el reglamento. Como no firmamos antes del 1 de junio, la elección la hizo la FIA: un año con {asignado}, que era el que menos equipos tenía.',
    ],
  },
  // tech/pu.ts:126
  'puAduo': {
    subject: [
      'Ayuda a motoristas (ADUO): entra {motorista}',
      'ADUO: {cantidad} para {motorista}',
      'Nuestro motor está {diferencia} % por debajo del mejor',
    ],
    body: [
      'La medición de la FIA dejó a nuestro motor térmico un {diferencia} % por debajo del mejor. Por eso {motorista} {mejoras}, además de tener más presupuesto y más horas de banco.\n\nLo que corresponde a este año hay que estrenarlo este año: no se guarda.',
      'Vamos a poder mejorar el motor más de lo previsto. {motorista} entró en la ayuda a motoristas atrasados porque su motor térmico quedó un {diferencia} % detrás del mejor en la medición de la FIA.\n\n• Qué suma: {mejoras}.\n• También: más presupuesto y más horas de banco.\n• Límite: lo de este año vence a fin de año.',
      'El dato es de la FIA: al motor térmico le falta un {diferencia} % para alcanzar al mejor. Con esa diferencia, {motorista} entra en la ayuda del reglamento (ADUO) y puede desarrollar más, con otro presupuesto y más tiempo de banco: {mejoras}. Lo que no llegue a estrenarse este año se pierde.',
    ],
  },
  // tech/pu.ts:134
  'puUpgrade': {
    subject: [
      'Mejora de motor: {ganancia} s por vuelta',
      'Nueva especificación de {motorista}',
      '{motorista}: aprobada la evolución del motor',
    ],
    body: [
      'Quedó homologada la evolución del motor térmico de {motorista}. En un circuito medio calculamos unos {ganancia} s por vuelta, y más en los de rectas largas. La vas a tener cuando montes un elemento nuevo.',
      'El próximo elemento nuevo que montes ya trae la mejora del motor térmico. Vale unos {ganancia} s por vuelta en una pista promedio y rinde más donde se va mucho tiempo a fondo.',
      'Hay un motor térmico mejor, pero los que ya están en uso no cambian: entra con el próximo elemento que estrenes.\n\nLa ganancia depende de la pista. En una media son unos {ganancia} s por vuelta; con rectas largas, algo más.',
    ],
  },
  // tech/pu.ts:149
  'puDecide': {
    subject: [
      'Falta el motor para {anioProx}',
      'Motor {anioProx}: hay que firmar antes del 1 de junio',
      '¿Seguimos con {motorista}?',
    ],
    body: [
      'Con {motorista} tenemos contrato hasta fin de este año y para {anioProx} todavía no hay nada firmado. La FIA pide el acuerdo antes del 1 de junio.\n\nSi no elegimos a tiempo, nos toca el motorista con menos equipos y pagamos el precio máximo.',
      'Antes del 1 de junio tiene que estar firmado el motor de {anioProx}. El contrato con {motorista} vence este año. Si no hay firma, la FIA elige por vos: el motorista con menos equipos, al precio máximo.',
      'Te toca elegir el motor de {anioProx}: renovar con {motorista} o cambiar. El contrato de ahora termina con el año.\n\nNo conviene dejarlo para el final. Al equipo que llega al 1 de junio sin acuerdo, la FIA le asigna el motorista que menos equipos tenga, y hay que pagarle el precio máximo.',
    ],
  },
  // tech/pu.ts:150
  'puTwoWeeks': {
    subject: [
      'Motor {anioProx}: quedan dos semanas',
      'Todavía no tenemos motor para {anioProx}',
      'Recordatorio: falta firmar el motor',
    ],
    body: [
      'Si no firmamos el motor de {anioProx} antes del 1 de junio, el motorista lo elige la FIA. Nos quedan dos semanas.',
      'Hay que firmar antes del 1 de junio, y faltan dos semanas. Si llegamos a ese día sin contrato para {anioProx}, elige la FIA y no nosotros.',
      'Te lo recuerdo porque ya queda poco margen: en dos semanas vence el plazo para tener contrato de motor para {anioProx}. El 1 de junio la decisión pasa a la FIA.',
    ],
  },
  // tech/pu.ts:152
  'puOwnDebut': {
    subject: [
      '{propio} entra el año que viene',
      '¿Firmamos con {propio}?',
      '{propio}: primer año en la Fórmula 1',
    ],
    body: [
      '{propio} empieza en {anioProx} y es el motor de la casa. Como somos equipo de fábrica, {cargo}.\n\nNo esperes resultados enseguida, porque un motorista nuevo empieza atrás.',
      'Ya podés firmar con {propio} para {anioProx}. {cargo} Tené en cuenta que debuta: al principio va a estar por detrás de los demás.',
      'Un motorista nuevo arranca atrás, y el nuestro no va a ser la excepción. Aun así, tenelo en cuenta: {propio} debuta en {anioProx} y, como equipo de fábrica, {cargo}.',
    ],
  },
  // tech/pu.ts:216
  'puOwnDelay': {
    subject: [
      'El motor propio debuta recién en {anioDebut}',
      'Atraso en el motor propio',
      'Falta inversión en el motor propio',
    ],
    body: [
      'Corrimos el debut del motor propio un año, a {anioDebut}. Juntamos medio año sin la inversión prevista y el banco de pruebas está parado.',
      'Sin plata no hay ensayos: el banco de pruebas está parado y ya acumulamos medio año sin la inversión que habíamos planificado. El debut pasa a {anioDebut}, un año más tarde.',
      'El nuevo año de debut es {anioDebut}, uno después de lo planeado.\n\nEl motivo es la inversión. Estaba prevista, faltó durante medio año y sin ella el banco de pruebas no funciona.',
    ],
  },
  // tech/pu.ts:224
  'puOwnReady': {
    subject: [
      'Homologamos nuestro motor',
      'Nuestra unidad de potencia ya puede correr',
      'Motor propio: aprobado para {anioDebut}',
    ],
    body: [
      'Ya es oficial: el motor propio corre en {anioDebut}. Nos llevó {anios|año|años} y {monto}.\n\nPor los primeros números, está un poco por debajo de la media. Es esperable en un debut, y desde ahora lo que aprendamos queda para nosotros.',
      'Costó {monto} y {anios|año|años}, pero la homologación salió. Debutamos en {anioDebut}.\n\nTe adelanto algo: los primeros datos lo dejan algo por detrás del promedio. Con un motor nuevo es normal. La diferencia es que, a partir de ahora, el conocimiento queda en el equipo.',
      'El proyecto del motor llegó a la homologación.\n\n• Estreno: {anioDebut}.\n• Tiempo de trabajo: {anios|año|años}.\n• Inversión: {monto}.\n• Nivel inicial: algo menos que la media.\n\nCasi cualquier debut empieza así. Lo bueno es que todo lo que se mejore va a ser nuestro.',
    ],
  },
};

export const TECNICA_DATOS: Record<string, Datos> = {
  'designDone': {
    origen: 'src/core/mgmt/tech/mails.ts:45', firma: 'Dirección técnica',
    vars: {
      diseno: { hoy: 'd.name', trae: 'nombre del diseño, «Piso espec. 3»' },
      pieza: { hoy: 'PART_NAME[d.type]', trae: 'pieza con artículo, «el piso»' },
      unidades: { hoy: 'qty', trae: 'número de unidades encargadas; con 1 cambia solo a singular' },
      fecha: { hoy: 'fecha(readyOn)', trae: 'día y mes de la primera unidad, «14/5»' },
      ganancia: { hoy: 'segundos(gainS)', trae: 'segundos por vuelta según el túnel, «0,12»' },
      areas: { hoy: 'topAreas(d.expected && diffOf(s, d))', trae: 'las dos áreas que más mejoran, «carga en curva lenta y frenada»' },
    },
    partes: {
      confianza: [
        { si: 'conf >= 0.8', cuando: 'túnel y CFD coinciden', texto: [
          'El CFD da lo mismo, así que confío en el número.',
          'Túnel y CFD coinciden.',
          'Esta vez el túnel y el CFD llegaron al mismo resultado.',
        ] },
        { si: 'conf >= 0.65', cuando: 'no llega a 0,8: hay alguna diferencia', texto: [
          'El CFD no da exactamente lo mismo, así que esperaría a verlo en pista.',
          'Hay una diferencia chica entre túnel y CFD, y la tiene que resolver la pista.',
          'El túnel y el CFD quedaron cerca, pero no iguales, así que todavía no lo tomes como seguro.',
        ] },
        { si: 'si no', cuando: 'menos de 0,65: no coinciden', texto: [
          'El CFD da otra cosa: yo no contaría con esa mejora hasta probarla en prácticas.',
          'Túnel y CFD no coinciden. Reservá tiempo en las prácticas para sacarnos la duda.',
          'Antes de que te entusiasmes: el túnel y el CFD no se ponen de acuerdo, y vamos a tener que probar bastante en prácticas.',
        ] },
      ],
    },
  },
  'crashTestFailed': {
    origen: 'src/core/mgmt/tech/mails.ts:52', firma: 'Diseño',
    vars: {
      dias: { hoy: 'days', trae: 'días de atraso, siempre entre 12 y 20' },
      monto: { hoy: 'costM.toFixed(2).replace(\'.\', \',\')', trae: 'costo extra. Conviene dinero(costM), «US$ 250 mil»: el original escribe «0,25 M», sin moneda' },
    },
    partes: {
      parte: [
        { si: 'p.type === \'chassis\'', cuando: 'el proyecto es el chasis', texto: [
          'el chasis',
          'el chasis',
          'el chasis',
        ] },
        { si: 'si no', cuando: 'es la trompa', texto: [
          'la trompa',
          'la trompa',
          'la trompa',
        ] },
      ],
    },
  },
  'verdictOk': {
    origen: 'src/core/mgmt/tech/mails.ts:60', firma: 'Rendimiento en pista',
    condicion: 'd.verdict === \'ok\'',
    vars: {
      piezaCorta: { hoy: 'PART_SHORT[d.type]', trae: 'pieza sin artículo, «Piso»' },
      pieza: { hoy: 'PART_NAME[d.type]', trae: 'PART_NAME[d.type], con artículo, «el piso», «los frenos»' },
      lugar: { hoy: 'lugar(circuit)', trae: 'nombre corto del circuito, «Monza»' },
      real: { hoy: 'segundos(realS)', trae: 'segundos por vuelta medidos en pista' },
      prometido: { hoy: 'segundos(promisedS)', trae: 'segundos por vuelta que daba el túnel' },
    },
  },
  'verdictPartial': {
    origen: 'src/core/mgmt/tech/mails.ts:64', firma: 'Rendimiento en pista',
    condicion: 'd.verdict === \'partial\'',
    vars: {
      piezaCorta: { hoy: 'PART_SHORT[d.type]', trae: 'pieza sin artículo, «Piso»' },
      lugar: { hoy: 'lugar(circuit)', trae: 'nombre corto del circuito' },
      real: { hoy: 'segundos(realS)', trae: 'segundos por vuelta medidos en pista' },
      prometido: { hoy: 'segundos(promisedS)', trae: 'segundos por vuelta que daba el túnel' },
      falta: { hoy: 'topAreas(lostOf(d))', trae: 'las dos áreas donde más faltó' },
    },
  },
  'verdictFail': {
    origen: 'src/core/mgmt/tech/mails.ts:68', firma: 'Dirección técnica',
    condicion: 'si no (d.verdict === \'fail\')',
    vars: {
      piezaCorta: { hoy: 'PART_SHORT[d.type]', trae: 'pieza sin artículo' },
      pieza: { hoy: 'PART_NAME[d.type]', trae: 'PART_NAME[d.type], con artículo' },
      lugar: { hoy: 'lugar(circuit)', trae: 'nombre corto del circuito' },
      real: { hoy: 'segundos(realS)', trae: 'segundos por vuelta medidos, sin signo. Va dentro de {resultado}' },
    },
    partes: {
      resultado: [
        { si: 'realS >= 0', cuando: 'la pieza da algo, pero muy poco', texto: [
          'La mejora real es de sólo {real} s por vuelta.',
          'Ganamos {real} s por vuelta y nada más.',
          'sólo {real} s por vuelta de ganancia.',
        ] },
        { si: 'si no', cuando: 'realS negativo: el auto es más lento', texto: [
          'El auto quedó {real} s por vuelta más lento.',
          'Con la pieza nueva perdemos {real} s por vuelta.',
          '{real} s por vuelta más lento que antes.',
        ] },
      ],
    },
  },
  'noSpares': {
    origen: 'src/core/mgmt/tech/mails.ts:73', firma: 'Dirección deportiva',
    vars: {
      piezaSola: { hoy: 'PART_NAME[type].replace(/^el |^la |^los /, \'\')', trae: 'pieza sin artículo y en minúscula, «alerón delantero», «frenos»' },
      piloto: { hoy: 'driver', trae: 'driverName(s, slot.driverId)' },
      anterior: { hoy: 'old', trae: 'nombre del diseño que se monta en su lugar, «Piso espec. 1»' },
    },
  },
  'emergency': {
    origen: 'src/core/mgmt/tech/mails.ts:79', firma: 'Dirección deportiva',
    vars: {
      piezaSola: { hoy: 'PART_NAME[type].replace(/^el |^la |^los /, \'\')', trae: 'pieza sin artículo y en minúscula' },
      piloto: { hoy: 'driver', trae: 'driverName(s, slot.driverId)' },
    },
  },
  'noMoney': {
    origen: 'src/core/mgmt/tech/mails.ts:85', firma: 'Administración',
    vars: {
      gasto: { hoy: 'what', trae: 'lo que no se pudo pagar. Hoy siempre llega «el desarrollo de esta semana» (tech/develop.ts:286)' },
    },
  },
  'launch': {
    origen: 'src/core/mgmt/tech/mails.ts:88', firma: 'Dirección técnica',
    vars: {
      chasis: { hoy: 'chassis', trae: 'nombre del auto, «SF-26»' },
      fuerte: { hoy: 'ups', trae: 'áreas que salieron mejor. Va dentro de {fuertes}' },
      flojo: { hoy: 'downs', trae: 'áreas que salieron peor. Va dentro de {flojos}' },
      diferencia: { hoy: 'segundos(lapS)', trae: 'segundos por vuelta contra lo previsto, sin signo. Va dentro de {total}' },
    },
    partes: {
      impresion: [
        { si: 'lapS > 0.08', cuando: 'salió mejor que lo previsto', texto: [
          'El {chasis} es mejor de lo que esperábamos.',
          'Es una buena sorpresa.',
          'Da más de lo que marcaban los cálculos.',
        ] },
        { si: 'lapS < -0.08', cuando: 'salió peor que lo previsto', texto: [
          'El {chasis} es peor de lo que decía el simulador.',
          'Es menos de lo que nos prometía el simulador.',
          'En pista no repite lo que hacía en el simulador.',
        ] },
        { si: 'si no', cuando: 'entre -0,08 y 0,08', texto: [
          'El {chasis} se parece mucho a lo que habíamos calculado.',
          'No hubo grandes sorpresas.',
          'Hace más o menos lo que marcaban los cálculos.',
        ] },
      ],
      fuertes: [
        { si: 'ups', cuando: 'hay áreas por encima de lo previsto', texto: [
          'Lo mejor está en {fuerte}.',
          'A favor: {fuerte}.',
          'Se destaca en {fuerte}.',
        ] },
        { si: 'si no', cuando: 'ups vacío', texto: [
          '',
          '',
          '',
        ] },
      ],
      flojos: [
        { si: 'downs', cuando: 'hay áreas por debajo de lo previsto', texto: [
          'Lo que más cuesta es {flojo}.',
          'En contra: {flojo}.',
          'Hay que trabajar en {flojo}.',
        ] },
        { si: 'si no', cuando: 'downs vacío', texto: [
          '',
          '',
          '',
        ] },
      ],
      total: [
        { si: 'lapS > 0.03', cuando: 'a favor', texto: [
          'Sumando todo, la diferencia es de {diferencia} s por vuelta a favor.',
          'El auto está {diferencia} s por vuelta por delante de lo previsto.',
          'La ventaja sobre lo previsto es de {diferencia} s por vuelta.',
        ] },
        { si: 'lapS < -0.03', cuando: 'en contra', texto: [
          'Sumando todo, la diferencia es de {diferencia} s por vuelta en contra.',
          'El auto está {diferencia} s por vuelta por detrás de lo previsto.',
          'Nos faltan {diferencia} s por vuelta para llegar a lo previsto.',
        ] },
        { si: 'si no', cuando: 'entre -0,03 y 0,03', texto: [
          'Sumando todo, la diferencia es mínima.',
          'El auto está casi donde lo esperábamos.',
          'Por vuelta, casi no hay diferencia con lo previsto.',
        ] },
      ],
      decision: [
        { si: 'lapS < -0.08', cuando: 'la misma condición que «peor»', texto: [
          '\n\nHay que definir pronto si seguimos con este concepto o pasamos a otro.',
          '\n\nCon este resultado, tenés que elegir rápido: corregir lo que hay o cambiar de concepto.',
          '\n\nNo hay mucho tiempo para pensarlo: o trabajamos sobre este concepto o empezamos con otro.',
        ] },
        { si: 'si no', cuando: 'no hay nada que decidir', texto: [
          '',
          '',
          '',
        ] },
      ],
    },
  },
  'directive': {
    origen: 'src/core/mgmt/tech/mails.ts:96', firma: 'Departamento técnico de la FIA',
    vars: {
      pieza: { hoy: 'PART_NAME[d.type]', trae: 'pieza con artículo' },
      perdida: { hoy: 'segundos(lossS)', trae: 'segundos por vuelta que se pierden' },
    },
  },
  'atr': {
    origen: 'src/core/mgmt/tech/mails.ts:102', firma: 'FIA',
    vars: {
      pct: { hoy: 'pct', trae: 'porcentaje del cupo, número' },
      corridas: { hoy: 'runs', trae: 'corridas de túnel' },
      cfd: { hoy: 'cfd', trae: 'cálculos de CFD' },
      pos: { hoy: 'pos', trae: 'posición en constructores que se usó para el cupo. Ojo: {pos} ya existe y trae la posición de hoy, así que hay que pasarla' },
    },
  },
  'puAssigned': {
    origen: 'src/core/mgmt/tech/pu.ts:106', firma: 'Motorista',
    vars: {
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene' },
      asignado: { hoy: 'm.x.name', trae: 'motorista asignado. Conviene el nombre corto (motorCorto): hoy sale el modelo del motor, «Ferrari 067/6»' },
      monto: { hoy: 'costM.toFixed(2).replace(\'.\', \',\')', trae: 'precio por el año. Conviene dinero(costM)' },
    },
  },
  'puAduo': {
    origen: 'src/core/mgmt/tech/pu.ts:126', firma: 'Motorista',
    vars: {
      motorista: { hoy: 'm.name', trae: 'nombre corto, ya existe (motorCorto). Hoy el correo usa el modelo del motor' },
      diferencia: { hoy: 'gap.toFixed(1).replace(\'.\', \',\')', trae: 'por ciento por debajo del mejor motor térmico, «4,2»' },
    },
    partes: {
      cantidad: [
        { si: 'extra === 1', cuando: 'una mejora; sólo la usa el asunto 2', texto: [
          'una mejora extra',
          'una mejora extra',
          'una mejora extra',
        ] },
        { si: 'si no', cuando: 'dos mejoras', texto: [
          'dos mejoras extra',
          'dos mejoras extra',
          'dos mejoras extra',
        ] },
      ],
      mejoras: [
        { si: 'extra === 1', cuando: 'una este año y una el que viene', texto: [
          'puede homologar una mejora adicional este año y otra el próximo',
          'una homologación más este año y una el que viene',
          'una homologación extra ahora y otra la temporada que viene',
        ] },
        { si: 'si no', cuando: 'dos y dos', texto: [
          'puede homologar dos mejoras adicionales este año y dos el próximo',
          'dos homologaciones más este año y dos el que viene',
          'dos homologaciones extra ahora y dos la temporada que viene',
        ] },
      ],
    },
  },
  'puUpgrade': {
    origen: 'src/core/mgmt/tech/pu.ts:134', firma: 'Motorista',
    vars: {
      motorista: { hoy: 'm.name', trae: 'nombre corto, ya existe (motorCorto). Hoy el correo usa el modelo del motor' },
      ganancia: { hoy: 'segs(g * 0.018)', trae: 'segundos por vuelta en un circuito medio' },
    },
  },
  'puDecide': {
    origen: 'src/core/mgmt/tech/pu.ts:149', firma: 'Motorista',
    condicion: '20 de abril, si open (no hay nextPu y el contrato vence este año)',
    vars: {
      motorista: { hoy: 's.puMakers[me.pu.pu]?.name ?? \'el motorista\'', trae: 'nombre corto, ya existe (motorCorto). Hoy el correo usa el modelo del motor. Si falta, «el motorista»' },
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene' },
    },
  },
  'puTwoWeeks': {
    origen: 'src/core/mgmt/tech/pu.ts:150', firma: 'Motorista',
    condicion: '18 de mayo, si open',
    vars: {
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene' },
    },
  },
  'puOwnDebut': {
    origen: 'src/core/mgmt/tech/pu.ts:152', firma: 'Motorista',
    condicion: '2 de abril, si el motorista de la casa entra el año que viene y no hay nextPu',
    vars: {
      propio: { hoy: 'own.name', trae: 'nombre del motorista de la casa' },
      anioProx: { hoy: 's.year + 1', trae: 'el año que viene' },
    },
    partes: {
      cargo: [
        { si: 'me.pu.until > s.year', cuando: 'el contrato actual sigue más allá de este año: hay que pagar lo que falta', texto: [
          'podemos firmar, pero hay que pagar lo que resta del contrato de ahora',
          'Como equipo de fábrica podemos hacerlo, aunque habría que pagar lo que queda del contrato actual.',
          'lo tenemos disponible si pagamos lo que falta del contrato vigente',
        ] },
        { si: 'si no', cuando: 'el contrato actual vence este año', texto: [
          'podemos firmar sin pagar nada',
          'Por ser equipo de fábrica, no hay ningún cargo.',
          'lo tenemos disponible sin cargo',
        ] },
      ],
    },
  },
  'puOwnDelay': {
    origen: 'src/core/mgmt/tech/pu.ts:216', firma: 'Motorista',
    vars: {
      anioDebut: { hoy: 'p.entryYear', trae: 'nuevo año de debut, ya corrido un año' },
    },
  },
  'puOwnReady': {
    origen: 'src/core/mgmt/tech/pu.ts:224', firma: 'Motorista',
    vars: {
      anios: { hoy: 'p.entryYear - Number(p.startedOn.slice(0, 4))', trae: 'años entre el inicio del proyecto y el debut, número' },
      monto: { hoy: 'Math.round(p.investedM)', trae: 'inversión total. Conviene dinero(p.investedM)' },
      anioDebut: { hoy: 'p.entryYear', trae: 'año de debut' },
    },
  },
};
