# pantallas-equipo (`src/ui/screens/{pilotos,fabrica,personal,boxes,academia,motor,auto,desarrollo,mercado}`)
Reemplaza a `pantallas-auto.md` y `pantallas-gente.md`. Encargos: `docs/encargos/pantallas-{comun,auto,gente}.md`.

**Estado (25/12, cierre por cupo):** las nueve pantallas están hechas y compilan. Segunda pasada (regla 18) hecha en `auto`, `desarrollo` y `mercado`; las otras seis tuvieron una sola pasada.

## Qué falta, en orden
1. **`motor`**: tras pagar una sanción, la bajada sigue diciendo que nadie necesita pagarla: sumar `cars[c].gridPenalty` a título y bajada (`motor/index.tsx`). «Cambiar los seis juntos» muestra varios avisos seguidos: vienen del `messageKey` de `changePuElement` y `quiet` no los tapa; dejar uno solo.
2. **`mercado`**: si te rechazan del todo, la ruta `mercado/<piloto>` vuelve a la tabla y el motivo queda en «Se cayeron» de `mercado/mesa`; conviene quedarse en la mesa y mostrarlo ahí. En celular, `.mer-mesa-pie > .btn-primary` es fijo al pie, pero no se miró esa parte de la página.
3. **Segunda pasada** (comparar contra la mejor referencia y corregir las tres diferencias más grandes) de `pilotos`, `fabrica`, `personal`, `boxes`, `academia` y `motor`.
4. **Sin probar con clics:** `pilotos` («Subir a X», cena, renegociar promesa, lesión, oferta rival, butaca vacía), `academia` (negociar como reserva, FP1 en fin de semana de carrera), `fabrica` (mantenimiento y delegación), charla de `mercado` con dos o más mesas abiertas.
5. **Sin mirar:** 1920 en las que no son `auto`, `desarrollo` y `motor`; partida de Cadillac en febrero (capturada en parte, no revisada); la mitad de abajo de las páginas a 390.

## Probado con clics en partida real
- `motor`: montar nuevo y volver a uno usado, montar pagando sanción, los seis juntos, modo, delegación, firmar extensión, firmar con otro motorista, foco de fábrica, arrancar motor propio.
- `auto`: montar en un auto, montar todo lo nuevo, emparejar, reparar. `desarrollo`: crear proyecto, liberar corridas, precintar concepto.
- `mercado`: oferta, contraoferta, rechazo final, levantarse de la mesa, lista vacía de la mesa, abrir negociación. Mandar un ojeador a otro destino (queda guardado en `market.scouting`).
- `fabrica`: encargar, reparar, montar, obra con precinto. `personal`: extender, ascender, desvincular. `boxes`: plan y práctica. `academia`: prueba, visita, butaca, fichar, soltar.
- Medidas sin desborde: las nueve a 390; `auto`, `desarrollo`, `motor` y listas de `mercado` a 360; `auto`, `desarrollo` y `motor` a 1920.

