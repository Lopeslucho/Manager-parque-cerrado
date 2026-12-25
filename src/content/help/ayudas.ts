/** Ayudas por tema: qué es, qué cambia en el juego y cuándo mirarlo. Las claves son las de `core/types`. Los nombres están en `labels.ts`. */

/** Atributos de pilotos y de personal. 1 punto de «Una vuelta» o de «Ritmo de carrera» vale unas 0,065 s por vuelta. */
export const ATTR_HELP: Record<string, string> = {
  pace: 'Lo que le saca al auto en una vuelta sola. Define la clasificación: diez puntos son cerca de siete décimas.',
  racePace: 'Lo que sostiene vuelta tras vuelta con el auto pesado. Hay pilotos brillantes el sábado y comunes el domingo, y al revés.',
  tyreMgmt: 'Cuánto le hace durar la goma al mismo ritmo. Vale una parada menos en Barcelona y casi nada en Monza.',
  wet: 'Rendimiento con agua. En un año llueve en pocas carreras, pero en ésas se mezcla todo y puede valer un podio.',
  overtaking: 'Encontrar el hueco y animarse. Importa sobre todo si largás a mitad de grilla.',
  defending: 'Aguantar al de atrás sin perder ritmo ni chocar. Sirve cuando el auto es más lento de lo que dice el puesto.',
  consistency: 'Vueltas parecidas y pocos errores. No sale en los resúmenes y paga los bonos de fin de año.',
  starts: 'La reacción y los primeros metros. Pocos lugares, pero sin gastar goma ni riesgo.',
  energyMgmt: 'Dónde gasta y dónde guarda batería. Con los autos de 2026 define muchos sobrepasos.',
  feedback: 'Qué tan bien explica lo que hace el auto. Achica las dudas de la puesta a punto y ayuda al desarrollo.',
  adaptability: 'Cuánto tarda en entender una pista nueva o un auto distinto. Pesa en los cambios de equipo y de reglamento.',
  composure: 'Lo que pasa cuando hay algo en juego: la última vuelta de la Q3, un rival encima, un título. Baja, trae bloqueos.',
  fitness: 'Resistencia. Se nota en las carreras de calor y en las últimas vueltas. El cansancio del calendario la castiga.',
  potential: 'Hasta dónde puede crecer. Es una estimación de tus ojeadores: mirá el ancho del rango antes que el número.',
  aggression: 'Cuánto arriesga en una pelea. Gana lugares y rompe alerones. No es bueno ni malo: depende de qué te estás jugando.',
  marketability: 'Lo que atrae a marcas y público. Se paga solo cuando buscás patrocinador.',
  aero: 'Ideas para el aire y buen ojo para el túnel. Decide cuánto rinde cada corrida.',
  mech: 'Suspensión, transmisión, todo lo que no es aire. Ayuda en curva lenta y en los pianos.',
  innovation: 'Soluciones que otros no vieron. Sube el techo de cada proyecto y también el riesgo.',
  leadership: 'Que la gente trabaje bien junta. Un área con buena conducción sufre menos cuando los resultados no vienen.',
  strategy: 'Leer la carrera: cuándo parar, a quién cubrir, qué ignorar. Achica el error de los cálculos del muro.',
  communication: 'Decir lo justo en el momento justo. En ingeniería de carrera vale más que saber mucho.',
  negotiation: 'Sacar mejores condiciones a patrocinadores, proveedores y representantes.',
  scouting: 'Ver a un piloto antes que los demás. Los informes salen antes y con el rango más angosto.',
  reliability: 'Trabajo prolijo: menos piezas mal montadas, menos paradas fallidas, menos roturas tontas.',
};

