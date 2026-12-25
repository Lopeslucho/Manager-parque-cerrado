# guion-prensa — nota de progreso

Dueño de `src/content` y `tests/content`. Contratos: `src/content/INDICE-PRENSA.md` (claves y variables) y `types.ts`.

## Estado por punto del encargo
1. **Claves sin texto:** `labels.ts` (nombres de todos los enums), `explain.ts` (`explainKey(key, vars)`; devuelve la clave si no la conoce) y `documentary.ts`. Prueba `tests/content/claves.test.ts`: recorre `src/core` y una partida de 230 días y lista lo que falte.
2. **Prensa:** `press/facts.ts` (hechos citables) hecho; bancos en curso.
3. **Noticias:** `outlets.ts` (medios ficticios, con la voz de cada uno) hecho; bancos pendientes.
4. **Carrera (`race/`):** pendiente. `ui/screens/carrera/textos.ts` ya tiene respaldo propio de relato, decisiones y opciones.
5. **Ayuda (`help/`):** pendiente.
6. **Historias:** pendiente.
