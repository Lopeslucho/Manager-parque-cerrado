# pantallas-equipo (src/ui/screens/{pilotos,fabrica,personal,boxes,academia,motor,auto,desarrollo,mercado})
En curso (25/12): sigue lo de pantallas-auto y pantallas-gente; mientras se escribe, los planes y consultas de lo que falta siguen en esas dos notas.
- `pilotos`: hecha y probada con clics (charla, estatus, bajar, rescindir, reglas con precinto). Partes: `necesita.ts` (qué pide cada uno), `Cita.tsx` (anotar algo en la agenda desde cualquier pantalla), `Duelo`, `Anio`, `Piloto`, `Decidir`, `Reglas`.
- Probar: `cd /tmp/claude-0/s/446207330628/scratchpad/pantallas-equipo && FULL=1 node shot.mjs etiqueta alpine-jul "pilotos" pc,m "T('Botón').click()"`; `SEAL=1` cierra el primer precinto y `AFTER="expr con G()"` imprime el estado. Partidas en `fx/`, se rehacen con `fix.ts`.
