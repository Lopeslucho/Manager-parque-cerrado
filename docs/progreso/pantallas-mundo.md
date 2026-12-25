# pantallas-mundo (12 pantallas de `src/ui/screens`)

Carpetas mías: finanzas, patrocinadores, directorio, agenda, prensa, politica, clasificacion, rivales, historia, logros, cuaderno, documental. No toco nada más.

## Estado
1. **clasificacion**: hecha. Probado con clic «Respaldar a Colapinto». Falta mirar: 390 px, sin carreras, Ferrari/Mercedes, 1920.
2. **finanzas**: hecha (Caja y tope / Presupuesto / Conseguir plata / Libro). Probado con clic: cambiar 2 partidas, pedir a los dueños, préstamo. Falta: crisis, exceso de tope, 390 px.
3. **agenda**: hecha (planificador de papel, reparto exacto de resultados, lo que queda afuera). Probado: anotar 3, sacar 1, avanzar 3 días.
4. **patrocinadores**: hecha (auto con calcos de cada marca, ficha, oferta con regateo, vencimientos). Probado: cortar, oferta, pedir más, firmar.
5. **directorio**: hecha (carta de los dueños, escalera confianza→aviso→plazo→afuera, qué pasa según el puesto final). Probado: anotar reunión, plazo forzado, renunciar.
6. **politica**: hecha (hemiciclo de la Comisión con FIA y FOM como llaves, pasillo, proponer, comisarios). Probado: votar, pasillo, proponer, protestar.
7. **rivales**: hecha (carriles por equipo con ritmo y estrenos por fecha; `#rivales/<equipo>` con duelo fecha por fecha pasado y calculado, zonas, operaciones, memoria). Probado: mandar fotos, entrar por fila.
8. **prensa**: hecha (conferencia con frases, contradicciones y promesas avisadas antes de contestar; tapa por edición con cabezal propio de cada medio; lo que dijiste; trato de cada medio). Probado: 3 respuestas, navegar notas, tapa llena y con una sola nota.
9. **cuaderno**: hecha (puntería: cada decisión como punto entre «mucho peor» y «mucho mejor»; promesas con plazo y pedir un cambio). Recalcula el juicio porque `core/mgmt/decisions.ts` lo da vuelta en `biz:pos` y `standing.team` (anotado en PENDIENTES).
10. Siguen, en orden: historia, logros, documental.
11. Al final: pasada de mejora (regla 18), 390 px, otros equipos, listas vacías y largas.

## Decisiones
- Una pregunta por pantalla y una forma distinta para cada una. Finanzas: «¿Llego a diciembre?» (caja con franja) y «¿Entro en el tope?» (barra por tramos).
- `clasificacion/comun.ts` tiene las ayudas compartidas: `mio`, `ask`, `chance`, `outlook`, `sandbox` (copia para preguntar «¿y si…?»), `odds` (prueba en copias).
- `outlook` lleva ruido (DRIFT .65, LIFT .4) calibrado con 3 temporadas archivadas: error 1,72 sin ruido, 1,13 con ruido.

## Cómo probar
Servidor único en :5317. Herramientas en `/tmp/claude-0/s/446207330628/scratchpad/pantallas-mundo/`: `gen.mjs` (arma partidas), `shot.mjs <fixture> "ruta1,ruta/param" pc|m|hd` (capturas, desborde, errores), `act.mjs` (clics). Partidas: alpine-jul, ferrari-abr, alpine-despido, merc-28.
Si `src/content/press` está a medias (lo escribe guion-prensa) la app no carga: `SINPRENSA=1 node shot.mjs …` pone un suplente sólo en ese navegador.