/** Rasgos de personalidad y de manejo. Los nombres evitan suponer el género. */
export const TRAIT_INFO: Record<string, { name: string; text: string; tone: 'bien' | 'mal' | 'segun' }> = {
  rainMaster: { name: 'Especialista en lluvia', text: 'Con pista mojada rinde por encima de su nivel. Cuando todos dudan de la goma, te compra tiempo.', tone: 'bien' },
  qualyBeast: { name: 'Una vuelta bestial', text: 'En clasificación saca una décima que el auto no tiene. Rinde más donde pasar es difícil.', tone: 'bien' },
  tyreWhisperer: { name: 'Cuida las gomas', text: 'Alarga las tandas sin perder ritmo. Te abre estrategias que con otra persona no existen.', tone: 'bien' },
  lateBraker: { name: 'Frena tarde', text: 'Pasa donde otros no, y alguna vez sigue de largo. Prefiere el auto firme adelante.', tone: 'segun' },
  streetFighter: { name: 'Le gustan los muros', text: 'En circuitos callejeros va más rápido y más en calma. Guardale ahí las piezas nuevas.', tone: 'bien' },
  crasher: { name: 'Rompe autos', text: 'Comete más errores caros que la media. Sumá un alerón de repuesto al presupuesto.', tone: 'mal' },
  iceCold: { name: 'Hielo en las venas', text: 'La presión no le cambia el pulso. Ideal para una última vuelta de la Q3 o para definir un campeonato.', tone: 'bien' },
  hothead: { name: 'Se calienta rápido', text: 'Defiende como nadie y el enojo le dura. Cuidado con lo que le digas por radio y con las órdenes de equipo.', tone: 'segun' },
  teamPlayer: { name: 'Juega para el equipo', text: 'Acepta órdenes y se lleva bien con quien tiene al lado. Que no sea siempre el mismo favor.', tone: 'bien' },
  egoist: { name: 'Primero yo', text: 'Mide cada gesto contra el que recibió el otro auto. Convivir cuesta; ganar, a veces, también pide esto.', tone: 'mal' },
  fanFavourite: { name: 'Ídolo de la tribuna', text: 'Atrae patrocinadores y llena la tienda. Dejar ir a alguien así tiene un costo que no figura en el contrato.', tone: 'bien' },
  techSavvy: { name: 'Entiende el auto', text: 'Su devolución acelera la puesta a punto, y maneja mejor la energía. Vale oro en un cambio de reglamento.', tone: 'bien' },
  slowStarter: { name: 'Le cuesta arrancar', text: 'Tarda en encontrar el ritmo en las primeras fechas del año. No firmes nada en abril.', tone: 'mal' },
  rocketStart: { name: 'Larga como nadie', text: 'Gana lugares en los primeros metros, sin gastar goma.', tone: 'bien' },
  comebackKid: { name: 'Remontadas', text: 'Si larga bastante más atrás de lo que le corresponde, corre mejor. Una sanción en la grilla duele menos.', tone: 'bien' },
  moneyDriven: { name: 'Va por la plata', text: 'En la negociación, el sueldo pesa más que el proyecto. Es fácil de convencer y fácil de perder.', tone: 'segun' },
  loyal: { name: 'Leal', text: 'Le cuesta irse de donde recibe buen trato. Escucha menos ofertas de afuera.', tone: 'bien' },
  partyLife: { name: 'Vida nocturna', text: 'Vende bien y descansa poco. El cansancio se le junta en las tandas de tres carreras seguidas.', tone: 'segun' },
  workaholic: { name: 'No para nunca', text: 'Aprende más rápido y mantiene el nivel por más años. También se cansa: obligá a que descanse.', tone: 'bien' },
  politician: { name: 'Sabe moverse', text: 'Usa a la prensa a su favor. Mientras quiera lo mismo que vos, es una ayuda.', tone: 'segun' },
  mediaShy: { name: 'Rehúye los micrófonos', text: 'Las conferencias y los eventos de marca le gastan energía. Repartí esos días.', tone: 'segun' },
  injuryProne: { name: 'Se lesiona fácil', text: 'Un golpe puede costarle más de una carrera. Con alguien así, la reserva no es un lujo.', tone: 'mal' },
  sundaySpecialist: { name: 'Mejor los domingos', text: 'En carrera rinde más que en clasificación. No juzgues por la grilla.', tone: 'bien' },
  consistentPoints: { name: 'Siempre suma', text: 'Pocas carreras en cero. Es quien te sostiene el puesto en constructores.', tone: 'bien' },
  homeHero: { name: 'Se agranda en casa', text: 'En su país va más rápido y larga mejor.', tone: 'bien' },
  mentor: { name: 'Enseña', text: 'Quien comparte equipo y es más joven crece más rápido a su lado, si se llevan bien.', tone: 'bien' },
};

