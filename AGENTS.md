---
description: Reglas y mapa de «Parque Cerrado», simulador de mánager de F1 en navegador (TypeScript, React, three.js).
---
# Parque Cerrado: guía para el agente

Simulador de mánager / jefe de equipo de Fórmula 1 para navegador. Temporada 2026 real, uso personal, sin logos oficiales. **Hablá con el usuario siempre en español rioplatense, muy breve y claro. Si no sabés algo o si está equivocado, decíselo.**

## Antes de tocar nada
1. `docs/TRASPASO.md`: qué está hecho, qué falta, en qué orden seguir y qué está roto.
2. `docs/REGLAS-DEL-JUEGO.md`: lo que pidió el usuario. Manda sobre todo lo demás.
3. `docs/DISENO-JUEGO.md` (diseño de juego), `docs/DESIGN.md` (arquitectura e identidad visual), `docs/UI-GUIA.md` (interfaz).
4. `docs/encargos/<área>.md` (encargo original de cada parte) y `docs/progreso/<área>.md` (en qué quedó).

## Comandos
- `npm install` (sin `--force`; versiones fijadas por compatibilidad)
- `npm run dev` (Vite; no deja dos servidores a la vez del mismo proyecto)
- `npm run typecheck` · `npm test` · `npm run build`
- Vista con partida de muestra: `/?muestra#<pantalla>`, otro equipo `/?muestra=ferrari#auto`, piezas de interfaz `/?muestra#muestrario`
- Calibración del motor: `npx tsx tools/balance/engine-report.ts race|pole|wear`; los demás informes están en `tools/balance/`

## Reglas que no se rompen
- **Realismo primero.** Datos y reglas reales; lo que no se sabe se estima y se anota como estimado. Nada de memoria: verificá en la fuente.
- **Sin trampas de la IA.** Rivales con las mismas reglas, plata y física. La dificultad sólo cambia qué tan bien deciden.
- **PC es la plataforma principal.** El celular baja calidad gráfica, nunca funciones.
- `src/core` es puro y determinista: sin DOM, sin `Math.random()`, sin `Date.now()`. El azar sale de `src/core/util/rng.ts`.
- `GameState` es JSON puro. Lo cambian sólo las funciones de `src/core/mgmt`, que devuelven `ActionResult`. La interfaz usa la API (`src/core/mgmt/api.ts`) mediante `run(...)` y `query(...)` de `src/app`.
- Los contratos están en `src/core/types/`. Si cambiás uno, actualizá a todos los que lo usan en el mismo cambio.
- `src/core/data/json/calib2026.json` es sólo para calibrar: **no se importa en el juego** (mostraría resultados reales que el jugador no debería conocer).
- Todo guardado lleva versión y migración.
- three.js queda en 0.187: `postprocessing` exige menos de 0.188.
- Todo texto visible va en `src/content`, con voseo y vocabulario real de F1. Nada ofensivo, delictivo ni de la vida privada de personas reales.
- Recursos sólo con licencia que permita redistribuir; cada fuente se anota en `docs/creditos/`. Sin logos ni imágenes oficiales de F1, FIA, equipos o marcas. El juego muestra que es de fans, no oficial y ficticio.
- Interfaz: sólo tokens y piezas de `src/ui/kit`. Sin neón, sin tarjetas genéricas, sin emojis. Los colores de tiempos (violeta, verde, amarillo) no se usan de adorno.
- Sin apuro: primero una versión completa, después una pasada de mejora contra la mejor referencia real. Verificá de verdad (tipos, pruebas, capturas miradas) antes de decir que algo está listo.
- Guardá en GitHub seguido. **Si venís de otra herramienta (Antigravity, Gemini u otra), nunca en `main`:** trabajá en una rama `gemini/<tema>`, un commit por tarea, y dejá el informe en `docs/progreso/gemini.md`. El usuario la hace revisar antes de pasarla a `main`.

Lo que cada área le pide a otra, y las fallas conocidas, están en `docs/progreso/PENDIENTES.md`: leelo antes de tocar un área y borrá la línea cuando la resuelvas.
