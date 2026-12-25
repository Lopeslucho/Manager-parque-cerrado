# Pendientes cruzados (de los informes de cierre)
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.

## De gestion-2 (25/12/2026)
- **guion (de gestion-2), `content/press/temporada.ts`:** la rueda de la presentación del auto (`launch`) ya sale, y es antes de los ensayos: sacarle `launch` a `t-pretemporada` («En los ensayos nadie muestra todo») y sumar tres o cuatro preguntas propias de ese día.
- **guion (de gestion-2), `content/press/facts.ts`:** `transferLog` tiene lo más nuevo adelante; el `.reverse()` de la línea 62 hace que `L.find` tome el pase más viejo de los últimos 45 días. Sacarlo.
- **créditos (de gestion-2), `docs/creditos/negocio.md`:** sumar las fuentes de ingresos 2025 por equipo (BlackBook Motorsport, «F1 team financial performance»; Sportico) y la del tope de Williams (formula1.com, revisión del tope 2025).

## De guion-prensa (25/12/2026)
- **audio (de `guion-2`), `src/audio/carrera.ts`:** cada línea de radio trae ahora `dice` (clave grabada que significa lo mismo). Usarla cuando `dicho(...)` da null hace sonar 152 frases más; el cambio exacto y las frases por grabar están en `audio-frases.md`.
- **main:** las muestras de `node_modules/.cache/parque` son viejas y dicen «Marta Lindqvist» (la jefa de gabinete es Signe Halvorsen): rehacerlas con `npx tsx src/app/muestra.mts`.

## De motor-2 (25/12/2026)
- **datos (`tools/season/teams_pu.py`), antes de volver a correrlo:** los `car` de `teams.json` se recalcularon con `WP=dict(icePower=.015,ersDeploy=.009,ersHarvest=.007,driveability=.004,weight=.0015)` y `AUTO=dict(mclaren=0.43,mercedes=0.0,redbull=0.70,ferrari=0.41,williams=2.0,racingbulls=1.42,astonmartin=3.12,haas=1.65,audi=1.2,alpine=1.05,cadillac=3.1)`. El generador todavía tiene los valores viejos: si se corre así, los equipos quedan mal repartidos.
- **pantallas (`clasificacion/comun.ts`, `documental/planos.ts`):** cada fila de la tabla trae ahora `posRound` (puesto después de cada fecha, con el desempate oficial) y `archive[].rounds[].date` el día de la carrera. Usarlos y dejar el recálculo con `perRound` sólo para los años archivados antes, que no los tienen.
- **pantallas (`opciones/delegar.ts`) y contenido (`labels.ts`, `delegateMode`):** sacar «consultame»: ya no existe en ninguna partida. Después se borra del tipo `DelegateRule`.
- **pantallas (`directorio`):** `biz.owners[equipo].partner` (nombre, % y año) existe cuando entró un socio minoritario; convendría mostrarlo al lado del dueño.
- **contenido (`content/news`):** la noticia `fin.stake` (vars `equipo`, `socio`, `parte`, `monto`, `dueno`) usa el texto de reserva de `mgmt/business/texts.ts`; falta la propia.

## De visual (25/12/2026)
- **pantallas-carrera, `carrera/carrera.css` línea 80:** en el celular el cartel del duelo queda de 50 px de ancho y el texto se sale del fondo: `.car-pista .car-due { max-inline-size: calc(100% - 340px) }` le gana a la regla de `.es-movil`. Cambiar esa línea a `.car:not(.es-movil) .car-pista .car-due { … }`.
- **mundo (`SaveMeta`) y pantallas `titulo` y `cargar`:** el auto de un equipo propio sale siempre con el diseño «flecha», porque la ficha de la partida no guarda la decoración elegida. Guardar `livery` en `SaveMeta` y usarlo en `titulo/index.tsx` y `cargar/index.tsx`.
- **pantallas (fábrica), `fabrica/Obras.tsx`:** la sede en 3D ya está hecha y probada como componente (`src/render/campus/Sede.tsx`); falta ponerla en la solapa Instalaciones. Arriba del archivo: `import { lazy, Suspense, useState } from 'react'; import { usePrefs } from '@app/prefs'; import { calidadDe } from '../carrera/camara'; const Sede = lazy(() => import('@render/campus/Sede'));`. Dentro de `Obras`: `const cal = usePrefs((p) => p.quality);`. Y como primer hijo de `.fab-obras`: `<div className="fab-sede"><Suspense fallback={null}><Sede levels={Object.fromEntries(OBRAS.map((k) => [k, t.facilities[k].level])) as Record<FacilityKey, number>} works={Object.fromEntries(OBRAS.map((k) => [k, !!t.facilities[k].upgrading]))} colors={t.colors} selected={sel} nombres={Object.fromEntries(OBRAS.map((k) => [k, OBRA[k].n])) as Record<FacilityKey, string>} quality={calidadDe(cal)} onPick={(k) => { sfx('tap'); onPick(k); }} /></Suspense></div>`. En `fabrica.css`: `.fab-sede { grid-column: 1 / -1; block-size: clamp(280px, 46vh, 520px); }`.

## De prueba (25/12/2026)
- **motor-2, `mgmt/whatif.ts` (`buildDrill`) o `engine/strategy.ts`:** en el simulacro los autos del jugador no traen `plan`, el motor arma uno de carrera entera (la primera parada «vence» antes de la vuelta 47) y los dos entran a boxes en la primera vuelta. Pasaba en 6 de 6 partidas. Lo tapé en `carrera/index.tsx` dándoles un plan sin paradas; lo correcto es que lo ponga `buildDrill`. También cae lluvia desde la largada en 2 de 6: para el primer simulacro convendría pista seca.
- **motor-2, `world/agenda.ts`:** la interfaz ahora dice siempre «hueco» de agenda; en el núcleo quedan «ranuras» en el motivo «Necesita N ranuras…» y en la ayuda del descanso. Cambiarlas (la pantalla acepta las dos).
- **motor-2, `world/politics.ts` (grave, tapado en la interfaz):** si el jugador no contestó, `resolveVote` cierra la votación el día `votesOn` pero la carta queda esperando con `expires = votesOn`: contestarla da «Esa votación ya cerró» y el calendario quedaba trabado. Ahora la interfaz pide el voto la víspera y cierra la carta sola (`cerrarVotadas` en `src/app/store.ts`); lo correcto es que `resolveVote` la marque contestada con la opción por defecto y que `expires` sea el día anterior.
- **motor-2, `world/politics.ts`:** `p.title.toLowerCase()` escribe «us$ 10 m». Bajar sólo la primera letra, como en `emitNews` (líneas 108, 131 y 173).
- **motor-2, `mgmt/weekend.ts` línea 126 (primera práctica, muy visible):** `hashSeed(...)` puede ser negativo, así que `% 100 < 14` da verdadero en más de la mitad de los casos: en Australia corren FP1 diez novatos de los once equipos. Va `(hashSeed(...) >>> 0) % 100`. Además `rookieFor` no mira a quién eligió otro equipo: Rafael Câmara manejó a la vez un Ferrari y un Cadillac.
