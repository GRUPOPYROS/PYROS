# PYROS · Especificación v1.0

El usuario principal es un docente que contrasta dos registros reales en clase. El segundo recorrido permite a un estudiante formular una predicción sobre dos simulaciones controladas. La app debe arrancar en un portátil y seguir funcionando en localhost sin conexión después de instalar sus dependencias.

| ID | Criterio de aceptación | Escenario y verificación prevista |
|---|---|---|
| RF-01 | Elegir dos registros NASA diferentes, contrastar condiciones y observaciones con sus unidades, límites y evidencia identificable. Admitir valores sin reportar. | Comparar corridas / prueba de catálogo y navegador |
| RF-02 | Guardar pares distintos en el historial local persistente y recuperar su orden A/B al recargar. | Reabrir comparación / prueba E2E |
| RF-03 | Desde inicio, modo jurado en un clic. Predicción previa, revelación sincronizada Tierra/ISS con iguales ajustes salvo gravedad, pausa y reinicio. Medida de forma calculada por el motor y evidencia NASA al lado. | Predecir forma / modelo y E2E |
| RF-04 | Explorar cuatro gravedades, modificar parámetros que afecten el campo calculado, comparar A/B y mantener igual escala. | Variar gravedad / pruebas unitarias |
| RF-05 | El asistente recupera evidencia de los registros seleccionados, abre citas locales y expresa qué falta ante una consulta sin sustento. | Preguntar con y sin evidencia / integración |
| RF-06 | Un cliente MCP puede descubrir el catálogo y consultar una corrida verificada, sin operaciones de escritura. | Consultar registro / integración sobre stdio |
| RF-07 | El oxígeno de la cámara se ajusta entre 0 y 40 %. Por debajo de un umbral educativo (16 %, fuente provisional marcada PENDIENTE en el motor) el motor no produce emisión y ambas cámaras muestran «Sin llama» en lugar de la medida. La altura de llama crece con la gravedad (Luna < Marte < Tierra) y sin flujo ni flotación el campo es simétrico. | Extinguir por falta de oxígeno / pruebas unitarias y E2E |
| RNF-01 | En escritorio e iPad horizontal se pueden usar controles, leer unidades y consultar citas. Teclado, estados vacío/error y render 2D disponible. Contraste AA (≥ 4,5:1) en la paleta, texto visible ≥ 11 px, unidades expuestas al lector de pantalla, atajos anunciados y respeto a «reducir movimiento». | Presentar en tablet / navegador y capturas |
| RNF-02 | Desde un clon con dependencias instaladas, la app, las fuentes locales y el flujo de demo se ejecutan sin nube, claves ni cuentas. | Desconectar red externa / E2E local |
| RNF-03 | Cada PR analiza, prueba y compila el artefacto. El hook detecta un defecto introducido en un caso controlado. | Rechazar defecto / hook y CI |
| RNF-04 | Un ensayo repetible mide el costo del motor en hilo principal y worker, explicita equipo, método y límites. | Medir motor / benchmark |

Datos persistentes de la comparación en IndexedDB, catálogo versionado y fuentes legibles en el cliente. El acceso a registros locales requiere solo el navegador. Las condiciones de laboratorio y el modelo educativo se muestran por separado.

## Trazabilidad requisito → escenario → prueba

Archivos: `model` = `test/sim-engine/model.test.ts`, `catalog` = `test/frontend/catalog.test.mjs`, `research` = `test/frontend/research.test.ts`, `ollama` = `test/frontend/ollama.test.ts`, `vm` = `test/frontend/viewmodels.test.ts`, `mcp` = `test/backend/catalog-mcp.test.mjs`, `hooks` = `test/hooks/hooks-agente.test.mjs`, `e2e` = `test/e2e/laboratorio.spec.ts`.

| Requisito | Escenario BDD | Pruebas automatizadas |
|---|---|---|
| RF-01 | Comparar corridas | catalog: «RF-01 · recuperar cada corrida…», «RF-01 · distinguir el diámetro…»; research: «una variable ausente queda sin comparar…», «unidades incompatibles…»; vm: «ViewModel del catálogo: filtra…» |
| RF-02 | Reabrir comparación | e2e: «guarda dos pares distintos, recarga y recupera…»; vm: «ViewModel de comparación: asignar un ID…», «…guardar un par existente…» |
| RF-03 | Predecir forma | e2e: «el jurado predice, revela cámaras sincronizadas…», «el jurado ve las predicciones agrupadas»; model: «Dos cámaras idénticas reproducen…» |
| RF-04 | Variar gravedad | model: «La sección difusiva resulta aproximadamente circular…», «Las condiciones comunes cambian el campo…», «Reiniciar reproduce el instante inicial…», «La máscara medida cabe en el sensor…»; vm: «ViewModel de simulación: la sesión guardada se valida…» |
| RF-05 | Preguntar con y sin evidencia | research: «la recuperación local devuelve la presión…», «una pregunta sobre temperatura no hereda…», «una palabra compartida no convierte…», «la comparación con materiales y aparatos diferentes…»; ollama: «el proveedor local solo reordena…», «una referencia inventada…»; vm: «ViewModel del científico…»; e2e: «consulta evidencia local y explica una medición ausente» |
| RF-06 | Consultar registro | mcp: «MCP por stdio descubre herramientas…» |
| RF-07 | Extinguir por falta de oxígeno · Ordenar altura por gravedad | model: «Con 0 % de O₂ no hay llama…», «El umbral educativo de O₂…», «El rango de O₂ admite 0–40 %…», «La altura de llama crece con la gravedad…», «Sin flujo lateral ni flotación…»; e2e: «sin oxígeno ambas cámaras muestran «Sin llama»…» |
| RNF-01 | Presentar en tablet · Usar el laboratorio con teclado y lector de pantalla | e2e (proyectos escritorio y tablet): «accesibilidad del laboratorio…», «el jurado predice… sin WebGL»; `scripts/auditar-contraste.mjs` |
| RNF-02 | Desconectar red externa | e2e: todas las pruebas bloquean dominios externos en `beforeEach` |
| RNF-03 | Rechazar defecto | `scripts/verificar-hook.mjs` (pre-commit, en CI); hooks: 5 pruebas de los hooks del agente; CI: `npm audit --audit-level=high` |
| RNF-04 | Medir motor | `scripts/medir-motor.mjs` → `evidencias/medicion-motor*.json` (ensayo, no prueba de aprobado/suspenso) |