export const PART_HELP: Record<string, string> = {
  frontWing: 'Ordena el aire para todo el auto y lo hace doblar. Es lo primero que se rompe: tené siempre uno de repuesto.',
  rearWing: 'Sostiene la cola y define la velocidad en recta. Conviene tener uno de mucha carga y otro de poca, según la pista.',
  floor: 'La pieza que más rinde y la más difícil de medir. Si el túnel no correlaciona, es la que más decepciona.',
  sidepods: 'Llevan los radiadores y guían el aire hacia atrás. Achicarlos da velocidad y saca margen de temperatura.',
  suspension: 'Agarre en curva lenta, tracción y cuidado de goma. Se nota menos en las fotos que en la vuelta treinta.',
  brakes: 'Frenar más tarde y siempre igual. Pesan en pistas de rectas largas con frenadas fuertes, como Monza o Montreal.',
  gearbox: 'Fiabilidad y peso. Nadie la felicita cuando anda bien, y cuando falla se terminó la carrera.',
  chassis: 'La base de todo: peso y rigidez. Lleva meses, tiene que pasar el ensayo de choque y no se cambia dos veces en el año.',
};

export const FACILITY_HELP: Record<string, string> = {
  windTunnel: 'Un túnel mejor no da más horas: hace que cada corrida diga la verdad. Baja el riesgo de que una pieza no rinda en pista.',
  cfd: 'Acorta la primera etapa de cada proyecto y ajusta las estimaciones. Es la obra más barata con efecto inmediato en el auto.',
  simulator: 'Llegás a la primera práctica con la puesta a punto más cerca, y las piezas nuevas se entienden antes. En fin de semana con sprint vale doble.',
  factory: 'Define cuánto tardan las piezas, cuánto cuestan y cuántas podés hacer a la vez. Si tenés ideas esperando turno, el problema es éste.',
  designOffice: 'Todos los proyectos avanzan más rápido, y el auto del año que viene también. Rinde más cuanto antes la hagas.',
  pitTraining: 'Más parejo y con menos errores en las paradas. Es barato, y un error menos por año ya lo paga.',
  academy: 'Los juveniles crecen más rápido y tu programa les resulta más tentador. Se cosecha en tres o cuatro años.',
  hq: 'Lugar para más ingenieros, mejor ánimo y mejor impresión en los patrocinadores. No hace rápido al auto: hace posible lo demás.',
};

