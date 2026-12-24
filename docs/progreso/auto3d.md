# auto3d (modelo 3D del auto)
Scratchpad: /tmp/claude-0/s/446207330628/scratchpad/auto3d (venv con bpy 5.3.1, ref/ con reglamento FIA y fotos de consulta)
- Hecho: tools/blender/f1geom.py (biblioteca de superficies). Cotas sacadas del Apéndice C2 del reglamento técnico 2026.
- En curso: tools/blender/f1car.py (definición del auto).
- Sigue: build_car.py (Blender: AO, glb), pack.mjs, livery.py, render.py, safetycar.py.
- Contrato de nodos acordado con render-autos: body, hub_XX>upright_XX+wheel_XX, arms_XX, front_wing>fw_flap, rear_wing>rw_flap, steering_mount>steering>hands, driver>helmet, rain_light; sufijos _1 _2.
- 24/12: f1car.py arma las 3 LOD; export_car.py + pack.mjs (npm en scratchpad/auto3d/npm, GLTFT=esa carpeta) generan public/models/car.glb (provisorio ya publicado y avisado a render-autos). three.html + cap.cjs en el scratchpad = prueba en three.js. preview.py = renders de control Cycles.
- En curso: rondas de mejora de forma contra fotos (scratchpad/auto3d/ref/img).
