# Frases de carrera sin voz (para grabar)

Lo mide `tests/content/race.test.ts`: con `MUDAS=/ruta npx vitest run tests/content/race.test.ts` escribe la lista exacta. De las frases de `src/content/race`, 550 ya suenan con las grabaciones de hoy. Ninguna voz dice algo distinto del texto: la prueba lo comprueba.

## 1. Ya grabadas con otras palabras: falta una línea de código

Cada línea de la radio trae `dice` con la clave grabada que significa lo mismo. Alcanza con que `src/audio/carrera.ts` la use cuando `dicho(...)` devuelve null:
`let y = dicho(x.voz, x.texto, this.exactas) ?? (x.dice ? { papel: PAPEL[x.voz], claves: [x.dice] } : null)`, con `PAPEL = { pista: 'rel', ingeniero: 'ing', piloto: 'pil', direccion: 'dir', muro: 'muro' }`. Son 152 frases:
rel.puntaNueva, rel.afuera, rel.toque, rel.pinchazo, rel.potencia, rel.abandona, rel.ultima, rel.eliminado, pil.virutas, ing.alcanza, pil.gomaCae, ing.ritmo, pil.gane, pil.gane, pil.decepcion, pil.fb.vague, pil.fb.understeer.fast, pil.fb.understeer.slow, pil.fb.oversteer.fast, pil.fb.oversteer.exit, pil.fb.topspeed.low, pil.fb.grip.fast.low, pil.fb.bounce.straight, pil.fb.floor.high, pil.fb.kerbs.harsh, pil.fb.platform.lazy, pil.fb.traction.poor, pil.fb.brakes.frontLock, pil.fb.brakes.rearLock, pil.fb.temps.high, pil.fb.cooling.open, pil.fb.great, pil.fb.good, pil.fb.ok.

## 2. Para grabar

Sin nombres ni cifras, como el resto del guion. Clave propuesta, y una frase por renglón para `guion.json`. Tono: ingeniero firme; piloto agitado, salvo el final; relator emocionado.

**`ing.comp`**
- Tu compañero está justo adelante, con otra goma. No te enganches.
- Tu compañero viene pegado. Si hay que cambiar algo, lo decimos nosotros.

**`ing.nafta`**
- Así no llega la nafta: levantá antes de las frenadas largas.
- Estamos gastando de más. Levantá antes de frenar hasta que te avise.
- La nafta viene justa. Necesito que levantes en las rectas largas.
- Falta nafta para llegar así. Bajá el consumo ahora y no al final.
- Muy justos de nafta. Levantá temprano, que llegar es lo primero.
- Si seguimos con este gasto, no hay nafta para la bandera. Levantá antes de frenar.
- Estamos cortos de nafta. Aprovechá la succión del de adelante y levantá temprano.

**`ing.limites`**
- Tercera falta. La próxima es sanción: metete para adentro.
- No te queda margen con los límites. Ni una más.

**`ing.azul`**
- Bandera azul. Dejalo pasar sin perder tiempo.
- Bandera azul. Elegí la recta y levantá ahí.
- Bandera azul. Te está doblando: dejalo ir.
- Azules. Que pase en un lugar que no te cueste.
- Bandera azul. Abrile y pegate atrás, que te sirve la succión.

**`ing.abandonoAd`**
- Abandonó el de adelante. Ese puesto es tuyo.

**`ing.campPiloto`**
- Así como está la carrera, sos campeón. Traelo a casa.
- Así como está la carrera, sos líder del campeonato.
- Con estos puestos, tu rival te pasa en el campeonato.
- Si terminás así, dejás atrás a tu rival en el campeonato.
- Ojo con tu rival: si esto termina así, te deja atrás en el campeonato.
- Hoy tu rival te está ganando el lugar en la tabla. Un puesto más y se arregla.
- No quería distraerte, pero así como está la carrera, el líder del campeonato sos vos.
- Si termina así, salís de acá como líder del campeonato.
- Con este puesto alcanza para el título. Nada de heroísmos.
- Hoy se puede cerrar el campeonato. Traelo entero.

**`ing.campEquipo`**
- Con estos puestos, el equipo pasa al rival en el campeonato de equipos.
- Con estos puestos, el rival nos pasa en el campeonato de equipos. Cada lugar cuenta.
- Hoy le estamos ganando el lugar al rival en el campeonato de equipos. Cuidá ese auto.
- El rival nos está pasando en el campeonato de equipos. Si aparece un hueco, usalo.
- Con estos puestos perdemos un lugar contra el rival entre los equipos. Vale plata a fin de año.

