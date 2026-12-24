# Encargo común de las pantallas

Leé, en este orden: `docs/REGLAS-AGENTES.md`, `docs/REGLAS-DEL-JUEGO.md`, `docs/UI-GUIA.md`, `docs/DISENO-JUEGO.md`, `docs/DESIGN.md` (identidad visual) y los tipos de `src/core/types/`.

- Escribís sólo en `src/ui/screens/<tus ids>/` y tu nota `docs/progreso/<tu-nombre>.md`. Si falta algo en el kit, pedíselo a ui-base (id a8dd1d9551576687f); si falta algo en la API, al dueño del subsistema (ids en `docs/progreso/README.md`). No lo inventes ni lo dupliques.
- **Servidor de vista previa: uno solo, compartido, en http://localhost:5317.** Usalo. Si no responde, arrancalo vos en ese mismo puerto (`npx vite --port 5317 --strictPort`). No fuerces un segundo con `--bypass-lock` ni frenes uno que no arrancaste vos.
- El motor se está escribiendo al mismo tiempo: leé el código real de `src/core/mgmt/<área>` para saber qué datos y acciones hay. Consultas siempre con `query(...)`; cuando la función todavía no exista, la pantalla muestra un estado honesto, nunca números inventados. Al terminar tu primera versión, revisá de nuevo la API y conectá lo que apareció.
- Cada pantalla contesta una pregunta del jefe de equipo y deja decidir ahí mismo. Tiene que sentirse como el trabajo real: consecuencias, plazos, gente con nombre, incertidumbre. Nada de tablas de atributos sueltas.
- Investigá cómo lo resuelven los mejores (Football Manager, Motorsport Manager, F1 Manager, Out of the Park, transmisiones y programas reales de F1) y qué critican los jugadores. Tomá la idea, no el diseño.
- PC primero (1440×900 y 1920×1080), celular reordenado sin perder funciones.
- Dos vueltas: primero todas tus pantallas completas; después mirá capturas con ojo crítico, anotá los tres defectos más grandes de cada una y corregilos. Probá con Alpine, Ferrari, Mercedes y Cadillac, con listas vacías y largas, y la acción principal de punta a punta.
- Capturas: Playwright ya está instalado (`require('playwright')`, `chromium.launch()`); cerrá siempre el navegador. Miralas con Read.
