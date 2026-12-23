# datos-temporada
**Hecho:** teams.json y pu.json (auto calibrado con la sensibilidad de `tecnica`, error < 0,01 punto contra startGapPct), drivers.json.
**En curso:** regs.json, sponsors.json, staff.json.
**Después:** research/temporada.md, créditos, validación.
**Decisiones**
- Ritmo 2026: déficit contra el mejor de la misma tanda (igual que `seg` en calib2026.json), promediado con mi cálculo de F1DB.
- `colors.timing` (campo extra) = color oficial de cronometraje; primary/secondary/accent = decoración.
- Titular = contract.role distinto de 'reserve'. Reserva que corre en otra categoría: team + series 'OTHER'.
- Doohan queda libre: Haas lo anunció el 3-feb-2026, después de enero.
**Scratch:** /tmp/claude-0/s/446207330628/scratchpad/datos-temporada/gen (teams_pu.py, drivers.py, regs.py, staff.py, sponsors.py escriben los JSON; editar ahí y volver a correr).
