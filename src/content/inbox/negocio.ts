/**
 * Variantes de los correos de negocios. Mismas claves y mismo orden que MAIL en src/core/mgmt/business/texts.ts.
 * El asunto 1 va con el texto 1, y así. El texto original del motor es una variante más. Los usa `mailText` (texts.ts) por el banco `mails`.
 */
export const NEGOCIO: Record<string, { subject: string[]; body: string[] }> = {
  // ── Patrocinio
  'sponsorOffer': {
    subject: [
      'Propuesta de {patrocinador} por «{lugar}»',
      'Nueva oferta de patrocinio: {patrocinador}',
      '{patrocinador} espera una respuesta',
    ],
    body: [
      '{patrocinador} pone {monto} por año hasta {hasta} por el lugar «{lugar}». A cambio, los pilotos hacen {eventos} {n:eventos|acto|actos} por temporada.\n\nHay que contestar en {dias} días. Si pedimos más, cada ronda les quita interés.',
      'Te resumo lo que ofrece {patrocinador}:\n\n• Lugar: {lugar}.\n• Pago: {monto} por año, hasta {hasta}.\n• Pilotos: {eventos} {n:eventos|acto|actos} por temporada.\n• Vence: en {dias} días.\n\nEl precio se puede negociar, pero cada ronda los enfría un poco.',
      'Tenés {dias} días para responderle a {patrocinador}. Antes de mirar la plata, mirá la agenda: quieren a los pilotos en {eventos} {n:eventos|acto|actos} por temporada.\n\nPagan {monto} por año hasta {hasta}, por el lugar «{lugar}». Si te parece poco, pedimos más. Eso sí, no muchas veces, porque con cada contraoferta se entusiasman menos.',
    ],
  },
  'sponsorRenew': {
    subject: [
      'Propuesta de renovación de {patrocinador}',
      '{patrocinador} se quiere quedar',
      'Dos meses para renovar con {patrocinador}',
    ],
    body: [
      '{patrocinador} ofrece {monto} por año para seguir hasta {hasta}. El contrato actual es de {antes} y termina a fin de año.\n\nHay dos meses para firmar. Después, el lugar queda libre en enero.',
      '{patrocinador} pidió renovar. El contrato de hoy se termina con el año.\n\n• Pagan ahora: {antes} por año.\n• Ofrecen: {monto} por año.\n• Hasta: {hasta}.\n\nTenemos dos meses para cerrar. Si se nos pasan, en enero hay que vender ese lugar de nuevo.',
      'Si en dos meses no firmamos con {patrocinador}, en enero ese lugar queda vacío. El contrato de ahora llega hasta fin de año.\n\nPara seguir hasta {hasta} proponen {monto} por año. Compará con los {antes} que pagan hoy y decime si lo cerramos.',
    ],
  },
  'sponsorNoRenew': {
    subject: [
      'Se va {patrocinador}',
      '{patrocinador} se baja a fin de año',
      'Hay que vender «{lugar}»',
    ],
    body: [
      'El lugar «{lugar}» queda libre desde enero. {patrocinador} nos avisó que no sigue cuando termine el contrato. Te sugiero empezar a venderlo ya.',
      '{patrocinador} cumple el contrato y no sigue. Cuanto antes ofrezcamos el lugar «{lugar}», mejor: desde enero no lo paga nadie.',
      'Nos llamaron de {patrocinador} para decirnos que no van a renovar. El contrato se respeta hasta el final.\n\nCon eso, «{lugar}» pasa a estar disponible en enero. Conviene salir a buscar otra marca ahora y no esperar al cierre de la temporada.',
    ],
  },
  'sponsorWarn': {
    subject: [
      'Reclamo de {patrocinador}',
      'Podemos perder a {patrocinador}',
      '{patrocinador} quiere ver cambios',
    ],
    body: [
      'Tuvimos una llamada incómoda con {patrocinador}. El reclamo principal es por {causa}.\n\nTienen una cláusula para irse antes de que termine el contrato y, si esto sigue así, la pueden usar. Ayudaría que los visites o que llegue un buen resultado.',
      '{patrocinador} tiene una salida anticipada en el contrato y la puede usar si no mejoramos pronto. La queja: {causa}.\n\nUn buen resultado ayuda. Una visita tuya, también.',
      'Si tenés un hueco en la agenda, andá a ver a {patrocinador}. Llamaron molestos y hay algo que les pesa más que el resto: {causa}.\n\nUn buen fin de semana en la pista también suma. Lo que no conviene es dejarlo pasar, porque el contrato les da una salida anticipada si no ven una mejora pronto.',
    ],
  },
  'sponsorLeft': {
    subject: [
      '{patrocinador} se fue',
      'Salida anticipada de {patrocinador}',
      'Un lugar vacío en el auto',
    ],
    body: [
      '{monto} por año menos: {patrocinador} activó la cláusula de bajo rendimiento y se fue. Quedó un lugar vacío en el auto.',
      'El contrato con {patrocinador} terminó hoy. Tenían una cláusula que les permitía salir si el rendimiento era bajo, y la usaron.\n\nDejamos de recibir {monto} por año y nos queda un espacio sin vender en el auto.',
      'Nos llegó la notificación de {patrocinador}: rescinden por bajo rendimiento, como les permite el contrato.\n\nEl lugar que ocupaban queda vacío. También se va su aporte, que era de {monto} por año.',
    ],
  },
  'sponsorBroke': {
    subject: [
      '{patrocinador} entró en concurso',
      'Perdimos el pago de {patrocinador}',
      'Sacamos a {patrocinador} del auto',
    ],
    body: [
      '{patrocinador} está en concurso de acreedores y no va a pagar los {monto} anuales que faltaban. Ya sacamos el logo.',
      'No contemos más con los {monto} anuales de {patrocinador}. La empresa entró en concurso de acreedores y dejó de pagar lo que quedaba del contrato.\n\nEl logo ya no está en el auto.',
      'Desde hoy el auto corre sin el logo de {patrocinador}. La empresa dejó de pagar y se presentó en concurso de acreedores.\n\nFaltaban {monto} anuales. No los vamos a cobrar.',
    ],
  },
  'sponsorSettle': {
    subject: [
      'Cierre del año con los patrocinadores',
      'Objetivos de patrocinio: cuentas del año',
      'Primas y penalidades del año',
    ],
    body: [
      'Entraron {prima} en primas y salieron {multa} en penalidades. Cumplimos {n} {n:n|objetivo|objetivos} y fallamos en {malos}.',
      'Así quedaron los objetivos que pedían las marcas:\n\n• Cumplidos: {n}.\n• Fallados: {malos}.\n• Primas cobradas: {prima}.\n• Penalidades pagadas: {multa}.',
      'Ya está cerrada la cuenta de objetivos con los patrocinadores. Llegamos a {n} y no llegamos a {malos}.\n\nPor lo cumplido cobramos {prima}. Por lo demás tuvimos que pagar {multa}.',
    ],
  },
  'commitWarn': {
    subject: [
      'Te {n:dias|queda|quedan} {dias} {n:dias|día|días} para cumplir',
      'Compromiso pendiente',
      'Un plazo que se termina',
    ],
    body: [
      '{texto} El plazo está por vencer.',
      'En {dias} {n:dias|día|días} vence algo que quedó pendiente.\n\n{texto}',
      'Va un recordatorio, porque el plazo vence en {dias} {n:dias|día|días}. {texto}\n\nEl detalle está en tu lista de compromisos.',
    ],
  },
  'sponsorEvent': {
    subject: [
      'Pedido de {patrocinador}: un acto más',
      '{patrocinador} quiere a uno de tus pilotos',
      'Acto con clientes de {patrocinador}',
    ],
    body: [
      'Necesitamos a uno de tus pilotos {cuando} para una presentación con clientes. Sabemos que no estaba previsto y que cae cerca del {gp}.\n\nPor contrato no están obligados. Igual lo vamos a tener en cuenta.',
      'Tenemos una presentación con clientes {cuando} y nos gustaría contar con uno de tus pilotos. Es un acto fuera del plan, con el {gp} cerca.\n\nPodés decir que no, porque el contrato no lo exige. A nosotros no nos va a dar lo mismo.',
      'El {gp} está cerca y sabemos que la agenda viene cargada. Aun así te pedimos un rato de uno de tus pilotos {cuando}.\n\nSería para una presentación con clientes que no figuraba en el plan. El contrato no los obliga, y la respuesta la vamos a recordar.',
    ],
  },
  // ── Directorio
  'welcome': {
    subject: [
      'Te damos la bienvenida a {equipo}',
      'Lo que esperamos de vos en {equipo}',
      'Tu primer día en {equipo}',
    ],
    body: [
      'Ya estás al frente de {equipo}. Para este año te pedimos {objetivo}. A futuro, el objetivo es {largo}.\n\n{aporte}. No miramos promesas: vamos a comparar el puesto que consigas con el que le corresponde al auto.',
      'Te vamos a evaluar con una sola cuenta: el puesto que lográs contra el que debería lograr el auto. Las promesas no entran.\n\n• Meta de este año: {objetivo}.\n• Meta a futuro: {largo}.\n\n{aporte}.',
      '{aporte}. Te lo contamos primero porque condiciona todo lo demás.\n\nLa meta de esta temporada es {objetivo}. A más largo plazo queremos {largo}. Nos importa dónde terminás en relación con el auto que tenés, y eso pesa más que cualquier promesa.',
    ],
  },
  'goals': {
    subject: [
      'Qué te pedimos en {anio}',
      'Ya están las metas de {anio}',
      'Objetivos de la temporada {anio}',
    ],
    body: [
      'Para {anio} te pedimos {objetivo}. La idea a más largo plazo es {largo}.\n\n{aporte}. Si algo no te cierra, plantealo ahora.',
      'Este es el momento de discutir las metas, porque después quedan firmes.\n\n• Este año: {objetivo}.\n• En el futuro: {largo}.\n\n{aporte}.',
      '{aporte}. Sobre esa base el directorio fijó el objetivo de {anio}: {objetivo}.\n\nTambién miramos más lejos. En los próximos años queremos {largo}. Leelo con calma y, si tenés objeciones, hacelas antes de aceptar.',
    ],
  },
  'goalsNew': {
    subject: [
      'Dos metas para empezar',
      'Con quién nos vamos a medir',
      'Lo que le pedimos a un equipo nuevo',
    ],
    body: [
      'Para {anio} queremos que el auto llegue a la meta en al menos {fin} de cada 10 largadas y que el equipo termine adelante de {rival}.\n\nEs la medida de un equipo que recién arranca. Si preferís compararte con otro rival, cambialo ahora, porque después queda fijo.',
      'Proponemos a {rival} como rival de referencia: en {anio} hay que terminar adelante de ellos en la tabla. Podés elegir otro, pero sólo ahora.\n\nLa segunda meta es llegar. A un equipo nuevo le pedimos ver la bandera a cuadros en {fin} de cada 10 largadas, como mínimo.',
      'No vamos a pedirte lo mismo que a un equipo con años en la categoría. En {anio} alcanza con esto:\n\n• Llegadas: {fin} de cada 10 largadas, o más.\n• Tabla: quedar adelante de {rival}.\n\nEl rival se puede cambiar en este momento y no más adelante.',
    ],
  },
  'goalsReview': {
    subject: [
      'Nueva meta después de los ensayos',
      'Corregimos el objetivo',
      'El auto está {puesto}.º, según los ensayos',
    ],
    body: [
      'Cambiamos la meta: ahora es {objetivo}. Por lo que se vio en los ensayos, estimamos que el auto está {puesto}.º en la parrilla.',
      'Con los ensayos terminados ya sabemos mejor qué auto tenemos. Nuestra cuenta lo pone {puesto}.º entre todos.\n\nEl objetivo se ajusta a eso. Desde hoy es {objetivo}.',
      'La meta anterior se fijó antes de ver el auto en pista. Los ensayos nos dieron otra referencia: calculamos que está {puesto}.º en la parrilla.\n\nPor eso te pedimos algo distinto para esta temporada: {objetivo}.',
    ],
  },
  'goalsLowerOk': {
    subject: [
      'Bajamos la meta',
      'Aceptamos tu pedido',
      'Meta corregida',
    ],
    body: [
      'La nueva meta es {objetivo}. Tus argumentos nos convencieron, pero este año no la volvemos a tocar.',
      'Revisamos lo que nos planteaste y lo aceptamos. Dejamos la meta en {objetivo}.\n\nEs el único ajuste que vamos a hacer este año.',
      'Está bien, la ajustamos. Desde ahora te pedimos {objetivo}.\n\nNo nos pidas otra rebaja esta temporada, porque no la va a haber.',
    ],
  },
  'goalsLowerNo': {
    subject: [
      'Mantenemos la meta',
      'Sobre tu pedido de bajar la meta',
      'No vamos a cambiar el objetivo',
    ],
    body: [
      'La respuesta es no. Sabemos que la meta es difícil, y te contratamos para eso.',
      'La meta sigue siendo la misma.\n\nNo discutimos que sea dura. Justamente por eso te elegimos para el puesto.',
      'Lo discutimos con calma. Entendemos que el objetivo cuesta, pero no nos parece motivo para moverlo: buscábamos a alguien que pudiera con esto.\n\nSeguimos con lo que ya estaba fijado.',
    ],
  },
  'goalsHigherOk': {
    subject: [
      'Aprobado: {monto} más',
      'Aceptamos tu propuesta',
      'Más presupuesto, otra meta',
    ],
    body: [
      'Tenés {monto} extra. La meta sube con la plata: ahora es {objetivo}, como ofreciste vos.',
      'Nos ofreciste un resultado mejor a cambio de más presupuesto, y aceptamos.\n\n• Se suman: {monto}.\n• Nueva meta: {objetivo}.\n\nTe vamos a medir por eso.',
      'Desde hoy la meta es {objetivo}. Fue idea tuya, y por eso la vamos a exigir completa.\n\nDe nuestra parte cumplimos: los {monto} ya están aprobados.',
    ],
  },
  'seasonReview': {
    subject: [
      'Cómo vemos tu temporada',
      'Cerramos el año {pos}.º',
      'La confianza del directorio, en {confianza}',
    ],
    body: [
      'La meta era {objetivo} y el equipo terminó {pos}.º. Evaluación de la meta: {veredicto}.\n\nNuestra confianza en vos pasó de {antes} a {confianza} sobre 100.',
      'Este es el resumen del directorio:\n\n• Posición final: {pos}.º.\n• Meta: {objetivo} ({veredicto}).\n• Confianza: {confianza} sobre 100, contra {antes} antes de este balance.',
      'La confianza del directorio queda en {confianza} sobre 100. Antes de sentarnos a revisar el año estaba en {antes}.\n\nEl repaso es corto. Pedimos {objetivo} y el equipo terminó {pos}.º. Resultado: {veredicto}.',
    ],
  },
  'warning': {
    subject: [
      'Nos preocupa cómo viene el equipo',
      'Primer aviso',
      'Un tema que tenemos que resolver',
    ],
    body: [
      'Te lo decimos ahora para que haya tiempo de corregir. Lo que más nos preocupa: {motivo}.\n\nNo decidimos nada todavía. Si no cambia, lo que sigue es un plazo.',
      'El directorio habló de tu trabajo. El motivo: {motivo}.\n\nHoy tu puesto no está en juego. Si el tema sigue igual, vamos a ponerte un plazo.',
      'No te escribimos para anunciar una decisión, porque no la hay. Te escribimos porque el directorio está inquieto y queremos que lo sepas por nosotros.\n\nLo principal: {motivo}. Si no vemos una mejora, el próximo paso es fijarte una fecha límite.',
    ],
  },
  'ultimatum': {
    subject: [
      'Te ponemos una meta corta',
      'Tu puesto está en discusión',
      'Un plazo para decidir si seguís',
    ],
    body: [
      'Queremos {n} {n:n|punto|puntos} de acá al {gp}. Son {carreras} {n:carreras|carrera|carreras}. Si se logra, el tema se cierra ahí. Si no, buscamos a otra persona para el puesto.\n\nYa te habíamos avisado el {aviso}, y nos preocupa lo mismo: {motivo}.',
      'Desde el aviso del {aviso} no vimos el cambio que esperábamos. El problema de fondo: {motivo}.\n\nPor eso ahora hay una meta con fecha:\n\n• Puntos: {n}.\n• Carreras: las próximas {carreras}.\n• Cierre: {gp}.\n\nSi la cumplís, no se habla más del asunto. Si no, vamos a salir a buscar reemplazo.',
      'Vamos a esperar hasta el {gp} antes de decidir sobre tu cargo.\n\nEl {aviso} te dijimos que estábamos preocupados, y el motivo sigue ahí: {motivo}. En las próximas {carreras} {n:carreras|carrera|carreras} el equipo tiene que sumar {n} {n:n|punto|puntos}. Con eso damos el asunto por terminado. Con menos, cambiamos de jefe de equipo.',
    ],
  },
  'ultimatumOk': {
    subject: [
      'Plazo cumplido',
      'Tema cerrado',
      'Llegaste a tiempo',
    ],
    body: [
      'Llegaste a los puntos antes de que venciera el plazo. Para nosotros el asunto está terminado.',
      'No hay más plazo ni más condiciones: los puntos están. Seguimos trabajando.',
      'Pedimos una respuesta en la pista y la tuvimos a tiempo.\n\nDamos por cerrada la conversación sobre tu puesto.',
    ],
  },
  'ultimatumMiss': {
    subject: [
      'Te quedás, por ahora',
      'Los puntos no alcanzaron',
      'Decidimos no hacer cambios',
    ],
    body: [
      'Seguís en el cargo. Faltaron puntos para la meta, pero vimos una mejora y eso pesó. No va a haber otra oportunidad como esta.',
      'La meta del plazo no se cumplió y podríamos cambiar de jefe de equipo. Decidimos no hacerlo porque el equipo mejoró.\n\nEs la última vez que tenemos esta charla.',
      'Lo pensamos bastante. No llegaste a los puntos que pedimos, y al mismo tiempo el equipo está mejor que cuando fijamos el plazo.\n\nPesó más lo segundo, así que continuás. Si volvemos a estar en esta situación, no lo vamos a discutir de nuevo.',
    ],
  },
  'fired': {
    subject: [
      'Dejás de dirigir {equipo}',
      'Decisión del directorio de {equipo}',
      'Hasta acá llegamos',
    ],
    body: [
      'El directorio decidió que no sigas. El motivo: {motivo}.\n\nLa indemnización se paga como corresponde. Otros equipos te van a llamar en las próximas semanas.',
      'Tu contrato termina hoy. Te corresponde una indemnización y la vas a cobrar.\n\nLa decisión se tomó por lo siguiente: {motivo}. En las próximas semanas vas a recibir llamados de otros equipos.',
      'No es un correo fácil de escribir. Vamos a buscar a otra persona para dirigir {equipo}.\n\nLo que nos llevó a esto: {motivo}. Vas a cobrar la indemnización que marca el contrato. Tu nombre va a sonar en otros equipos dentro de pocas semanas.',
    ],
  },
  'budget': {
    subject: [
      'Números para {anio}',
      'Se aprobó el presupuesto {anio}',
      'Con cuánto contamos en {anio}',
    ],
    body: [
      'Quedan {tecnica} para desarrollo y piezas en {anio}. Los ingresos previstos son {ingresos} y los gastos fijos, {fijos}.\n\n{aporte}. Si querés otro reparto, lo cambiás en Finanzas.',
      'El presupuesto de {anio} ya está cargado:\n\n• Ingresos: {ingresos}.\n• Fijos: {fijos}.\n• Desarrollo y piezas: {tecnica}.\n\n{aporte}. El reparto entre áreas se toca desde Finanzas.',
      '{aporte}. En total esperamos ingresos por {ingresos} en {anio}.\n\nAntes de pensar en el auto hay {fijos} de gastos fijos. A desarrollo y piezas les asignamos {tecnica}. No es definitivo: desde Finanzas podés pasar plata de un área a otra.',
    ],
  },
  'dividend': {
    subject: [
      'Retiro de {monto} por excedente de caja',
      'Reparto de fin de año',
      'Movimiento de caja: {monto}',
    ],
    body: [
      'Había más caja que la reserva acordada, así que los accionistas retiran {monto}. Lo necesario para empezar el año queda en el equipo.',
      'Salen {monto} de la caja como utilidades para los accionistas. Se puede porque terminamos por encima de la reserva acordada.\n\nEl arranque del año está cubierto.',
      'Revisamos la caja contra la reserva que habíamos acordado y hay un excedente. Los accionistas van a retirar {monto}.\n\nNo tocamos lo que hace falta para arrancar la temporada.',
    ],
  },
  'dividendInterim': {
    subject: [
      'Retiro a cuenta de {monto}',
      'Reparto de mitad de año',
      'Utilidades: un adelanto',
    ],
    body: [
      'Los accionistas retiran {monto} ahora, a cuenta del reparto de diciembre. El primer semestre dejó más caja de la que esperábamos.',
      'El semestre cerró con más plata de la prevista. Por eso se adelanta una parte de las utilidades: {monto}.\n\nEn diciembre se descuenta de lo que toque repartir.',
      'En diciembre va a haber menos para repartir, porque una parte sale hoy. Son {monto} para los accionistas.\n\nLa caja de la primera mitad del año vino por encima de lo calculado y lo permite.',
    ],
  },
  'spareMoney': {
    subject: [
      'Sobran {monto} hasta diciembre',
      'Plata sin asignar: {monto}',
      '¿Qué hacemos con {monto}?',
    ],
    body: [
      'Te sugiero pasar {prudente} a desarrollo y piezas. Entre lo que falta cobrar y lo que falta pagar sobran {monto} de acá a diciembre, y entran en el tope de gastos.\n\nEl resto lo dejaría como margen. También podés guardar todo para una obra.',
      'Tenemos {monto} que nadie está usando. Ya conté lo que queda por cobrar y por pagar hasta diciembre, y no nos pasamos del tope de gastos.\n\n¿Qué haría yo? {prudente} para desarrollo y piezas, y lo demás de reserva. Si estás pensando en una obra, guardarlos también es buena opción.',
      'Veo dos usos razonables para los {monto} que sobran en el presupuesto:\n\n• Pasar {prudente} a desarrollo y piezas y dejar el resto de margen. Es lo que recomiendo.\n• Guardarlos para una obra.\n\nLa cuenta incluye todos los cobros y pagos hasta diciembre, y entra en el tope de gastos.',
    ],
  },
  'ownerCut': {
    subject: [
      'Vamos a recibir {mensual} menos por mes',
      'Cambia el aporte anual',
      'Recorte de los dueños desde este mes',
    ],
    body: [
      'Los dueños bajan el aporte anual de {antes} a {ahora}. Rige desde este mes y nos saca {mensual} por mes.\n\nEl motivo es que su negocio principal anda mal. Mirá el pronóstico antes de aprobar gastos nuevos.',
      'No comprometas gastos nuevos sin revisar antes el pronóstico. El aporte anual de los dueños pasa de {antes} a {ahora}.\n\nA su negocio principal le está yendo mal y tienen que recortar. Para el equipo son {mensual} menos por mes, a partir de este.',
      'El negocio principal de los dueños no pasa por un buen momento y el recorte nos toca.\n\n• Aporte anual hasta ahora: {antes}.\n• Aporte anual nuevo: {ahora}.\n• Diferencia por mes: {mensual}, desde este mes.\n\nConviene mirar el pronóstico antes de sumar gastos.',
    ],
  },
  // ── Tope de gastos
  'capWarn': {
    subject: [
      'Vamos camino a pasarnos del tope',
      'Proyección de cierre: {proyeccion}',
      'Cuidado con el tope de gastos',
    ],
    body: [
      'Cerramos el año en {proyeccion} si seguimos gastando así. El tope es {limite}.\n\nUn exceso de menos de 2 % se paga con multa y horas de túnel. Desde 2 %, la quita de puntos es obligatoria. Todavía podemos frenar.',
      'Hay que bajar el ritmo de gasto. El tope es de {limite} y la proyección de cierre ya está en {proyeccion}.\n\nLo que está en juego:\n\n• Menos de 2 % de exceso: multa y menos horas de túnel.\n• 2 % o más: quita de puntos, sin excepción.\n\nEstamos a tiempo.',
      'Si el exceso llega al 2 %, el reglamento obliga a quitarnos puntos. Con menos que eso igual hay multa y recorte de horas de túnel.\n\nHoy proyectamos {proyeccion} para un límite de {limite}. Se puede corregir si empezamos ahora.',
    ],
  },
  'capRumor': {
    subject: [
      'Pedido de documentación sobre {anio}',
      'Las cuentas de {anio}, en revisión',
      'Más preguntas por {anio}',
    ],
    body: [
      'Necesitamos documentación adicional sobre tus cuentas de {anio}. El pedido ya se comenta en el paddock.',
      'Las cuentas de {anio} siguen abiertas. Necesitamos más papeles, y el tema dejó de ser reservado: se habla de eso en el paddock.',
      'En el paddock ya se comenta la revisión de tus cuentas de {anio}.\n\nPor ahora hay un pedido de documentación extra de nuestra parte. No hay ninguna conclusión.',
    ],
  },
  'capClean': {
    subject: [
      'Certificado de cumplimiento {anio}',
      'Las cuentas de {anio} están en regla',
      '{anio}: tope de gastos cumplido',
    ],
    body: [
      'El equipo declaró {gasto} y el tope era de {limite}. La FIA aprobó las cuentas de {anio} y emitió el certificado.',
      'Con un tope de {limite}, el gasto declarado fue de {gasto}. No hay nada que corregir.\n\nEl certificado de cumplimiento de {anio} ya está emitido por la FIA.',
      'Terminó la revisión de {anio} y el equipo recibe su certificado de cumplimiento de la FIA.\n\n• Gasto declarado: {gasto}.\n• Tope: {limite}.',
    ],
  },
  'capDeal': {
    subject: [
      'Resolución sobre las cuentas de {anio}',
      'Dos caminos para cerrar las cuentas de {anio}',
      'La sanción que proponemos por {anio}',
    ],
    body: [
      'Terminamos la revisión de tus cuentas de {anio}. Encontramos {tipo}: {detalle}.\n\nTe ofrecemos cerrar el caso con un acuerdo de infracción aceptada. La sanción sería una multa de {multa}{tunel}. Si firmás, reconocés la falta y perdés el derecho a apelar.\n\nLa otra vía es el Panel de Adjudicación, que puede fijar una sanción más baja o una bastante más alta.',
      'La FIA ya tiene una conclusión sobre {anio}: {tipo}. El detalle: {detalle}.\n\nPodés elegir entre dos caminos:\n\n• Acuerdo de infracción aceptada: multa de {multa}{tunel}. Implica admitir la falta y no tiene apelación.\n• Panel de Adjudicación: la sanción se define de nuevo. Puede bajar, pero también subir bastante.',
      'Multa de {multa}{tunel}: es lo que proponemos por las cuentas de {anio}. El motivo es {tipo} ({detalle}).\n\nSi firmás el acuerdo de infracción aceptada, admitís la falta y no hay apelación. Si preferís ir al Panel de Adjudicación, la sanción puede bajar o terminar bastante peor.',
    ],
  },
  'capPanel': {
    subject: [
      'Sanción por las cuentas de {anio}',
      'El Panel de Adjudicación ya decidió',
      'Resultado del caso {anio}',
    ],
    body: [
      'Esta es la sanción que fijó el Panel por {anio}: {sancion}.',
      'El caso de {anio} quedó resuelto. El Panel dictó su fallo y la sanción es la siguiente: {sancion}.',
      'Ya hay fallo: {sancion}.\n\nEs lo que resolvió el Panel de Adjudicación sobre las cuentas de {anio}.',
    ],
  },
  // ── Caja
  'tight': {
    subject: [
      'Podemos no llegar a los sueldos de {mes}',
      'Caja justa para {mes}',
      'Hay que decidir por la caja',
    ],
    body: [
      'Hay {caja} en el banco y gastamos {gasto} por mes. Así, los sueldos de {mes} están en riesgo.\n\nTe paso las salidas que hay hoy.',
      'Quiero que lo veas antes de que sea un problema. Los sueldos de {mes} no están asegurados.\n\n• En el banco: {caja}.\n• Gasto por mes: {gasto}.\n\nEstas son las opciones que tenemos.',
      'Cada mes se van {gasto} y en la cuenta quedan {caja}. Si nada cambia, puede que no alcance para pagar los sueldos de {mes}.\n\nTodavía se puede elegir con tiempo. Mirá las salidas y decime cuál tomamos.',
    ],
  },
  'crisis': {
    subject: [
      'No llegamos a pagar los sueldos',
      'Debemos {deuda}',
      'Riesgo de administración judicial',
    ],
    body: [
      'Necesito que elijas cómo salimos de esta. Debemos {deuda} y no hay plata para los sueldos.\n\nLa fábrica está enterada y los proveedores quieren cobrar antes de entregar. Con tres meses así, un acreedor puede pedir la administración judicial.',
      'Los proveedores empezaron a pedirnos el pago por adelantado, y la fábrica ya sabe que no alcanza para los sueldos. En total debemos {deuda}.\n\nHay que tomar una de estas salidas. Si la deuda llega a los tres meses, un acreedor puede pedir la administración judicial.',
      'Si pasamos tres meses sin ponernos al día, un acreedor puede pedir que un administrador judicial se haga cargo de la caja. Para evitarlo hay que elegir una salida.\n\nHoy no podemos cubrir los sueldos y debemos {deuda}. La gente de la fábrica está al tanto. Los proveedores también, y ya hay quienes quieren el pago por adelantado.',
    ],
  },
  'crisisDone': {
    subject: [
      'Ya aplicamos la medida',
      'Novedades del plan de emergencia',
      'Medida de emergencia confirmada',
    ],
    body: [
      '{detalle} El plan de emergencia ya está en marcha.',
      'Listo, está hecho.\n\n{detalle}',
      'Te confirmo lo que se hizo por la caja. {detalle}\n\nCon esto empieza a correr el plan de emergencia.',
    ],
  },
  'admin': {
    subject: [
      'Administración judicial en {equipo}',
      '{equipo} queda en manos de un administrador',
      'Qué cambia en {equipo} desde hoy',
    ],
    body: [
      'Desde hoy la caja la maneja un administrador judicial. Se corre igual, pero quedan frenados los proyectos, las obras y las contrataciones.\n\nHay {n} {n:n|interesado|interesados} en comprar. Tu tarea es llegar a la venta con el equipo entero.',
      'Vamos a seguir en la grilla. Lo que cambia es quién decide sobre la plata: un administrador judicial.\n\nMientras dure no hay proyectos nuevos, obras ni contrataciones. Ya {n:n|está|están} revisando las cuentas {n} {n:n|interesado|interesados}, y lo único que importa es que el equipo llegue completo a la venta.',
      'Estos son los cambios:\n\n• Caja: la controla un administrador judicial.\n• Actividad: seguimos corriendo, sin proyectos, obras ni contrataciones nuevas.\n• Venta: hay {n} {n:n|interesado|interesados} con los números en la mano.\n\nTe toca mantener unido al equipo hasta que se venda.',
    ],
  },
  'adminOver': {
    subject: [
      '{dueno} compra {equipo}',
      'Salimos de la administración',
      'Dueño nuevo, cuentas al día',
    ],
    body: [
      'Se terminó la administración. {dueno} es el dueño de {equipo} y pagó las deudas.\n\nA vos te van a evaluar desde cero, por las próximas fechas.',
      'Las deudas están saldadas y {equipo} vuelve a manejar su propia caja. Lo compró {dueno}.\n\nLo anterior no cuenta para tu evaluación. Cuentan las carreras que vienen.',
      'La compra de {equipo} ya está firmada y {dueno} se hizo cargo de todo lo que se debía. Con eso se levanta la administración judicial.\n\nTu evaluación empieza ahora: miramos las próximas fechas y dejamos afuera el pasado.',
    ],
  },
  'loanOk': {
    subject: [
      'Entró el préstamo',
      'Préstamo de {monto}: condiciones',
      'Una cuota fija hasta {hasta}',
    ],
    body: [
      'Ya tenemos {monto} en la cuenta. Pagamos {cuota} por mes hasta {hasta}, al {tasa} % anual.',
      'El banco acreditó el préstamo.\n\n• Monto: {monto}.\n• Interés: {tasa} % anual.\n• Cuota: {cuota} por mes.\n• Termina: {hasta}.',
      'Sumá {cuota} por mes a los gastos fijos. Es la cuota del préstamo que se acreditó hoy y corre hasta {hasta}.\n\nNos dieron {monto}, con una tasa de {tasa} % anual.',
    ],
  },
  // ── Venta
  'saleRumor': {
    subject: [
      '{equipo} puede cambiar de dueño',
      'Conversaciones por la venta de {equipo}',
      'Se habla de vender {equipo}',
    ],
    body: [
      'Está confirmado: hay conversaciones para vender {equipo}. Nadie hizo una oferta firme todavía. Las decisiones grandes de plata van a demorarse.',
      'Si tenés un gasto grande para aprobar, va a tardar más de lo normal. El motivo es que hay charlas para vender {equipo}.\n\nNos lo confirmaron hoy. Oferta firme, por ahora, no hay.',
      'Preferimos que te enteres por nosotros: se está conversando la venta de {equipo}.\n\nEstá en una etapa temprana y no hay una oferta firme sobre la mesa. Hasta que se aclare, todo lo que implique mucha plata se va a decidir más despacio.',
    ],
  },
  'saleTalks': {
    subject: [
      '{comprador} quiere hablar con vos',
      'Antes de comprar, queremos escucharte',
      'Una reunión con {comprador}',
    ],
    body: [
      'Antes de firmar queremos conocerte. Ya estamos con las cuentas y nos falta tu mirada: ¿qué necesita este equipo?',
      'Las cuentas ya las estamos mirando. Lo que no figura ahí es lo que el equipo necesita, y eso lo sabés vos.\n\nTe proponemos una charla con {comprador} antes de la firma. Es el momento para pedir.',
      'Te escribimos de {comprador}. Estamos negociando la compra del equipo y seguimos con la revisión de las cuentas.\n\nNos gustaría que nos veamos antes de cerrar, para que nos cuentes qué le hace falta al equipo.',
    ],
  },
  'saleClosed': {
    subject: [
      'Se vendió el equipo',
      'Nueva propiedad, nuevas metas',
      '{comprador} toma el control',
    ],
    body: [
      '{comprador} compró el equipo por {precio}. {rumbo}\n\nTu meta pasa a ser {objetivo}.',
      'A partir de hoy te pedimos {objetivo}. Es la primera definición de {comprador} como dueño del equipo.\n\n{rumbo} La compra se firmó por {precio}.',
      'Está firmado. El equipo es de {comprador} y el precio fue de {precio}.\n\n{rumbo} También revisamos lo que te vamos a pedir, y la meta ahora es {objetivo}.',
    ],
  },
  'stake': {
    subject: [
      'Entra un socio: {socio}',
      'Se vende el {parte} % de {equipo}',
      'Más plata y menos tiempo',
    ],
    body: [
      '{dueno} sigue al mando de {equipo}, ahora con {socio} como socio. La compra es del {parte} % por {monto}.\n\nUna parte va a la caja hoy y el resto sube el aporte de cada año. A cambio, piden resultados antes.',
      'La operación es por {monto} y {dueno} conserva el control.\n\n• Qué compra {socio}: el {parte} % de {equipo}.\n• Qué entra ahora: una parte, directo a la caja.\n• Qué viene después: un aporte anual más grande.\n\nLa contra es que van a tener menos paciencia con los resultados.',
      'Vamos a tener un aporte anual más grande y una parte de la plata entra ya mismo. Viene de {socio}, que pagó {monto} por el {parte} % de {equipo}.\n\nNo cambia quién manda: sigue siendo {dueno}. Cambia el tiempo que nos dan, porque el socio nuevo espera resultados más pronto.',
    ],
  },
  'saleOff': {
    subject: [
      'No hay venta',
      '{comprador} se retira',
      'Los dueños no cambian',
    ],
    body: [
      '{comprador} se bajó de la compra. Los dueños siguen siendo los mismos.',
      'Nos avisaron que {comprador} no va a seguir negociando. La venta queda sin efecto y la propiedad del equipo no cambia.',
      'Para vos todo sigue igual: los dueños son los de siempre. La negociación por la venta terminó sin acuerdo, porque {comprador} decidió retirarse.',
    ],
  },
  // ── Trabajo
  'jobOffer': {
    subject: [
      'Una propuesta de {equipo} para el año que viene',
      '{equipo}: {sueldo} por año hasta {hasta}',
      '¿Te interesa dirigir {equipo}?',
    ],
    body: [
      'Estamos armando la próxima temporada de {equipo} y te queremos al frente. El contrato sería hasta {hasta}, con {sueldo} por año.\n\nTe pediríamos terminar {pos}.º o mejor. {caja}',
      'Buscamos a alguien que pueda terminar {pos}.º o mejor con {equipo}, y pensamos en vos. Empezarías el año que viene.\n\nPagamos {sueldo} por año y firmaríamos hasta {hasta}. {caja}',
      '{caja} Ese es el punto de partida si aceptás dirigir {equipo} desde el año que viene.\n\nLa oferta:\n\n• Sueldo: {sueldo} por año.\n• Contrato: hasta {hasta}.\n• Meta: terminar {pos}.º o mejor.',
    ],
  },
  'jobOfferIdle': {
    subject: [
      'Tenemos un puesto para vos en {equipo}',
      '{equipo} está buscando jefe de equipo',
      '¿Te sumás a {equipo}?',
    ],
    body: [
      'Te queremos como jefe de equipo. Ofrecemos {sueldo} por año hasta {hasta} y pedimos terminar {pos}.º o mejor.\n\n{proyecto} {caja}',
      '{caja} {proyecto}\n\nBuscamos a alguien que tome el equipo así como está, y creemos que podés ser vos. El contrato va hasta {hasta}, con {sueldo} por año. La meta: terminar {pos}.º o mejor.',
      'Sabemos que estás libre y nos interesa tu trabajo. El puesto de jefe de equipo es tuyo si lo querés.\n\n• Sueldo: {sueldo} por año.\n• Duración: hasta {hasta}.\n• Meta: {pos}.º o mejor.\n\n{caja} {proyecto}',
    ],
  },
  'jobPending': {
    subject: [
      'Ya firmaste con {equipo}',
      'Tu próximo equipo es {equipo}',
      'Cambio de equipo al final de {anio}',
    ],
    body: [
      'Empezás cuando termine la temporada {anio}. Tu equipo actual ya está avisado y lo dirigís hasta entonces.',
      'El contrato está firmado. Hasta el final de {anio} seguís en tu puesto de ahora, donde ya saben que te vas.\n\nDespués de eso asumís en {equipo}.',
      'Te quedan por delante las carreras que faltan de {anio} con tu equipo actual. Ahí ya están al tanto del acuerdo.\n\nCon {equipo} está todo firmado. Asumís apenas cierre la temporada.',
    ],
  },
  'jobStart': {
    subject: [
      'Las condiciones de tu contrato en {equipo}',
      'Contrato firmado con {equipo}',
      'Lo que acordamos con vos en {equipo}',
    ],
    body: [
      'Cobrás {sueldo} por año hasta {hasta}. Te pedimos terminar {pos}.º o mejor en constructores.\n\nAl principio no te vamos a cargar con lo que hizo la gestión anterior.',
      'Lo que dejó la gestión anterior no se te va a contar en los primeros meses. Queremos ver tu trabajo.\n\n• Meta: {pos}.º o mejor en constructores.\n• Sueldo: {sueldo} por año.\n• Vencimiento: {hasta}.',
      'Te dejamos por escrito lo acordado. El contrato llega hasta {hasta} y el sueldo es de {sueldo} por año.\n\nEn constructores hay que terminar {pos}.º o mejor. Los primeros meses son de transición: los resultados que heredás no entran en tu evaluación.',
    ],
  },
  'jobRaise': {
    subject: [
      'Te quedás con nosotros',
      'Aumento aprobado',
      'Tu contrato mejora',
    ],
    body: [
      'Desde hoy cobrás {sueldo} por año, con contrato hasta {hasta}. Queremos que sigas acá.',
      'Supimos de la otra oferta y no queremos que te vayas. El sueldo sube a {sueldo} por año y el contrato llega hasta {hasta}.',
      'Nos importa que sigas al frente del equipo, así que lo dejamos por escrito.\n\n• Sueldo nuevo: {sueldo} por año.\n• Contrato: hasta {hasta}.',
    ],
  },
  'jobRaiseNo': {
    subject: [
      'No vamos a igualar la oferta',
      'Sobre tu pedido de aumento',
      'No hay aumento',
    ],
    body: [
      'Nos molestó que usaras otra oferta para presionar. No vamos a competir. Si querés irte, podés hacerlo.',
      'Que otro equipo te quiera no es un argumento para pedirnos más plata. No entramos en esa pulseada.\n\nLa decisión de quedarte o irte es tuya.',
      'Esperábamos otra forma de plantearlo. De tu contrato se puede hablar, pero sin otro equipo en el medio.\n\nAsí como está, no hay mejora. Si preferís aceptar lo otro, no te vamos a retener.',
    ],
  },
  'contractYes': {
    subject: [
      'Te ofrecemos renovar',
      'Queremos que te quedes',
      'Nuestra propuesta para los próximos años',
    ],
    body: [
      'Te proponemos seguir con nosotros hasta {hasta}, con {sueldo} por año.',
      'Tu contrato termina este año y nos gustaría extenderlo hasta {hasta}. El sueldo sería de {sueldo} por año.\n\nDecinos si te sirve.',
      'Preferimos resolver tu contrato con tiempo. Si estás de acuerdo, seguís al frente del equipo hasta {hasta} y cobrás {sueldo} por año.',
    ],
  },
  'contractNo': {
    subject: [
      'No vamos a renovar',
      'Tus últimos meses con nosotros',
      'Sobre tu continuidad después de {anio}',
    ],
    body: [
      'Tu contrato termina en {anio} y no lo vamos a renovar. Te avisamos ahora para que tengas tiempo de buscar equipo.',
      'Te queda lo que resta de {anio} con nosotros. El directorio resolvió no seguir después.\n\nPodés empezar a hablar con otros equipos desde hoy.',
      'Queríamos decírtelo antes de que empiecen los rumores. Cuando termine {anio}, el puesto va a quedar en manos de otra persona.\n\nLa decisión ya está tomada. Te la comunicamos con esta anticipación para que puedas buscar otro equipo sin apuro.',
    ],
  },
  'contractMoreOk': {
    subject: [
      'Aceptamos tu número',
      'Contrato cerrado',
      'Nuevo sueldo: {sueldo}',
    ],
    body: [
      'Son {sueldo} por año. Queda firmado.',
      'Lo conversamos y aceptamos lo que pediste. Tu sueldo queda en {sueldo} por año.',
      'Es más de lo que habíamos pensado, pero preferimos que te quedes. Vas a cobrar {sueldo} por año.',
    ],
  },
  'contractMoreNo': {
    subject: [
      'Queda como estaba',
      'Sin aumento',
      'Firmamos por {sueldo}',
    ],
    body: [
      'No podemos subir la oferta. El contrato se firma por {sueldo}.',
      'Pediste más y no hay. Vale lo que te habíamos ofrecido al principio: {sueldo}.\n\nCon eso cerramos el contrato.',
      'La propuesta ya era nuestro máximo, así que no se mueve. Seguís con nosotros por {sueldo}, el número que te pasamos desde el comienzo.',
    ],
  },
  // ── Pedidos del dueño
  'dSeat': {
    subject: [
      '¿Hay lugar para {piloto}?',
      '{piloto} para el año que viene',
      'Una butaca para {piloto}',
    ],
    body: [
      'Nos gustaría que {piloto} corra con nosotros el año que viene. Suma para la marca y atrae público. Es un pedido: la decisión deportiva es tuya.',
      'Pensá en {piloto} cuando armes la dupla del año que viene. A la marca le conviene y a la gente le gusta.\n\nNo te lo estamos imponiendo. En lo deportivo decidís vos.',
      'Esto no es una orden, porque los pilotos los elegís vos. Es algo que nos gustaría mucho: ver a {piloto} en uno de nuestros autos la próxima temporada.\n\nLo pedimos por la marca. Es un nombre que trae gente.',
    ],
  },
  'dCut': {
    subject: [
      'Recorte de {monto}',
      'Hay que bajar el gasto',
      'Necesitamos que ajustes el presupuesto',
    ],
    body: [
      'Necesitamos gastar {monto} menos de acá a fin de año. De dónde sale lo decidís vos.',
      'No te vamos a decir qué área tocar. Lo que te pedimos es el total: {monto} menos antes de que termine el año.',
      'Miramos las cuentas y el gasto tiene que bajar antes de fin de año. Son {monto}.\n\nElegí vos las áreas, que las conocés mejor. A nosotros nos importa que la cifra se cumpla.',
    ],
  },
  'dSellParts': {
    subject: [
      '{rival} quiere comprarnos piezas',
      'Un ingreso extra a cambio de piezas',
      '¿Le vendemos la caja de cambios a {rival}?',
    ],
    body: [
      'Nos llegó un pedido de {rival}: usar nuestra caja de cambios y nuestra suspensión trasera hasta {hasta}. Pagarían {monto} por año y el reglamento lo permite.\n\nLo que hay que pesar es que, con esas piezas, van a estar más cerca de nosotros.',
      '{monto} por año, hasta {hasta}. Eso ofrece {rival} por nuestra caja de cambios y la suspensión trasera. Es legal, aunque les damos una ayuda para alcanzarnos.',
      'Venderle piezas a otro equipo tiene una contra: lo ayudás a ir más rápido. Aun así queremos que lo evalúes, porque {rival} está dispuesto a pagar {monto} por año.\n\nSe llevarían la caja de cambios y la suspensión trasera hasta {hasta}. El reglamento no lo impide.',
    ],
  },
  'dOwnSponsor': {
    subject: [
      'Un lugar para {patrocinador}',
      'Pedido: aceptar a {patrocinador}',
      '{patrocinador} y el lugar «{lugar}»',
    ],
    body: [
      'Queremos que {patrocinador} entre al equipo. Es gente cercana al directorio y paga {monto} por año por «{lugar}». Sabemos que vale más.',
      'El lugar «{lugar}» se podría vender mejor, y lo sabemos. Igual te pedimos que se lo des a {patrocinador}, que ofrece {monto} por año.\n\nTienen una relación cercana con el directorio.',
      'Te va a llegar una oferta baja de {patrocinador}: {monto} por año por «{lugar}». No es un error.\n\nSon conocidos del directorio y nos gustaría tenerlos con nosotros, aunque el precio quede por debajo de lo que vale el espacio.',
    ],
  },
  'dFireStaff': {
    subject: [
      'Queremos un cambio en el equipo',
      'El puesto de {staff}',
      '{staff}: pedido del directorio',
    ],
    body: [
      'Pedimos que reemplaces a {staff} ({rol}). El directorio ya no confía en su trabajo. Sabemos que es parte de tu gente.',
      'Sabemos que es alguien de tu grupo y que no te va a gustar. Es por {staff} ({rol}): el directorio le perdió la confianza.\n\nPreferimos que busques reemplazo.',
      'Lo hablamos bastante antes de escribirte. La confianza en {staff} ({rol}) se terminó y no creemos que se recupere.\n\nTe pedimos que hagas el cambio, aun si es una persona que elegiste vos.',
    ],
  },
  'dShowRun': {
    subject: [
      'Queremos el auto en las calles de {ciudad}',
      'Un día con el público en {ciudad}',
      '¿Hacemos una exhibición en {ciudad}?',
    ],
    body: [
      'La idea es una exhibición en {ciudad}, con los pilotos y público en la calle. Cuesta {monto} y una semana de trabajo. A la afición le importa mucho.',
      'Hace falta una semana de trabajo del equipo y {monto}. A cambio, la gente de {ciudad} ve el auto y a los pilotos de cerca, en plena calle.\n\nCreemos que para la afición lo vale.',
      'Nos gustaría sacar el auto a la calle en {ciudad}, con los pilotos al volante y la gente al lado.\n\nTiene dos costos:\n\n• Plata: {monto}.\n• Tiempo: una semana del equipo.\n\nPara los hinchas es de lo más valioso que podemos hacer.',
    ],
  },
  'dDividend': {
    subject: [
      'Pedido de retiro: {monto}',
      'Los accionistas quieren un adelanto',
      '¿Autorizás un adelanto de {monto}?',
    ],
    body: [
      'Los accionistas piden retirar {monto} antes de fin de año. Hay caja para hacerlo, pero te queda menos margen.',
      'Te va a quedar menos margen en la caja, y preferimos decirlo de entrada. Los accionistas quieren adelantar utilidades por {monto} antes de que termine el año.\n\nLos números lo permiten.',
      'Revisamos la caja y puede soportar un retiro de {monto}. Los accionistas lo quieren antes de fin de año, como adelanto de utilidades.\n\nPara vos significa trabajar con menos resto hasta el cierre.',
    ],
  },
  'demandKept': {
    subject: [
      'Gracias por cumplir',
      'Pedido cumplido',
      'Dijiste que sí y lo hiciste',
    ],
    body: [
      'Hiciste lo que te pedimos. Gracias.',
      'Quedó hecho lo que habíamos hablado. Te agradecemos que te hayas ocupado.',
      'Cuando te pedimos algo, nos sirve saber que se va a hacer. Esta vez cumpliste y te lo reconocemos.',
    ],
  },
  'demandBroken': {
    subject: [
      'No cumpliste',
      'Un compromiso que no se cumplió',
      'Esperábamos otra cosa',
    ],
    body: [
      'Quedó pendiente {tema}. Te habías comprometido y lo tenemos en cuenta.',
      'Contábamos con {tema} porque nos diste tu palabra. No pasó, y eso afecta la confianza que te tenemos.',
      'Cuando te hicimos el pedido dijiste que sí. El plazo terminó y sigue sin resolverse {tema}.\n\nNos va a costar más confiar en lo próximo que prometas.',
    ],
  },
};
