# motor (src/core/engine completo). Reemplaza a motor-fisica.md y motor-estrategia.md
**En curso (24/12, noche):** punto 1 resuelto; 2 y 3 calibrando; después tests, lo que espera gestión y tabla final.
**Causas encontradas (medidas, no perillas):**
- Los de atrás rodaban pegados a 0,1-0,2 s en vez de 0,4-0,8 s: en cada frenada se encimaban y quedaban a la par (3447 s·par por carrera → 8). Arreglo: `headway()` en fight.ts + regla «en fila» en `drive()`.
- Al lado de otro auto, el primero del anillo (el de mayor `s`) tomaba a todos los que venían detrás como si estuvieran a su costado (faltaba envolver la distancia en `lateral()`): se iba 6 m de la línea una vez por vuelta y en la largada. Por eso perdía la pole en la curva 1.
- `brakeS/brakeLen/run` de cada curva salían de una frenada mal medida (el superclipping contaba como frenada): recalculado en laptime.ts; `ovC` dice desde qué tramo se puede intentar cada pase.
- El ataque se cortaba al asomar la trompa: ahora `attackStep()` lo sostiene hasta sacar un auto.
**Medir:** `engine-batch.ts salida.jsonl semillas circuitos` + `engine-sum.ts a.jsonl,b.jsonl --c` (en tools/balance).
