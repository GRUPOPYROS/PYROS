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
