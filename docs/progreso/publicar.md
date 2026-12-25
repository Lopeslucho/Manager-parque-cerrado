# publicar (link privado en claude.ai)
El usuario dio el ok el 25/12: publicar cuando el límite llegue al 95 %, con los agentes ya cerrados. Privado, sólo para esa persona.
1. `npm run publicar:armar` → `dist/` (unos 12 archivos de código en vez de 100; `vite.publicar.config.ts`).
2. Prueba rápida: página dentro de un marco aislado y con política estricta (hecha el 25/12: título sin errores).
3. Subir por tandas, porque cada envío admite 256 archivos y 64 MB: primero `index.html`, `assets`, `models` y `audio`; después `tracks`; después `img`.
4. Declarar las capacidades: `ui {claims:"all"}`, `downloads true`, `db {}` y `user {}` (guardado en la nube y exportar partida: `src/app/cloud.ts`).
5. Al actualizar, mandar sólo los archivos que cambiaron.
No se sabe todavía si aceptan `.pak` y `.bin`; si no, cambiar la extensión.
**25/12, 17:40 ART o después: no retomar.** El usuario lo pidió. Cerrar agentes y publicar antes de esa hora; seguir sólo cuando lo diga.
