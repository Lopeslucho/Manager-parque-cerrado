# pantallas-equipo (`src/ui/screens/{pilotos,fabrica,personal,boxes,academia,motor,auto,desarrollo,mercado}`)
Reemplaza a `pantallas-auto.md` y `pantallas-gente.md`. Encargos: `docs/encargos/pantallas-{comun,auto,gente}.md`.

**Estado:** las nueve pantallas están hechas y compilan. Segunda pasada (regla 18) de `auto`, `desarrollo` y `mercado`: EN CURSO.

## Qué hay en cada una
- **`pilotos/`** `gente.ts` es la base de las pantallas de personas: puerta `ask(nombre, respaldo, …args)`, `texto(key,vars)`, palabras para escalas, `clausulas`, `promesaCon`, `duelo`, `fechas`. Pantalla: `Duelo`, `Anio`, `Piloto`, `Decidir`, `Reglas`, `Cita`, `necesita.ts` (qué urge). `/<id>` ajeno → `FichaPiloto` de mercado.
- **`fabrica/`** `taller.ts` (cuentas), `Stock`, `Encargo` (normal o apuro, montar, reparar), `Marcha` (tandas y freno), `Obras`. Rutas: `fabrica/<pieza>`, `fabrica/obras`, `fabrica/<instalación>`.
- **`personal/`** `datos.ts`, `Organigrama`, `Persona`, `Vence`. Rutas: `personal/<id>` (ajeno → `FichaStaff`), `personal/<rol>`.
- **`boxes/`** `datos.ts`, `Parrilla`, `Cuadrilla` (21 puestos alrededor del auto), `Entrena`. `futuro` repite la cuenta de `pitWeek` salvo que exista `pitForecast` (pedido en PENDIENTES).
- **`academia/`** `datos.ts`, `Escalera`, `Juvenil` (butacas, FP1, pruebas, soltar, negociar), `Busca`. Ruta `academia/buscar`.
- **`motor/`** `datos.ts` (`filas`, `reparto`: gasta cupo y usados, y pone la sanción donde se puede pasar), `Elementos`, `Motorista` (contrato, firma, foco, motor propio). Rutas: `motor/<ICE…>`, `motor/motorista`, `motor/<motorista>`.
- **`auto/`** `Mapa`, `Brecha`, `Pieza`, `Mejoras`, `Uneven`; `comun.ts` lo importan `desarrollo`, `fabrica` y `motor`.
- **`desarrollo/`** `Cupo`, `Linea`, `Proyecto` (`whatIf` prueba en una copia), `Nuevo`, `Proximo`. Rutas: `<proyecto>|nuevo|nuevo-<pieza>|proximo`.
- **`mercado/`** `Butacas`, `Mesa`, `Listas`, `Ojeadores`, `Ficha`. Rutas: `butacas|mesa|pilotos|personal|personal:<puesto>|ojeadores`, id de persona o de negociación.

## Reglas que hay que respetar
- La UI no importa `@core/mgmt`: consultas con `query`/`ask`, acciones con `run`.
- Mostrar `measured ?? expected`; nunca `stats`, `correlated`, `hidden`, `tech.ceiling` ni `tech.concept`.
- `facilityInfo` y los avisos devuelven claves `fac.*`, `dev.*`, `warn.*`: hay textos de respaldo en `comun.ts` (`WARN`).
- Sin usar todavía: `hireEngineers`, `gridAudit`, `tech.launch`, `tech.lessons`, `weekend.updates`.

## Cómo capturar y probar
Servidor compartido en 5317 (no levantar otro ni frenarlo). En `/tmp/claude-0/s/446207330628/scratchpad/pantallas-equipo/` (temporal, puede no estar): `fx/*.json` (partidas reales: alpine-jul, ferrari-abr, mercedes-oct, cadillac-feb) y `shot.mjs`:
`FULL=1 SEAL=1 AFTER="expr con G()" MUT="js sobre g,t" node shot.mjs etiqueta alpine-jul "ruta1,ruta2" pc,m,xs,hd "T('Botón').click();await W(400)"`. Avisa desborde, letra menor a 12 px y errores de consola. Si Vite recarga por cambios ajenos, repite la partida.
