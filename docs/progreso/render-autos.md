# render-autos (autos, cámaras, efectos, RaceView)
Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/render-autos (vite.config.mjs puerto 5377, shot.mjs = capturas; `node shot.mjs salida.png "tools/render/car.html?team=ferrari"`)
- Hecho: cars/ types, carModel (GLB → piel rígida fusionada), materials (pintura con escamas+barniz, uber de piezas), livery (pintor GPU con leyendas proyectadas en 3D), fleet (instancias, LOD, origen flotante, capas 4K), preview (renderCarPreview), contactShadow, history (interpolación C1 un tick atrás), animator (suspensión, ruedas, luces 2026, piloto, daños). fx/simpleWorld (mundo mínimo) y tools/render/fakeSession.
- En curso: camera/ (rig, tv, spots), fx/ (partículas, goma, vapor), index.ts (RaceView).
- Sigue: race.html, rondas de captura, boxes con mecánicos de arte-pista, Safety Car, podio, foto, repeticiones.
- Decisiones: auto = piel rígida en GPU (textura de matrices por auto y nodo), todo fusionado por LOD en 2-3 mallas instanciadas; librea = pase GPU a textura por capas; partículas analíticas en el shader con un solo búfer; mecánicos con huesos horneados a textura.
- Cámara TV (Dean Locke, director de F1): no hacer zoom detrás del auto que se va, latigazos, cámaras en frenadas y al ras del piano.
