# Categorías formativas 2026: fuentes y estimaciones

Fecha de corte del juego: enero de 2026. Consultado el 23 y 24 de diciembre de 2026, con la temporada ya terminada.

## Qué está verificado
- **Grillas de F2 (22) y F3 (30), equipos y números.** Tomadas de Wikipedia ([F2](https://en.wikipedia.org/wiki/2026_Formula_2_Championship), [F3](https://en.wikipedia.org/wiki/2026_FIA_Formula_3_Championship)) y contrastadas con las fichas de fiaformula2.com y fiaformula3.com. Las diferencias son cambios de fin de temporada (Bilinski a Hitech, Montoya a DAMS), que no afectan la grilla inicial.
- **Nacimientos.** Los 52 de F2 y F3 salen de Wikipedia; 51 se contrastaron con la ficha oficial y coinciden. Falta Varrone, que ya no tiene ficha.
- **Puntos de 2026** (`realStandings2026`): 52 de 52 coinciden con las tablas oficiales.
- **Formato, puntaje y grilla invertida**: [reglamento F2](https://www.fiaformula2.com/en/information/the-regulations-f2.DyImndAsBNFcqYOOm4yWS) y [reglamento F3](https://www.fiaformula3.com/en/information/the-rules-and-regulations-f3.6Iosy860VzDs0INyfKw37E).
- **Superlicencia**: tabla vigente desde marzo de 2026, según [Wikipedia](https://en.wikipedia.org/wiki/FIA_Super_Licence).
- **Academias**: páginas de cada programa y de cada piloto.

## Criterios
- **Varrone nació el 6-12-2000** según Wikipedia y Motorsport.com. 24h-en-piste da el 5-12 y La Voz de San Justo habla de noviembre.
- **Colnaghi va con bandera argentina**, que es la que usó en la F3 2026. Tiene doble nacionalidad.
- **Bedrin** figura como italiano, su licencia. **Nakamura-Berta** figura como japonés, aunque en 2026 corrió con licencia británica. **Chi** figura como chino, aunque corrió con licencia italiana.
- **Rivera es titular de Campos** aunque se perdió Melbourne por una lesión de febrero (lo cubrió Heuzenroeder).
- **Academias a enero de 2026.** Entran Slater (Audi, 23 al 26 de enero) y Nakamura-Berta (Williams, enero). Quedan afuera por ser posteriores: Dürksen (piloto de desarrollo de Mercedes, febrero), Dunne (Alpine, febrero o marzo), Chi (Aston Martin, abril), Hanna (Ferrari, octubre), Olivieri (Audi, diciembre) y Naël (Red Bull, para 2027).
- **Pin** aparece ligada a Mercedes como piloto de desarrollo, y **Palmowski** a Red Bull por la F1 Academy.

## Calendarios
- `calendar2026`: el anunciado, con Baréin y Yeda. Coincide con `calendar2026.json` de F1. F2 tiene 14 fechas y F3, 10.
- `calendar2026Real`: el que se corrió. Baréin y Yeda se cancelaron; F2 sumó Miami y Montreal (14 fechas) y F3 quedó en 9.

## Puntos de superlicencia (`superLicencePoints`)
Suma de 2023, 2024 y 2025 con la tabla de 2026, a partir de las posiciones finales de cada piloto. Por año cuentan como máximo un campeonato de verano-invierno y uno principal. Ajustes a mano:
- Menos puntos en Euroformula y otras grillas con menos de 16 autos (la norma descuenta 10 % por auto faltante; el porcentaje exacto es estimado).
- Un punto por cada FP1: Dunne 2, Beganovic 2, Shields 1.
- Tres por ganar Macao: Ugochukwu (2024) y Naël (2025).
- No se sumó el bono de 2 puntos por temporada sin sanciones, porque no hay registro completo.

`superLicenceByYear` guarda el detalle por año, para que los puntos venzan a los tres años.
A enero de 2026 llegan a 40: Câmara, Slater, Taponen, Wharton y Giltaire. Boya queda en 39.

## Estimaciones propias
- **Atributos.** Media ponderada con los pesos de `src/core/mgmt/people/model.ts`. Se fijó un nivel por piloto a partir de sus resultados de 2023 a 2026 y se repartió según experiencia y virtudes conocidas. Hay un desvío chico, siempre igual para cada piloto.
- **Contraste.** El orden de niveles se comparó con el campeonato real de 2026 (correlación de Spearman: F2 0,82; F3 0,93) y con el [Top 50 de 2025 de Formula Scout](https://formulascout.com/formula-scout-top-50-drivers-of-2025-10-1/137251). De ahí salieron tres correcciones: se sumaron seis pilotos que faltaban (Strauven, Giltaire, Munoz, Roussel, Bohra, Collet), subió Slater y bajó Herta, con poca adaptación al auto y a las pistas.
- **Medias:** F2 66,7; F3 55,5; otras 52,7. La de F2 queda apenas arriba de 60-66 para no romper la escala de `drivers.json`, donde el campeón de F2 2025 ronda 79.
- **Potencial.** Sólo Câmara y Slater pasan de 90.
- **Niveles de equipo:** mezcla de 2025 y 2026. **Colores de equipo y cascos:** aproximados, sin verificar uno por uno.
- **Costos por asiento.** F2: 3,0 M USD (rango 2,3 a 4,7). F3: 1,6 M USD (1,2 a 2,3). Las notas de prensa dan de 2 a 3,5 M€ para F2, más de 4 M€ para un equipo de punta ([Montoya en GP Kingdom](https://gpkingdom.it/en/179673/juan-pablo-montoya-slams-formula-2-you-need-over-four-million-euros-for-a-top-seat/)), y de 1 a 2 M€ para F3. Los equipos no publican tarifas.

## Llegadas futuras
Menores de 16 en enero de 2026, por eso no están en el archivo. Conviene que aparezcan desde 2027: Dries Van Langendonck (30-8-2010, McLaren), Christian Costoya (24-6-2010, McLaren), Niccolò Maccagnani (28-8-2010, Ferrari), Kenzo Craigie (29-9-2010, Mercedes) y Alp Aksoy (10-10-2010, Ferrari desde 2027).

## Bancos de nombres (`names.json`)
51 nacionalidades, armados a mano. Cada nombre se cruzó con cada apellido de su banco contra unos 1.300 famosos, los pilotos de `history.json` y `drivers.json` y los juveniles; si una combinación coincidía, se sacó el apellido. Pesos más altos: Gran Bretaña 12, Italia 11, Argentina 10, Brasil 9.
