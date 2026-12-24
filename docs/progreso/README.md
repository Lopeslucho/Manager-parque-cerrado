# Progreso
Cada agente mantiene acá su nota. Encargos originales en `docs/encargos/`. Tandas: A datos + motor + núcleo + interfaz base; B gestión + guion + estrategia; C render + audio + arte; D pantallas; E integración, balance y pruebas.

## Directorio para SendMessage (los nombres ya no resuelven: usá el id)
main · datos-temporada a0c91d98afa7d536e · datos-juveniles a7b101e603df149b2 · datos-circuitos af05ca9adc1bfecfc · datos-historia a97b5edc8fe9c3840 · geodatos a7e34f986d8b74649 · blender-auto a4fe603700a5199e5 · audio aaaf58048946cb36d · motor-fisica a94f373ea4c90215b · motor-estrategia ac5b0060b2b318ca6 · nucleo a084bb49263ba6877 · tecnica a7daebeb77a4f81ed · personas ad706c25ca9edde5d · negocio a0ef289a69048c99d · mundo af01363827ce81e26 · guion-historias a5376f99c467646bc · guion-prensa a148e4477a52186e3 · render-circuito a383da078317a3a72 · render-autos a64ad17364d6cb380 · ui-base a8dd1d9551576687f · disenador-juego ad01cece58ff252ee · arte-fabrica a13e78a790f11f1d4 · arte-pista a95585826de70b0a3

Escribirle a un agente en pausa lo despierta y gasta cupo: hacelo sólo si es imprescindible. En pausa ahora (tandas B y C): tecnica, personas, negocio, mundo, guion-*, render-*, audio, arte-*. Los despierta main.

- herramientas: a7444aa846ff4f496 (repos y herramientas → docs/HERRAMIENTAS.md)

## Pausa pedida por el usuario (23-12-2026, 19:05 hora argentina)
Frenados con trabajo a medias (se reanudan por id): datos-temporada, datos-juveniles, datos-circuitos, geodatos, motor-fisica, motor-estrategia, nucleo, blender-auto, ui-base, mundo, personas, negocio, tecnica, guion-historias.
Terminados: datos-historia, disenador-juego.
Sin retomar desde la primera pausa: guion-prensa, render-circuito, render-autos, audio, arte-fabrica, arte-pista.
Al reanudar: avisarles que lean docs/DISENO-JUEGO.md y los tipos ampliados (game.ts, session.ts, api.ts), y arrancar por tandas.

## Retomado (23-12-2026, 23:52 hora argentina)
En marcha: nucleo, motor-fisica, motor-estrategia, ui-base, tecnica, personas, negocio, mundo, datos-temporada, datos-juveniles, datos-circuitos, geodatos, blender-auto, herramientas.
En espera de docs/HERRAMIENTAS.md: audio, render-circuito, render-autos, arte-fabrica, arte-pista. En espera de cupo: guion-historias, guion-prensa.

## Pausa pedida por el usuario (24-12-2026, 00:00 hora argentina)
Terminado en esta tanda: datos-temporada. Frenados a medias (se reanudan por id): nucleo, motor-fisica, motor-estrategia, ui-base, tecnica, personas, negocio, mundo, datos-juveniles, datos-circuitos, geodatos, blender-auto, herramientas, guion-historias, render-autos.
Detalle al reanudar: ui-base reescribía src/app (no llegó a guardarse); negocio escribía board.ts; nucleo rehacía su última llamada; geodatos y herramientas tenían procesos en segundo plano que murieron; ya hay un GLB provisorio del auto.
El reinicio automático de las 4:55 quedó desactivado: se retoma cuando el usuario avise.

## Retomado (24-12-2026, 06:40 hora argentina)
En marcha los 15 frenados a las 00:00. En espera: audio, render-circuito, arte-fabrica, arte-pista (de HERRAMIENTAS.md), guion-prensa (de cupo).
- pantallas-auto: a392ac5b82c5e5a3d · ver encargo docs/encargos/pantallas-auto.md
- pantallas-gente: a324e20473e517143 · ver encargo docs/encargos/pantallas-gente.md
- pantallas-carrera: a06c98649cf1f3a9f · ver encargo docs/encargos/pantallas-carrera.md

## Límite de uso
Pedido del usuario: frenar solo cuando quede poco del límite de 5 h. Se mide con `list_events` de esta sesión, kind `rate_limit_event`, campo `five_hour.utilization`. Al llegar a ~0,90: frenar agentes, notas, guardar y avisar. El usuario pidió reanudar solo el 24-12 a las 11:40 (hay un aviso programado) y volver a frenar antes del tope.

## Pausa por límite de uso (24-12-2026, 06:55 hora argentina; motor-fisica sigue solo hasta ~96 %; todos retoman a las 11:45)
Terminados: datos-historia, datos-temporada, datos-juveniles, disenador-juego.
Frenados a medias: nucleo (temporada completa ya simula; hacía los bots tramposos I8), motor-fisica (carrera corre; corregía repases y banderas azules), motor-estrategia (revisaba el enganche con el bucle), ui-base (acento para equipos oscuros; después escritorio, título y nueva partida), tecnica (Red Bull 2028 pierde ritmo pese a 8 mejoras), personas, negocio (informes de balance), mundo, datos-circuitos (probabilidades oficiales de SC por GP), geodatos, blender-auto, herramientas, guion-historias, render-autos (auto con librea e instancias anda), pantallas-auto (auto: primera versión; sigue desarrollo), pantallas-gente y pantallas-carrera (por empezar a escribir).

## Retomado (24-12-2026, 11:41 hora argentina)
Los 17 a la vez, por pedido del usuario. Se vuelve a frenar cerca del 90 % del límite de 5 h.

## Forma de trabajo desde el 24-12 a las 11:50 (eficiencia, pedido del usuario)
- Retomar un agente viejo relee toda su historia: 17 a la vez gastaron un tercio del límite de 5 h. **No se retoman más por id.** Cada área cierra con una nota completa y la sigue un agente nuevo que lee sólo la nota y el encargo.
- Pocos a la vez (3 a 5), en orden de TRASPASO §4, y sin pausarlos a mitad de camino.
- Siguen hasta terminar: nucleo, motor-fisica, motor-estrategia, ui-base. Cierran ahora: el resto.
