# interfaz (ui-base): traspaso
Encargo: `docs/encargos/ui-base.md`. Kit y patrones: `docs/UI-GUIA.md`. Muestras: `/?muestra=alpine#escritorio` (partida real al 7-4-2026) y `#muestrario`.

**Visto en navegador con el motor real (PC):** nueva partida → firma con precinto → escritorio → decidir ahí mismo → avanzar → fin de semana corrido por tu gente → resultado con causas.
**Hecho:** `src/app`, `src/ui/kit`, `src/ui/shell`; pantallas `titulo`, `nueva`, `escritorio`. `kit/causas.ts` tiene los textos base de causas (`src/content/explain.ts` gana si existe).

**Faltan (están en `registry.ts` sin carpeta: abren en blanco), en este orden:**
1. `correo`: lista + lectura; arriba lo que pide respuesta, con vencimiento y qué pasa si no contestás. `ChoiceList` + `run((a, s) => a.chooseInbox(s, id, opcion))`; parámetro = id. El escritorio ya navega acá.
2. `opciones`: prefs (`app/prefs.ts`), dificultad, delegación en tres modos (`settings.delegate`), accesibilidad, datos. `cargar`: `app/saves.ts`.
3. `calendario` (parámetro = circuito), `desafios` (`api.listScenarios`), `creditos` (`docs/creditos/*` + aviso de juego de aficionados ajeno a F1, FIA y equipos) y `docs/creditos/interfaz.md`.
4. Ayuda contextual de la jefa de gabinete; simulacro: «Al muro» ya va a `carrera/simulacro`, falta `api.buildDrill` del lado de carrera.

**Sin probar en vivo:** cargar una partida guardada y «Continuar» (el autoguardado sí mostró «Guardado»), nube, `raceLoop`, equipo propio hasta la firma, auto 3D (`?3d`), fichas al pasar el mouse, 360 px, `nueva` y avanzar en celular. Falta la segunda vuelta de calidad (regla 18).

**Trampas**
- `api.advance` frena con `weekend` sin crear `s.weekend`: usá `enterWeekend()` / `delegateWeekend()` / `roundNow()` de `app/advance.ts`. `finde` y `carrera` son de pantallas-carrera.
- `simulateWeekend` se exporta del módulo `@core/mgmt/api`, no está en el objeto `api`.
- `ranking().areas` son puestos, no valores: para valores, `carRatings` / `estimatedRatings`.
- Dificultad: el núcleo sólo aplica calidad de decisión rival y pausa; faltan ancho de informes y paciencia del directorio. Al sumarlos, ampliar `LEVELS` en `nueva/data.ts`.
- Un canvas no resuelve `var()`; botón dentro de fila-botón: `InButton`; un solo Vite por proyecto (puerto 5317), que se recarga si otro edita.
- Capacidades a declarar al publicar: db, user, downloads.
