# datos-temporada
**Hecho:** teams, pu, drivers, regs, sponsors, staff (.json), research/temporada.md, research/validar_temporada.py, créditos. Validación sin errores; formas revisadas con `tsc` contra los tipos reales.
**Próximo paso:** ninguno propio.
**Decisiones**
- Ritmo 2026: déficit contra el mejor de la misma tanda (igual que `seg` en calib2026.json), promediado con mi cálculo de F1DB.
- `colors.timing` (campo extra, no está en RawTeam) = color oficial de cronometraje.
- Titular = contract.role distinto de 'reserve'. Reserva que corre en otra categoría: team + series 'OTHER'.
- Staff: ids `x-` = ficticios. Si hay dos en el mismo puesto, el titular va primero (staffOf toma el primero).
- Doohan queda libre: Haas lo anunció el 3-feb-2026, después de enero.
**Estimados y dudas:** ver src/core/data/json/research/temporada.md.
**Scratch:** /tmp/claude-0/s/446207330628/scratchpad/datos-temporada/gen (teams_pu.py, drivers.py, regs.py, sponsors.py, staff.py escriben los JSON; editar ahí y volver a correr).