/** Por grupo de `labels.ts`. */
export const MODE_HELP: Record<string, Record<string, string>> = {
  paceMode: {
    1: 'Más de un segundo por vuelta más lento y casi 30 % menos de desgaste. Para llegar como sea o para esperar la lluvia.',
    2: 'Media vuelta de ritmo guardada: pierde medio segundo y cuida la goma un 15 %. Para estirar la tanda.',
    3: 'El ritmo con el que el muro hizo las cuentas.',
    4: 'Casi medio segundo mejor por vuelta y 20 % más de desgaste. Para la vuelta previa a la parada o para abrir un hueco.',
    5: 'Todo, por pocas vueltas: ocho décimas mejor, 45 % más de desgaste y casi el doble de errores.',
  },
  ersMode: {
    recharge: 'Junta batería y pierde velocidad en la recta. Usalo cuando nadie te ataca, un par de vueltas antes de necesitarla.',
    balanced: 'Gasta lo que recupera. Es donde conviene estar casi siempre.',
    push: 'Gasta un poco más de lo que entra. Sirve para acercarse o para la vuelta de entrada a boxes.',
    attack: 'Vacía la batería en dos o tres vueltas para pasar. Si no pasás, quedás sin nada para defenderte.',
    defend: 'Guarda la energía para las rectas donde te pueden pasar. Cuesta tiempo de vuelta.',
  },
  fightMode: {
    safe: 'Si el rival se mete, le deja lugar. Menos sobrepasos y muchos menos toques. Para cuidar puntos.',
    normal: 'Pelea lo razonable y levanta si no llega.',
    aggressive: 'Se tira desde más lejos y cierra la puerta más tarde. Más pases, y una vez y media el riesgo de tocarse.',
  },
  liftCoast: { 0: 'Frena donde siempre.', 1: 'Levanta apenas antes: enfría y ahorra casi sin costo.', 2: 'Levanta bastante antes. Ahorra nafta y frenos, y te acerca al de atrás.', 3: 'Para llegar justo de nafta o con los frenos al límite. Cuesta varias décimas.' },
  teamOrders: {
    none: 'Corren entre ellos. Es lo más limpio para el ánimo y lo más caro cuando se tocan.',
    situational: 'Se ordena sólo si hay algo importante en juego. Pide explicar bien cada caso.',
    firstDriver: 'Uno tiene prioridad en estrategia y en pista. Ordena los puntos; el otro empieza a mirar para afuera.',
  },
  runProgram: {
    setup: 'Tandas cortas con cambios en el medio. Es la que más ayuda a acercarse a la puesta a punto.',
    longRun: 'Diez vueltas o más con nafta de carrera. Dice cuánto dura la goma y ordena la estrategia.',
    qualiSim: 'Goma blanda y poca nafta. Le da confianza al piloto y muestra dónde están los demás.',
    tyreTest: 'Dos compuestos, uno atrás del otro. Útil cuando no se sabe si la dura sirve para algo.',
    aeroTest: 'Vueltas a velocidad constante, con sensores. Valida una pieza nueva y no prepara nada de la carrera.',
    startPractice: 'Dos o tres largadas al final de la hora. Poco tiempo por algo que define la primera vuelta.',
    installation: 'Salir, dar una vuelta y entrar, para ver que no pierde nada.',
  },
  projectFocus: {
    peak: 'Todo al rendimiento. Es lo que más promete y lo que más falla.',
    balanced: 'Sin nada que brille y sin sorpresas feas.',
    reliability: 'La pieza rinde parecido y se rompe menos.',
    weight: 'Los kilos que se sacan sirven en todas las pistas y no dependen de la correlación.',
    following: 'Para correr atrás de otros. Rinde a mitad de grilla y no se nota en la clasificación.',
    tyres: 'Menos castigo a la goma. Se cobra en las tandas largas.',
  },
  ambition: { minor: 'Poco riesgo, poco plazo, poca ganancia. Suma si no parás de hacerlas.', major: 'La mejora de verdad del año. Dos o tres meses, y conviene estrenarla en un fin de semana sin sprint.', concept: 'Empezar de otra idea. Puede cambiarte el año, para cualquiera de los dos lados.' },
};

export const COMPOUND_HELP: Record<string, string> = {
  C1: 'El más duro. Va a pistas que destrozan la goma, como Silverstone o Lusail. Tarda en calentar.',
  C2: 'Duro y confiable. En pistas rápidas suele ser la goma de carrera.',
  C3: 'El del medio, el que más se usa en el año. Según la pista, puede ser la dura o la blanda del fin de semana.',
  C4: 'Blando, con buen agarre y vida corta donde hay curvas rápidas. En callejeros aguanta sorprendentemente bien.',
  C5: 'El más blando de 2026. Para callejeros y pistas lisas, donde la goma casi no sufre.',
  C6: 'Todavía más blando. Vuelve en 2027 para abrir estrategias donde nadie paraba dos veces.',
  S: 'La blanda de esta pista. Agarra desde la primera vuelta y se cae antes que ninguna.',
  M: 'La media de esta pista. Buena para largar cuando no se sabe qué va a pasar.',
  H: 'La dura de esta pista. Una o dos vueltas para que entre en temperatura, y después dura.',
  I: 'Para pista húmeda. Si aparece la línea seca, se recalienta en pocas vueltas.',
  W: 'Para mucha agua. Es la única con la que se puede correr cuando hay charcos de verdad, y la más lenta cuando no los hay.',
};