**`pil.gotas`**
- Caen unas gotas.
- Tengo agua en la visera.
- Empieza a mojar. Por ahora se puede con esta goma.
- Gotas. Poquitas, pero hay.

**`pil.resbala`**
- Está muy resbaloso. Con lisas no se puede.
- No hay agarre. Voy en puntas de pie.
- ¡Es hielo! Decidan rápido.
- Con esta goma no llego a la próxima curva.
- Se me va de todos lados. Necesito otra goma.
- Perdí todo el agarre. ¿Qué hacen los demás?

**`pil.seca`**
- Hay una línea seca. Se está secando rápido.
- La línea ya casi está. Las intermedias se calientan.
- Estoy buscando los charcos para enfriar la goma.
- Se seca. Decime cuándo.
- Afuera de la línea sigue mojado, pero en la línea ya hay agarre.
- Con esta goma ya sobra dibujo. Se mueve toda.

**`ing.sc`**
- Safety Car. Respetá el tiempo del volante y cerrá la distancia.
- Safety Car, Safety Car. Bajá el ritmo y mantené temperatura en las gomas.
- Safety Car. Estamos viendo si nos conviene parar. Atento.
- Safety Car. Delta positivo, sin apurarse.
- Safety Car, y nosotros recién paramos. Paciencia.
- Safety Car, y tu goma ya está usada. Viene justo para parar.

**`ing.vsc`**
- Safety Car virtual. Respetá el tiempo del volante.
- Safety Car virtual. Delta positivo, no arriesgues una sanción.
- Safety Car virtual. Cuidá la temperatura de las gomas.
- Safety Car virtual. Puede ser corto: atento a la radio.
- Safety Car virtual. Nadie gana nada acá: respetá los tiempos y ordenate.
- Safety Car virtual, y tu goma ya está usada. Estamos haciendo la cuenta.

**`ing.scEntra`**
- Se va el Safety Car. Calentá gomas y frenos.
- El Safety Car entra. Batería llena para la relargada.
- Se va el Safety Car. Pegate al de adelante y no pases antes de la línea.
- Se va el Safety Car y mandás vos. Elegí cuándo acelerar.
- Se va el Safety Car. El de atrás está pegado, no te dejes sorprender.
- Se va el Safety Car. El de atrás tiene goma más nueva: ojo en la primera frenada.
- Se va el Safety Car. El de adelante tiene la goma gastada: es tu momento.

**`ing.roja`**
- Bandera roja. Traelo despacio a la calle de boxes.
- Bandera roja. Entrás y te quedás en la fila, sin pasar a nadie.
- Bandera roja. Se puede cambiar goma. Te decimos en boxes.

**`pil.fin_puntos`**
- Puntos para casa. Buen trabajo de todos.
- Contento. El auto respondió hasta el final.
- Sumamos, pero el auto estaba para más. Hay que revisarlo.
- Un punto. Costó una carrera entera, pero está.
- Largando tan adelante, esperaba otra cosa. Lo vemos adentro.

**`ing.fin_camp`**
- ¡Sos campeón del mundo! ¡Campeón del mundo!

**`rel.orden`**
- Orden del equipo: lo deja pasar.
- El equipo ordena el cambio, y cumple.
- El equipo le pide que lo deje pasar. No hace caso.
- Dice que no. Se queda adelante.

**`rel.parada`**
- Paró a boxes. Sale con goma nueva.
- Parada muy rápida.
- Parada larga. Pierde tiempo ahí.
- Aprovecha la neutralización para parar.

**`rel.paradaMal`**
- Algo salió mal en el cajón. Pierde mucho tiempo.
- Sigue quieto en boxes.
- Parada para el olvido.

**`ing.remonta`**
- Venís remontando desde la largada. Gran trabajo hasta acá.
- Ya recuperaste varios puestos. Ahora, a no perderlos en boxes.
- Así se corre. No te conformes.

**`ing.perdio`**
- Falta mucho, no te apures.
- No fue la largada que queríamos. El ritmo está.
- Tranquilo, que en boxes hay carrera.

**`ing.mitad`**
- Mitad de carrera. Hidratate y seguí igual.
- Mitad de carrera. El auto está sano.
- Mitad de carrera. Lo difícil viene ahora.

**`ing.sancion`**
- Nos dieron una sanción. Se cumple en la parada.
- Nos dieron una sanción. Hay que sacarle ventaja al que venga atrás.
- Ya está, no te calientes. A manejar.

**`ing.lluvia`**
- El radar muestra lluvia. Te avisamos cuánto falta.
- Puede llover antes del final. Contame si ves gotas en la visera.
- Lluvia posible. No gastes la goma antes de tiempo.
