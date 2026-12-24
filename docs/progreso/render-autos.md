# render-autos (autos, cámaras, efectos, RaceView)
Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/render-autos
- Decisiones: auto = piel rígida en GPU (textura de matrices por auto y nodo), todo fusionado por LOD en 2-3 mallas instanciadas; librea = pase GPU a textura por capas (un auto = una capa); partículas con simulación analítica en el shader y un solo búfer; mecánicos con huesos horneados a textura.
- Referencias de cámara TV: Dean Locke (director de F1): no hacer zoom detrás del auto que se va, latigazos, cámaras en frenadas y al ras del piano. Luces traseras 2026: 1 destello = MGU-K a menos de 350 kW, 2 = sin entregar, rápido = recargando a fondo; ámbar en espejos por debajo de 20 km/h.
- En curso: cars/ (modelo, materiales, flota).