/** Áreas del auto y de la unidad de potencia. */
export const AREA_HELP: Record<string, string> = {
  aeroLow: 'Carga en curvas lentas, por debajo de 120 km/h. Manda en Mónaco, Hungría y Singapur.',
  aeroMid: 'Carga en curvas medias, que están en todas las pistas. Si no sabés qué mejorar, es una apuesta segura.',
  aeroHigh: 'Carga en curvas rápidas. Define Silverstone, Suzuka y Spa.',
  dragEff: 'Cuánto corre en la recta sin perder carga. Pesa en Monza, Bakú y Las Vegas.',
  mech: 'Agarre que no viene del aire: suspensión, tracción y pianos. Es lo que queda cuando se va lento.',
  brakes: 'Potencia y constancia al frenar. Frenos inestables traen bloqueos y gomas arruinadas.',
  tyreDeg: 'Cuánto cuida la goma. Rinde poco el sábado y mucho en la segunda mitad de cada tanda.',
  tyreWarm: 'Qué tan rápido calienta la goma. Ayuda en la clasificación, con frío y después de un auto de seguridad.',
  cooling: 'Margen de temperatura. Con poco, hay que abrir la carrocería en las pistas de calor o de altura, y se pierde en la recta.',
  following: 'Cuánto pierde detrás de otro auto. Si largás a mitad de grilla, es de lo que más conviene mejorar.',
  reliability: 'La chance de llegar. Cada punto que falta aparece algún domingo como abandono.',
  weightOver: 'Kilos por encima del mínimo. Diez kilos son unas tres décimas por vuelta en cualquier pista. Cero es lo ideal.',
  icePower: 'Fuerza del motor de nafta. Es lo que queda cuando se vacía la batería.',
  ersDeploy: 'Cuánto y hasta qué velocidad empuja la parte eléctrica.',
  ersHarvest: 'Cuánta energía recupera por vuelta. En pistas de pocas frenadas separa a los buenos de los demás.',
  driveability: 'Que la fuerza llegue sin golpes. Ayuda a salir de curva lenta y cuida la goma trasera.',
  fuelEff: 'Menos consumo es largar más liviano: gana tiempo desde la primera vuelta.',
  weight: 'Kilos del motor. Se notan en cada curva y en cuánto podés repartir el lastre.',
};

/** Qué hace cada puesto en el juego. */
export const ROLE_HELP: Record<string, string> = {
  technicalDirector: 'Marca el rumbo del auto. Un buen nombre acá mejora todos los proyectos a la vez.',
  headAero: 'Decide qué se prueba en el túnel. Con horas contadas, elegir bien vale más que probar mucho.',
  chiefDesigner: 'Convierte las ideas en piezas que se pueden fabricar y que no se rompen.',
  headPerformance: 'Lee los datos del fin de semana y dice por qué el auto anda como anda.',
  headStrategy: 'Arma los planes y sostiene los cálculos del muro. Con lluvia se nota la diferencia.',
  sportingDirector: 'Reglamento, comisarios y organización en pista. Evita sanciones tontas.',
  raceEngineer: 'La voz en la oreja del piloto. Importa tanto que sepa como que se entiendan.',
  pitCrewChief: 'Entrena y ordena las paradas. Menos errores antes que más velocidad.',
  commercialDirector: 'Consigue y cuida patrocinadores. Se paga con el primer contrato bueno.',
  academyDirector: 'Elige y acompaña a los juveniles.',
  scout: 'Viaja, mira y escribe informes. Sin ojeo se ficha por el apellido.',
  headPU: 'Lleva el programa de motores: potencia, fiabilidad y cupos.',
};
