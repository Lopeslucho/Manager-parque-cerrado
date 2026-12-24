# pantallas-carrera (`finde`, `carrera`)
**Hecho:** lectura de diseño, tipos, motor y mgmt. Prueba: el motor corre una carrera entera con el cerebro real (scratchpad/run1.ts).
**En curso:** `carrera/` = motor.ts (puente), registro.ts (diferencias, vueltas, momentos), sesion.ts, textos.ts, mapa/, torre, paneles, decisiones.
**Próximo:** `finde/` (recorrido jueves a domingo), después dos vueltas de capturas.
**Decisiones**
- La sesión en vivo es siempre `#carrera/<FP1|Q|RACE|simulacro>`; `finde` prepara, aplica e informa.
- Diferencias calculadas con marcas de paso (24 por vuelta), no con `gapAhead`, para comparar dos autos cualesquiera.
- Mapa con dos vistas: circuito y reloj de diferencias (dónde salís si parás ahora). Radar armado con el pronóstico: anillos en minutos.
- Textos: se usa `src/content/race` si existe; si no, los propios de `carrera/textos.ts`.
**Scratchpad:** /tmp/claude-0/s/446207330628/scratchpad/pantallas-carrera/
