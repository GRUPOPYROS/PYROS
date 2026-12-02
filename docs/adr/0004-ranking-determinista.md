# ADR 0004 · Ranking determinista de similitud de condiciones

- **Estado:** propuesto (2026-12-01).
- **Contexto:** el reto oficial pide un panel que «resume, **clasifica** e interpreta» investigaciones. El prompt de producto exige un método determinista, explicable y con pesos editables, que no se presente como riesgo.
- **Decisión:**
  - Implementación en `src/data/ranking.ts`, con funciones puras y sin dependencias.
  - Para cada variable numérica (O₂ %, presión kPa, flujo m/s): similitud = `max(0, 1 − |ensayo − escenario| / escala)`. Las escalas son 20 %, 60 kPa y 0,3 m/s. Son una **elección educativa**, no umbrales físicos.
  - La puntuación es la media ponderada de las variables con dato publicado. Una variable ausente se excluye y baja la **cobertura** (peso presente / peso total); nunca se imputa.
  - La gravedad se marca como `SUPUESTO`: todos los ensayos del catálogo son orbitales. Un escenario con g ≥ 0,1 m/s² obtiene similitud 0 y una nota explícita de que no hay datos de gravedad parcial.
  - Orden por puntuación descendente y desempate por ID.
- **Consecuencias:**
  - Una corrida con menos datos puede salir primero (FLEX-005 sin flujo). La interfaz lo muestra con «cobertura 80 % · faltan datos» y el desglose completo.
  - Multiplicar por la cobertura ocultaría ese problema y equivaldría a imputar ceros, así que no se hace.
  - Cambiar las escalas requiere actualizar este ADR y las pruebas.
- **Pruebas:** `test/frontend/ranking.test.ts` cubre determinismo, no imputación, unidades publicadas, pesos inválidos, la no extrapolación a gravedad parcial y los límites [0, 1].
