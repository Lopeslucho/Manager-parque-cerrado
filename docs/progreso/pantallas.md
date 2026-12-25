# pantallas (todo `src/ui` y `src/app`, menos `raceLoop.ts` y `audio.ts`)
Nota única: reemplaza a `pantallas-mundo.md` y `pantallas-equipo.md`. Kit y patrones: `docs/UI-GUIA.md`. Base y armazón: `interfaz.md`. Carrera: `pantallas-carrera.md`.

**Estado (25/12):** todas las pantallas existen. Segunda pasada de calidad (regla 18) hecha en todas: las dieciséis de la lista se miraron a 1440, 1920 y 390 y en sus estados límite.

## Hecho en esta tanda
- **`documental`**: afiche del año (foto de satélite `public/tracks/<id>/foto.webp` con el trazado alineado) y función a pantalla completa (`Cine.tsx`): avanza sola, pausa, flechas y espacio, línea de tiempo con la curva del campeonato. `planos.ts` arma el guion y tapa agujeros de más de 75 días. Rutas `documental/<año>:season|fired`.
- **`logros`**: vitrina con copas y placas dibujadas (`Trofeo.tsx`), «lo que tenés más cerca» (`avance.ts`, repite las condiciones de `core/mgmt/world/achievements.ts`). Ruta `logros/<id>`. Un logro nuevo del núcleo aparece solo en el último estante; su dibujo va en `PIEZA`.
- **Ayudas**: `shell/Primeros.tsx` (guía de 12 pasos: franja en el flujo, no tapa; se cumple sola con lo que hacés; estado en `prefs.guia`), `shell/Manual.tsx` (tecla H: consejos de la pantalla, glosario con buscador; también en el Finder), `shell/consejos.ts` rota los tres consejos de cada pantalla. `kit/ayudas.tsx`: `<Que de="attr|part|facility|area|role|compound|trait|<grupo de modo>" k={…}>` explica un nombre al pasar o tocar (`dentro` si ya está en un botón) y `ayudaDe(de, k)` da el texto. Los textos viven en `src/content/help`.
- **`opciones`**: tope y contador de cuadros, temblor, desenfoque, subtítulos, prender la guía. **`creditos`**: juego de fans, mapas, voces, texturas.
- **PENDIENTES resueltos**: contador del correo igual en todos lados, globo «99+», `margenS(s, rival)`, margen real en calendario, desgaste real por circuito (`desgaste` en `calendario/pista.ts`), clima y voces en `personal/Adentro.tsx`, lo sumado para la próxima carrera en `agenda`, órdenes de equipo en `clasificacion/<fecha>`.

## Segunda pasada
- **Títulos que responden**: el título dice la conclusión («Te falta un piloto», «La caja está en rojo», «Audi te saca 0,18 s por vuelta»), no el nombre de la pantalla. Faltan Cuaderno e Historia.
- **Sin equipo**: `shell/Afuera.tsx` (`CERRADAS`: dieciséis pantallas dicen por qué están cerradas y vuelven al escritorio), `escritorio/SinEquipo.tsx` (propuestas, puertas, reputación). El armazón muestra a la persona, no al equipo.
- **Contestar sin ir al correo**: `correo/Pendiente.tsx` en política y directorio.
- **Mercado**: la mesa que se cae queda a la vista tres días con el motivo (`mercado/caida.ts`).
- **Pretemporada**: clasificación, boxes, rivales, directorio e historia no muestran gráficos ni puestos sin carreras.
- **Probado con clics**: charla a solas, subir al reserva, negociar con un juvenil, montar, reparar y encargar piezas, delegar el taller, mandos de opciones (sobreviven a la recarga), función del documental con teclado, favor político, firmar con otro equipo.
- **Sin probar con clics**: cena, renegociar promesa y oferta rival (pilotos); butaca de juvenil y FP1 (academia); contratar una obra (fábrica). **Sin ver con datos reales**: gráfico de la suerte lleno, órdenes de equipo, caja en rojo y butaca vacía (se forzó el estado).

## Reglas y trampas
- Consultas con `query` (`@app/api`) o `ask(nombre, respaldo, …args)` (`clasificacion/comun.ts`); acciones con `run` (`@app/store`), que devuelve `{ok, value}`. Nunca mutar `s` fuera de `run`. `sandbox` copia el estado para preguntar «¿y si…?».
- Mostrar `measured ?? expected`; nunca `stats`, `correlated`, `hidden`, `tech.ceiling`, `tech.concept` ni `carRatings` de un rival (es la verdad: va `estimatedRatings`).
- `facilityInfo` y los avisos devuelven claves (`fac.*`, `dev.*`, `warn.*`): se leen con `say`. `Seal` espera un booleano en `onSeal`.
- El color de un equipo puede ser igual al rojo de «mal» o al del rival: en rivales, `propio()` lo cambia.
- `finde` y `finanzas` usan clases `.fin-`. Los selectores `.xxx header` alcanzan los de `Panel`: usar `> header`. `.des-ideas` es de `Proximo.tsx` y `.des-piezas` de `Ideas.tsx`.
- `r.country` es el nombre; `Flag` usa `r.nat`. `advanceDay` no pasa de un fin de semana sin correr.
- Cambiar de motorista, sólo antes del 1 de junio. `politica/votos.ts`: la chance de que salga una votación es un cálculo propio, no del motor. Los colores históricos de `historia/anios.ts` no son oficiales.
- Sin usar: `hireEngineers`, `gridAudit`, `tech.launch`, `tech.lessons`, `weekend.updates`.

## Cómo probar
Servidor único en :5317 (no levantar otro ni frenarlo). En `/tmp/claude-0/s/446207330628/scratchpad/pantallas-2/` (temporal): `shot.mjs <partida> "ruta1,ruta/param" pc|m|xs|hd` (capturas en `cap/`, avisa desborde y errores; `FULL=1`, `TAG=`), `act.mjs <partida> <ruta> <nombre> [tamaño] <<< "código"` (clics: `p, shot(n), val(expr con s y t), click, btn, log`), `hoja.py <columnas> <ancho> <salida> capturas…`, `gen.mjs <equipo> <hasta> <salida> <semilla>` (arma partidas). Cortan la recarga de Vite. Partidas en `fx/`: will-ene, alpine-pr y alpine-jul (julio 2026), ferrari-abr, mercedes-oct, cadillac-feb, alpine-despido, merc-28 (sin equipo, dos años archivados).
