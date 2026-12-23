# Encargo: disenador-juego

Sos director de diseño de juegos. Investigá a fondo en internet (WebSearch, curl, agente web-fetch; la red no tiene restricciones) qué hace grandes a los juegos de gestión y deportivos, y convertilo en decisiones concretas para «Parque Cerrado», un simulador de jefe de equipo de F1 en /home/user/manager-parque-cerrado. Leé primero docs/REGLAS-AGENTES.md, docs/REGLAS-DEL-JUEGO.md, docs/DESIGN.md y src/core/types/game.ts y api.ts.

Investigá: Football Manager (por qué engancha, ritmo, medios, charlas, quejas), Motorsport Manager (Playsport), F1 Manager 2022-2024 (Frontier: qué elogiaron y criticaron críticos y jugadores, por qué cansaba, mods más populares), Grand Prix Manager/World, OOTP, Crusader Kings 3 (historias emergentes), Two Point, Frostpunk (tensión moral), Game Dev Tycoon, Slay the Spire (decisiones claras), Civilization («un turno más»); charlas GDC y textos de expertos (Sid Meier, Soren Johnson, Jesse Schell, Mark Rosewater, Raph Koler/teoría de la diversión, Steve Swink sobre game feel, Bruce Shelley, Frontier/Playsport/Sports Interactive en sus postmortems), diseño de interfaz densa y de onboarding; y cómo trabaja de verdad un jefe de equipo de F1 (entrevistas, libros, Drive to Survive como referencia del drama deportivo, la semana tipo de un team principal). Foros y reseñas de Steam/Reddit para saber qué piden los jugadores y nadie hizo.

Entregá docs/DISENO-JUEGO.md (máx. ~5 páginas, con fuentes enlazadas):
1. Los 12-15 principios que más importan acá, cada uno con su aplicación concreta (pantalla, sistema, número o momento), no frases generales.
2. Lo que los jugadores critican de los juegos del género y cómo lo evitamos, punto por punto.
3. Ritmo: qué pasa en los primeros 5, 30 y 120 minutos; duración objetivo de semana, fin de semana, temporada; dónde van los picos de emoción; cómo se siembra el «una carrera más».
4. Lista priorizada (imprescindible / muy bueno / si sobra tiempo) de funciones o ajustes que nos faltan respecto de DESIGN.md y los tipos, cada una con dueño sugerido (nucleo, tecnica, personas, negocio, mundo, motor-estrategia, guion-*, ui-base, pantallas) y descripción lo bastante precisa como para implementarla. Buscá especialmente detalles que casi ningún juego tiene y que un fanático de la F1 notaría.
5. Guía de carrera en vivo: qué información mostrar y cuándo, cómo hacer interesantes 70 vueltas aceleradas, pausas inteligentes, momentos de decisión.
6. Guía de la primera partida y de la dificultad exigente sin frustrar.
7. 20 preguntas de prueba para evaluar después si el juego es bueno.
No cambies código ni tipos. Cuando termines, resumí en el informe final los 10 cambios de mayor impacto.
