# interfaz (ui-base): traspaso
Encargo: `docs/encargos/ui-base.md`. Kit y patrones: `docs/UI-GUIA.md`. Muestras: `/?muestra=alpine#escritorio` (partida real al 7-4-2026) y `#muestrario`.

**Visto en navegador con el motor real (PC):** nueva partida → firma con precinto → escritorio → decidir ahí mismo → avanzar → fin de semana corrido por tu gente → resultado con causas.
**Hecho:** `src/app`, `src/ui/kit`, `src/ui/shell`; pantallas `titulo`, `nueva`, `escritorio`. `kit/causas.ts` tiene los textos base de causas (`src/content/explain.ts` gana si existe).

**Hecho en la segunda tanda (24-12):** `correo` (jugado con partida real: decidir, vencimientos, hilo, a quién afecta), `cargar` y «Continuar» (probados cerrando el navegador; copia, exportar, importar, borrar, y abrir una copia vieja no pisa lo último), `opciones` (seis solapas; se guarda y sobrevive a la recarga). `kit/efectos.ts`: `mailChoices` / `sides` / `fallbackChoice` dicen quién gana y quién pierde. `shell/Outside.tsx`: marco de las pantallas sin partida.

**Tercera tanda (24-12):** `calendario` (parámetro = circuito; `pista.ts` calcula cómo le cae cada pista a tu auto con `areaWeights`/`carScore`), `desafios` (empezar de verdad, medallas guardadas en `prefs.medals`, objetivos también en el escritorio con `desafios/metas.tsx`), `creditos` + `docs/creditos/interfaz.md`, título partido en celular (`.pant-tit` en el kit), jefa de gabinete (`shell/Guide.tsx` y `shell/consejos.ts`: 40 s quieto o el mismo error dos veces; se apaga con un toque).

**Límite de carpetas:** `src/main.tsx`, `src/ui/App.tsx` y `src/ui/screens/registry.ts` NO son de interfaz. Las pantallas sin partida se enmarcan solas con `outside(...)` de `shell/Outside.tsx`; las medallas se escuchan desde `watchTeam`; el contador del correo sale de `attentionCount`.

**Regla 18 (comparado con Football Manager 24/26, F1 Manager 24 y Motorsport Manager).** Las tres diferencias y su arreglo: (1) no había atajos a lo propio ni vuelta atrás → volver, adelante y hasta seis pantallas fijadas en el riel y en «Más» (`shell/Atajos.tsx`, `router.step`, tecla P); (2) no se podía comparar → comparar pilotos o equipos desde cualquier ficha, con márgenes de duda (`kit/compare.tsx`, `openCompare`); (3) el inicio no contaba qué había cambiado → «Desde el lunes…» en el escritorio y al frenar el calendario (`app/cambios.ts`, `shell/Cambios.tsx`).

**Sigue:** cuando existan las pantallas ajenas que hoy tienen cartel, revisar que `cambios`, `consejos` y las fijadas lleven bien; sumar frases de `consejos.ts` para esas pantallas; `raceLoop` y nube.

**Sin probar en vivo:** guardado en la nube y descargas dentro de un artifact; auto 3D (`?3d`); ganar o perder un desafío jugándolo entero (la medalla se probó forzando el estado); lector de pantalla.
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