## Qué hay en cada una
- **`pilotos/`** `gente.ts` es la base de las pantallas de personas: puerta `ask(nombre, respaldo, …args)`, `texto(key,vars)`, palabras para escalas, `clausulas`, `promesaCon`, `duelo`, `fechas`. Pantalla: `Duelo`, `Anio`, `Piloto`, `Decidir`, `Reglas`, `Cita`, `necesita.ts` (qué urge). `/<id>` ajeno → `FichaPiloto` de mercado.
- **`fabrica/`** `taller.ts` (cuentas), `Stock`, `Encargo` (normal o apuro, montar, reparar), `Marcha` (tandas y freno), `Obras`. Rutas: `fabrica/<pieza>`, `fabrica/obras`, `fabrica/<instalación>`.
- **`personal/`** `datos.ts`, `Organigrama`, `Persona`, `Vence`. Rutas: `personal/<id>` (ajeno → `FichaStaff`), `personal/<rol>`.
- **`boxes/`** `datos.ts`, `Parrilla`, `Cuadrilla` (21 puestos alrededor del auto), `Entrena`. `futuro` repite la cuenta de `pitWeek` salvo que exista `pitForecast` (pedido en PENDIENTES).
- **`academia/`** `datos.ts`, `Escalera`, `Juvenil` (butacas, FP1, pruebas, soltar, negociar), `Busca`. Ruta `academia/buscar`.
- **`motor/`** `datos.ts` (`filas`, `reparto`: gasta cupo y usados, y pone la sanción donde se puede pasar), `Elementos`, `Motorista` (contrato, firma, foco, motor propio). Rutas: `motor/<ICE…>`, `motor/motorista`, `motor/<motorista>`.
- **`auto/`** `Mapa`, `Brecha`, `Pieza`, `Mejoras`, `Uneven`; `comun.ts` lo importan `desarrollo`, `fabrica` y `motor`.
- **`desarrollo/`** `Ideas` (las tres piezas que más rinden de acá a fin de año), `Cupo`, `Linea`, `Proyecto` (`whatIf` prueba en una copia), `Nuevo`, `Proximo`. Rutas: `<proyecto>|nuevo|nuevo-<pieza>|proximo`.
- **`mercado/`** `Butacas`, `Mesa`, `Listas`, `Ojeadores`, `Ficha` (`Contra`: diferencia de nivel contra quien tenés). Rutas: `butacas|mesa|pilotos|personal|personal:<puesto>|ojeadores`, id de persona o de negociación.

## Reglas que hay que respetar
- La UI no importa `@core/mgmt`: consultas con `query`/`ask`, acciones con `run`.
- Mostrar `measured ?? expected`; nunca `stats`, `correlated`, `hidden`, `tech.ceiling` ni `tech.concept`.
- `facilityInfo` y los avisos devuelven claves `fac.*`, `dev.*`, `warn.*`: hay textos de respaldo en `comun.ts` (`WARN`).
- Sin usar todavía: `hireEngineers`, `gridAudit`, `tech.launch`, `tech.lessons`, `weekend.updates`.

## Consultas y trampas
- `motor`: `puAllowance`, `puRisk`, `puMode`/`setPuMode`, `changePuElement(car, tipo, índice|'new')`, `puView`, `puOptions`, `signPu`, `setPuFocus` (sólo equipo de fábrica), `startOwnPuProgram` (taller 8 y US$ 60 M en caja). Cambiar de motorista se puede sólo antes del 1 de junio.
- `run` devuelve `{ok, value}`; el precinto (`Seal`) espera un booleano en `onSeal`.
- `.des-ideas` es de `Proximo.tsx` y `.des-piezas` de `Ideas.tsx`: no mezclarlas.
- `advanceDay` no pasa de un fin de semana de carrera sin correr: con `alpine-jul` se frena el 24 de julio.

## Cómo capturar y probar
Servidor compartido en 5317 (no levantar otro ni frenarlo). En `/tmp/claude-0/s/446207330628/scratchpad/pantallas-equipo/` (temporal, puede no estar): `fx/*.json` (partidas reales: alpine-jul, ferrari-abr, mercedes-oct, cadillac-feb) y `shot.mjs`:
`FULL=1 SEAL=1 AFTER="expr con G()" MUT="js sobre g,t" node shot.mjs etiqueta alpine-jul "ruta1,ruta2" pc,m,xs,hd "T('Botón').click();await W(400)"`. Avisa desborde, letra menor a 12 px y errores de consola. Si Vite recarga por cambios ajenos, repite la partida.
Para avanzar días o mover un deslizador desde el guion, anteponer el contenido de `dias.js` (`D(n)`, `SL(input, valor)`). `python3 hoja.py <columnas> <captura:alto> …` junta varias capturas en `shots/hoja.png`.
