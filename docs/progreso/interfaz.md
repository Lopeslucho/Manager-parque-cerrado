# interfaz (ui-base): traspaso
Encargo: `docs/encargos/ui-base.md`. Kit y patrones: `docs/UI-GUIA.md`. Muestras: `/?muestra=alpine#escritorio` (partida real al 7-4-2026) y `#muestrario`.

**Visto en navegador con el motor real (PC):** nueva partida → firma con precinto → escritorio → decidir ahí mismo → avanzar → fin de semana corrido por tu gente → resultado con causas.
**Hecho:** `src/app`, `src/ui/kit`, `src/ui/shell`; pantallas `titulo`, `nueva`, `escritorio`. `kit/causas.ts` tiene los textos base de causas (`src/content/explain.ts` gana si existe).

**Hecho en la segunda tanda (24-12):** `correo` (jugado con partida real: decidir, vencimientos, hilo, a quién afecta), `cargar` y «Continuar» (probados cerrando el navegador; copia, exportar, importar, borrar, y abrir una copia vieja no pisa lo último), `opciones` (seis solapas; se guarda y sobrevive a la recarga). `kit/efectos.ts`: `mailChoices` / `sides` / `fallbackChoice` dicen quién gana y quién pierde. `shell/Outside.tsx`: marco de las pantallas sin partida.

**Sigue, en este orden:** `calendario` (parámetro = circuito), `desafios` (`api.listScenarios`), `creditos` (`docs/creditos/*` + aviso) y `docs/creditos/interfaz.md`; título partido en celular (`.u-crece`); ayuda de la jefa de gabinete; pasada de la regla 18.

**Sin probar en vivo:** nube, `raceLoop`, equipo propio hasta la firma, auto 3D (`?3d`), fichas al pasar el mouse, 360 px.
**Pruebas:** `/tmp/claude-0/s/446207330628/scratchpad/interfaz/lib.mjs` (`abrir('pc'|'m'|'hd'|'xs', {perfil})`; con `perfil` la partida persiste entre corridas), `nuevo.mjs <equipo>` crea una partida real, `seguir.mjs <equipo> <pasos>` la juega, `hoja.py` junta capturas.

**Trampas**
- El modo «consultame» de la delegación no hace nada propio en el motor (en `pu` = resuelven; en el resto = yo). La pantalla ofrece «Decido yo / Hasta un límite / Resuelven», que sí existen (`maxM`, `notIf`).
- `fpsCap`, `showFps`, `cameraShake`, `motionBlur`, `subtitles` y los volúmenes de música, motores, radio, voz y ambiente todavía no los lee nadie: no se muestran (los volúmenes aparecen solos cuando exista `src/audio`).
- `api.advance` frena con `weekend` sin crear `s.weekend`: usá `enterWeekend()` / `delegateWeekend()` / `roundNow()` de `app/advance.ts`. `finde` y `carrera` son de pantallas-carrera.
- `simulateWeekend` se exporta del módulo `@core/mgmt/api`, no está en el objeto `api`.
- `ranking().areas` son puestos, no valores: para valores, `carRatings` / `estimatedRatings`.
- Dificultad: el núcleo sólo aplica calidad de decisión rival y pausa; faltan ancho de informes y paciencia del directorio. Al sumarlos, ampliar `LEVELS` en `nueva/data.ts`.
- Un canvas no resuelve `var()`; botón dentro de fila-botón: `InButton`; un solo Vite por proyecto (puerto 5317), que se recarga si otro edita.
- Capacidades a declarar al publicar: db, user, downloads.
