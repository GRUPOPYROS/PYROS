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
| RF-08 | El catálogo distingue **investigación** (programa o estudio, objetivo, plataforma, hardware, eje prevención/detección/supresión) de **corrida** y **medición**. Cada medición conserva su valor y unidad originales, su papel (condición u observación), su fuente y, si se normaliza, el valor, la unidad y la conversión reproducible. Un dato ausente es `null` y se muestra «no reportado». El archivo declara `schemaVersion` y se valida con el esquema. | Validar el catálogo versionado / pruebas de esquema |
| RF-09 | El explorador filtra por texto, programa, combustible, presión, O₂, flujo, plataforma y eje de seguridad, y compara **dos o más** corridas indicando coincidencias, diferencias, unidades, faltantes y límites de comparabilidad. | Comparar varias corridas / pruebas de lógica y E2E (Fase 2) |
| RF-10 | Los escenarios de misión son plantillas versionadas y editables. Cada parámetro (gravedad, presión, O₂, flujo) tiene fuente o se marca `SUPUESTO DE ESCENARIO`. Nunca se presentan como recomendación de diseño o seguridad. | Definir un escenario / pruebas de esquema y E2E (Fase 2) |
| RF-11 | Todo contenido visible lleva una etiqueta persistente de origen: `DATO PUBLICADO`, `RESULTADO DEL MODELO`, `RANKING`, `INTERPRETACIÓN DE IA` o `SUPUESTO`. La etiqueta es un tipo en el código, no solo texto. | Distinguir el origen de la información / pruebas de tipo y E2E (Fase 2) |
| RF-12 | Un ranking local y determinista ordena corridas por similitud con un escenario. Tiene pesos editables y desglose por variable, y muestra valores usados, variables ausentes y motivo del orden. Las variables ausentes reducen la cobertura del ranking, no se imputan. Se rotula como similitud de condiciones, nunca como riesgo, probabilidad ni aplicabilidad. | Ordenar por similitud / pruebas de propiedades (Fase 2) |
| RF-13 | El cuaderno guarda además filtros, parámetros de escenario, notas del estudiante y citas seleccionadas, y puede exportarse en JSON. | Guardar una sesión de investigación / E2E (Fase 2) |
| RNF-05 | Ninguna normalización ni transformación pierde el dato original: la migración v1→v2 conserva valor, unidad y `sourceId` de las 42 mediciones, y cada valor normalizado se reproduce con la fórmula registrada. | Validar el catálogo versionado / pruebas de esquema |
| RF-14 | El asistente se evalúa con un conjunto de preguntas etiquetadas: responde con las citas esperadas o se abstiene con «no hay evidencia suficiente». El proveedor opcional trata pregunta y fragmentos como datos, respeta límites de tamaño y no deja pasar texto ni identificadores ajenos. | Preguntar con y sin evidencia / evaluación y pruebas del proveedor |
| RF-15 | El MCP de solo lectura lista escenarios con su procedencia y calcula el ranking determinista con límite de resultados y errores tipados. | Consultar registro / integración stdio |
| RNF-06 | El motor publica un contrato único de entrada (`ENGINE_LIMITS`: rango, unidad y efecto de cada variable) que usan la validación y la interfaz. En todo el dominio admitido devuelve campos finitos, deterministas y sin recorte. El render usa WebGL 2, con WebGL 1 y Canvas 2D como respaldo, y su coste se mide por separado del cálculo. | Medir motor / pruebas de contrato y barrido, `scripts/medir-render.mjs` |
| RNF-07 | El servidor de la demo envía una CSP sin scripts en línea y cabeceras de seguridad en todas sus respuestas, solo admite GET/HEAD y nunca sirve archivos fuera de `dist/`. La suite falla si la cobertura baja de 90 % (líneas), 80 % (ramas) o 85 % (funciones). | Rechazar defecto / pruebas del servidor y umbral de cobertura |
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
| RF-08 · RNF-05 | Validar el catálogo versionado | schema (`test/frontend/schema.test.ts`): «el catálogo v2 cumple el esquema…», «la migración no pierde ni altera…», «cada dato científico resuelve su fuente…», «cada valor normalizado se reproduce…», «el esquema rechaza referencias rotas…» |
| RF-10 | Definir un escenario | schema: «un parámetro de escenario sin fuente…»; ranking: «los escenarios versionados resuelven sus fuentes…»; vm: «editar un valor con fuente lo convierte en SUPUESTO…»; e2e: «RF-10/RF-12 · el ranking explica cada variable…» |
| RF-11 | Distinguir el origen de la información | e2e: «RF-11 · cada módulo muestra su etiqueta de origen»; `EvidenceTag` y `EVIDENCE_KINDS` |
| RF-12 | Ordenar por similitud | ranking: 7 pruebas (determinismo, faltantes, unidades, pesos, gravedad parcial, límites); e2e: «RF-10/RF-12…» |
| RF-09 | Comparar varias corridas | explore (`test/frontend/explore.test.ts`): 7 pruebas (filtros categóricos, rangos normalizados y abiertos, faltantes, relaciones, conversión mmHg/kPa, avisos, límites 2–6); e2e: «RF-09/RF-13 · filtra, compara tres corridas…» |
| RF-13 | Guardar una sesión de investigación | sessions (`test/frontend/sessions.test.ts`): 4 pruebas (creación determinista, rechazo de datos inexistentes, validación al leer, exportación con citas); e2e: «RF-09/RF-13…», «RF-13 · un escenario editado se guarda…». Límite: una sesión de escenario se guarda y exporta, pero aún no se restaura en la vista Escenarios. |
| RF-08 (comparador) | Validar el catálogo versionado | adapter (`test/frontend/adapter.test.ts`): el comparador lee v2 y obtiene exactamente los registros v1 |
| RNF-01 | Presentar en tablet · Usar el laboratorio con teclado y lector de pantalla | e2e (proyectos escritorio y tablet): «accesibilidad del laboratorio…», «el jurado predice… sin WebGL»; `scripts/auditar-contraste.mjs` |
| RNF-02 | Desconectar red externa | e2e: todas las pruebas bloquean dominios externos en `beforeEach` |
| RNF-03 | Rechazar defecto | `scripts/verificar-hook.mjs` (pre-commit, en CI); hooks: 5 pruebas de los hooks del agente; CI: `npm audit --audit-level=high` |
| RF-14 | Preguntar con y sin evidencia | evaluation (`test/frontend/evaluation.test.ts`, 18 preguntas en `test/fixtures/preguntas-evaluacion.json`); ollama: 3 pruebas nuevas (límites, inyección, errores) |
| RF-15 | Consultar registro | `test/backend/mcp-ranking.test.mjs`: escenarios con procedencia, ranking determinista y limitado, errores tipados |
| RNF-07 | Rechazar defecto | `test/backend/servidor-demo.test.mjs` (CSP, cabeceras, traversal, métodos); umbrales en `scripts/tests.mjs`; 20 E2E con la CSP activa |
| RNF-06 | Medir motor | contract (`test/sim-engine/contract.test.ts`): contrato, barrido de 768 combinaciones, reloj extremo y determinismo; `scripts/barrido-motor.ts`, `scripts/medir-render.mjs` |
| RNF-04 | Medir motor | `scripts/medir-motor.mjs` → `evidencias/medicion-motor*.json` (ensayo, no prueba de aprobado/suspenso) |

