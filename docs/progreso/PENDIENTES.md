# Pendientes cruzados (de los informes de cierre)
- **Antes de publicar:** confirmar los términos de uso de OpenF1 (en el repo sólo hay constantes derivadas).

## De geodatos (24/12/2026)
- **Usuario/main:** decidir si se acepta OpenF1 (CC BY-NC-SA, no comercial) y MultiViewer (sin licencia conocida) como base de `public/tracks/*/track.json` en un repo público.

## De gestion-2 (25/12/2026)
- **guion (de gestion-2), `content/press/temporada.ts`:** la rueda de la presentación del auto (`launch`) ya sale, y es antes de los ensayos: sacarle `launch` a `t-pretemporada` («En los ensayos nadie muestra todo») y sumar tres o cuatro preguntas propias de ese día.
- **guion (de gestion-2), `content/press/facts.ts`:** `transferLog` tiene lo más nuevo adelante; el `.reverse()` de la línea 62 hace que `L.find` tome el pase más viejo de los últimos 45 días. Sacarlo.
- **créditos (de gestion-2), `docs/creditos/negocio.md`:** sumar las fuentes de ingresos 2025 por equipo (BlackBook Motorsport, «F1 team financial performance»; Sportico) y la del tope de Williams (formula1.com, revisión del tope 2025).

## De gestion (24/12/2026)
- **gestion:** `consultame` sigue sin efecto propio (opciones no lo muestra); borrarlo del tipo o darle uno.
- **tipos (de motor, `session.ts`):** pasar ahí lo que queda en `mgmt/augment.ts` (`PuElementState.km/since`) y borrar ese archivo.

## De guion-prensa (25/12/2026)
- **audio (de `guion-2`), `src/audio/carrera.ts`:** cada línea de radio trae ahora `dice` (clave grabada que significa lo mismo). Usarla cuando `dicho(...)` da null hace sonar 152 frases más; el cambio exacto y las frases por grabar están en `audio-frases.md`.
- **main:** las muestras de `node_modules/.cache/parque` son viejas y dicen «Marta Lindqvist» (la jefa de gabinete es Signe Halvorsen): rehacerlas con `npx tsx src/app/muestra.mts`.

## De pantallas-2 (25/12/2026)
- **mundo o gestion:** guardar en `archive` el puesto por fecha y las fechas de cada carrera archivada: el documental y la historia hoy los recalculan con `perRound`.

## De main (25/12/2026)
- **gestion:** en el informe a 10 años, semilla 3, Haas en manos de la IA queda muerto: 0 puntos en 2033-35, a 4 s de la pole y con la caja en −2 M. Un equipo así en la realidad se vende o recibe plata: darle una salida (venta, inversor o ayuda técnica). Los saltos de 5 o más puestos son 5,1 % (real 1,7 %).

## De motor-2 (25/12/2026)
- **datos (`tools/season/teams_pu.py`), antes de volver a correrlo:** los `car` de `teams.json` se recalcularon con `WP=dict(icePower=.015,ersDeploy=.009,ersHarvest=.007,driveability=.004,weight=.0015)` y `AUTO=dict(mclaren=0.43,mercedes=0.0,redbull=0.70,ferrari=0.41,williams=2.0,racingbulls=1.42,astonmartin=3.12,haas=1.65,audi=1.2,alpine=1.05,cadillac=3.1)`. El generador todavía tiene los valores viejos: si se corre así, los equipos quedan mal repartidos.

## De visual (25/12/2026)
- **pantallas-carrera, `carrera/carrera.css` línea 80:** en el celular el cartel del duelo queda de 50 px de ancho y el texto se sale del fondo: `.car-pista .car-due { max-inline-size: calc(100% - 340px) }` le gana a la regla de `.es-movil`. Cambiar esa línea a `.car:not(.es-movil) .car-pista .car-due { … }`.
- **mundo (`SaveMeta`) y pantallas `titulo` y `cargar`:** el auto de un equipo propio sale siempre con el diseño «flecha», porque la ficha de la partida no guarda la decoración elegida. Guardar `livery` en `SaveMeta` y usarlo en `titulo/index.tsx` y `cargar/index.tsx`.
- **pantallas (fábrica), `fabrica/Obras.tsx`:** la sede en 3D ya está hecha y probada como componente (`src/render/campus/Sede.tsx`); falta ponerla en la solapa Instalaciones. Arriba del archivo: `import { lazy, Suspense, useState } from 'react'; import { usePrefs } from '@app/prefs'; import { calidadDe } from '../carrera/camara'; const Sede = lazy(() => import('@render/campus/Sede'));`. Dentro de `Obras`: `const cal = usePrefs((p) => p.quality);`. Y como primer hijo de `.fab-obras`: `<div className="fab-sede"><Suspense fallback={null}><Sede levels={Object.fromEntries(OBRAS.map((k) => [k, t.facilities[k].level])) as Record<FacilityKey, number>} works={Object.fromEntries(OBRAS.map((k) => [k, !!t.facilities[k].upgrading]))} colors={t.colors} selected={sel} nombres={Object.fromEntries(OBRAS.map((k) => [k, OBRA[k].n])) as Record<FacilityKey, string>} quality={calidadDe(cal)} onPick={(k) => { sfx('tap'); onPick(k); }} /></Suspense></div>`. En `fabrica.css`: `.fab-sede { grid-column: 1 / -1; block-size: clamp(280px, 46vh, 520px); }`.
