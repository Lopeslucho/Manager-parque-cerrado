# publicar (link privado en claude.ai)
**Hecho el 25/12 a las 16:28 (hora argentina).** Privado, sólo lo ve su dueño: https://claude.ai/artifact/BD5EruXgurHxaJoHGdjk1f (`slug` 52aaec98-5d8d-4ee5-b549-1370b5d73862, 308 archivos, 65 MB).
**No retomar el 25/12 a las 17:40 ni después:** lo pidió el usuario. Seguir sólo cuando lo diga.

## Actualizarlo
1. `npm run publicar:armar` → `dist/` (`vite.publicar.config.ts`: 12 archivos de código en vez de 100).
2. Probar `dist` en un marco aislado con política estricta (guion en `tools/borradores/prueba/`, `csp3.cjs`).
3. Subir con `publish_files`, `slug` y `base_version` sólo los archivos que cambiaron (casi siempre `index.html` y `assets/*`). Cada envío admite 256 archivos y 64 MB.
4. Capacidades ya declaradas: `ui {claims:"all"}`, `downloads`, `db` y `user` (guardado en la nube y exportar partida: `src/app/cloud.ts`). Se conservan solas.

`.pak` y `.bin` se sirven como descarga: el juego los lee bien, pero quien entre por un link **público** no los recibe. Antes de compartirlo así hay que cambiarles la extensión, y resolver las licencias de los trazados (`PENDIENTES.md`).
La página real no se pudo abrir desde el entorno de trabajo (pide la cuenta del usuario); se probó una copia igual.
