/** Avisos que piden las licencias de lo que va adentro del juego. Los textos legales quedan en su idioma original. */
const AS_IS_MIT = 'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';
export const LICENSES: { name: string; holders: string[]; text: string[] }[] = [
  { name: 'MIT', holders: ['React: Copyright (c) Meta Platforms, Inc. and affiliates.', 'three.js: Copyright © 2010-2026 three.js authors', 'Zustand: Copyright (c) 2019 Paul Henschel', 'fflate: Copyright (c) 2026 Arjun Barrett', 'uPlot: Copyright (c) 2022 Leon Sorokin', 'f1-circuits: Copyright (c) 2019-2025 Tomislav Bacinger', 'Feather (parte de los íconos de Lucide): Copyright (c) 2013-present Cole Bemis', 'bacinger/f1-circuits y TracingInsights-Archive: sus autores'], text: ['Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:', 'The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.', AS_IS_MIT] },
  { name: 'ISC', holders: ['Lucide: Copyright (c) 2026 Lucide Icons and Contributors', 'idb: Copyright (c) 2016, Jake Archibald'], text: ['Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.', 'THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.'] },
  { name: 'Zlib', holders: ['postprocessing: Copyright © 2015 Raoul van Rüschen'], text: ["This software is provided 'as-is', without any express or implied warranty. In no event will the authors be held liable for any damages arising from the use of this software.", 'Permission is granted to anyone to use this software for any purpose, including commercial applications, and to alter it and redistribute it freely, subject to the following restrictions:', '1. The origin of this software must not be misrepresented; you must not claim that you wrote the original software. If you use this software in a product, an acknowledgment in the product documentation would be appreciated but is not required.', '2. Altered source versions must be plainly marked as such, and must not be misrepresented as being the original software.', '3. This notice may not be removed or altered from any source distribution.'] },
  { name: 'SIL Open Font License 1.1', holders: ['Archivo: Copyright 2020 The Archivo Project Authors (github.com/Omnibus-Type/Archivo)'], text: ['This Font Software is licensed under the SIL Open Font License, Version 1.1. The license is available with a FAQ at openfontlicense.org.'] },
];

export interface Source { name: string; url: string; license: string; use: string }
export const SOURCES: { title: string; note?: string; rows: Source[] }[] = [
  { title: 'Resultados, equipos y pilotos', note: 'Con modificaciones: se resumieron y se ajustaron para el juego.', rows: [
    { name: 'F1DB', url: 'https://github.com/f1db/f1db', license: 'CC BY 4.0', use: 'Resultados, campeonatos y récords desde 1950' },
    { name: 'TracingInsights', url: 'https://github.com/TracingInsights', license: 'MIT y Apache-2.0', use: 'Ritmo por vuelta, gomas y Safety Car, como estadísticas' },
    { name: 'OpenF1', url: 'https://openf1.org', license: 'CC BY-NC-SA 4.0', use: 'Tiempos de parada, línea de pista y calibración. Datos modificados; lo derivado se comparte con la misma licencia y sin uso comercial' },
    { name: 'Wikipedia', url: 'https://es.wikipedia.org', license: 'CC BY-SA 4.0', use: 'Cargos, trayectorias, nombres de curvas y clima' },
    { name: 'Wikidata', url: 'https://www.wikidata.org', license: 'CC0', use: 'Fechas de nacimiento' },
  ] },
  { title: 'Circuitos y lugares', note: 'Los trazados son derivados de estas fuentes y no son planos oficiales.', rows: [
    { name: '© colaboradores de OpenStreetMap', url: 'https://www.openstreetmap.org/copyright', license: 'ODbL 1.0', use: 'Eje de pista, boxes, edificios, agua, caminos, tribunas y árboles' },
    { name: 'Overture Maps Foundation', url: 'https://overturemaps.org', license: 'ODbL 1.0', use: 'Edificios, agua y uso del suelo' },
    { name: 'Copernicus Sentinel-2', url: 'https://dataspace.copernicus.eu', license: 'Contains modified Copernicus Sentinel data', use: 'Color del suelo y vistas de satélite' },
    { name: 'Copernicus DEM GLO-30', url: 'https://dataspace.copernicus.eu', license: '© DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, provisto bajo COPERNICUS por la Unión Europea y la ESA', use: 'Relieve' },
    { name: 'ESA WorldCover 2021', url: 'https://esa-worldcover.org', license: 'CC BY 4.0. © ESA WorldCover project 2021. Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium', use: 'Bosque, pasto y suelo desnudo' },
    { name: 'Terrain Tiles', url: 'https://registry.opendata.aws/terrain-tiles', license: 'datos abiertos, varias fuentes', use: 'Relieve de los circuitos sin bosque' },
    { name: 'bacinger/f1-circuits', url: 'https://github.com/bacinger/f1-circuits', license: 'MIT', use: 'Eje de pista' },
    { name: 'TUMFTM/racetrack-database', url: 'https://github.com/TUMFTM/racetrack-database', license: 'LGPL-3.0', use: 'Eje y ancho de algunos circuitos' },
    { name: 'MultiViewer', url: 'https://multiviewer.app', license: 'sin licencia declarada', use: 'Número y lugar de las curvas' },
    { name: 'NASA POWER', url: 'https://power.larc.nasa.gov', license: 'datos abiertos', use: 'Viento, humedad y lluvia' },
  ] },
  { title: 'Voces, música y sonido', note: 'Voces generadas por computadora con VoxCPM2 y ZONOS3-Mini. No imitan a personas reales. Música y efectos originales.', rows: [
    { name: 'VoxCPM2', url: 'https://huggingface.co/openbmb/VoxCPM2', license: 'Apache-2.0', use: 'Los timbres, inventados a partir de una descripción' },
    { name: 'ZONOS3-Mini', url: 'https://huggingface.co/Zyphra/ZONOS3-Mini', license: 'Apache-2.0', use: 'Las frases de radio y el relato' },
  ] },
  { title: 'Texturas y árboles', rows: [
    { name: 'Poly Haven', url: 'https://polyhaven.com', license: 'CC0', use: 'Asfalto, grava, cemento, tierra y dos especies de árbol' },
    { name: 'ambientCG', url: 'https://ambientcg.com', license: 'CC0', use: 'Pasto' },
  ] },
  { title: 'Con qué está hecho', rows: [
    { name: 'Archivo', url: 'https://github.com/Omnibus-Type/Archivo', license: 'SIL OFL 1.1', use: 'La tipografía, de Omnibus-Type, Buenos Aires' },
    { name: 'Lucide', url: 'https://lucide.dev', license: 'ISC', use: 'Los íconos' },
    { name: 'three.js, postprocessing y N8AO', url: 'https://threejs.org', license: 'MIT, Zlib y CC0', use: 'La escena en 3D' },
    { name: 'React, Zustand, uPlot, idb y fflate', url: 'https://react.dev', license: 'MIT e ISC', use: 'La interfaz, los gráficos y el guardado' },
  ] },
];
