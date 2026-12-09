# ¿Qué gana el laboratorio al trasladar el motor a un Web Worker?

Durante una demostración el profesor necesita poder pausar ambos escenarios mientras el motor calcula la forma de las llamas. Medimos cuánto se retrasa una tarea en la cola del navegador al evaluar un lote de fotogramas idénticos en dos configuraciones.

El laboratorio envía los parámetros de las dos cámaras a un Web Worker. El worker calcula ambos campos y devuelve los resultados para que la interfaz pueda procesar las acciones de pausa y reinicio durante el cálculo. El protocolo de medición ejecuta el mismo lote en el hilo principal y en el worker. [Implementación del worker y su integración](https://github.com/GRUPOPYROS/PYROS/commit/f19beae73eb81c1a7a849e4a64d16eb8ca220010) · [Commit del experimento reproducible](https://github.com/GRUPOPYROS/PYROS/commit/16de0b35d9ccd7c4613d56abe32034867118c4dd)

## Experimento reproducible

Desde la raíz del repositorio, después de instalar dependencias:

```sh
npx playwright install chromium
node scripts/medir-motor.mjs evidencias/medicion-motor.json
```

Si Chromium ya está instalado, el script también acepta la ruta a Chrome en la variable de entorno `PYROS_BROWSER`. Levanta un servidor Vite efímero en loopback y lo cierra al terminar. El investigador puede omitir el argumento de archivo para imprimir únicamente los resultados.

- **Hipótesis.** Trasladar el cálculo al worker reduce el tiempo de espera de una tarea programada en el hilo principal.
- **Condiciones.** Chrome 158.0.8127.37 sin interfaz, Windows x64, Intel Core i7-1265U, Node 22.17.0. Cinco rondas por condición tras una ronda de calentamiento. El orden se alternó entre rondas.
- **Trabajo.** Cada lote evaluó los 24 pares de los pasos 45–68 con parámetros idénticos. La condición principal llamó directamente al motor TypeScript. La condición worker envió una solicitud y recibió los dos campos de cada par antes de pedir el siguiente. La firma de control, calculada con las dimensiones y pasos, dio 31074 en las diez corridas.
- **Medición.** Se programó un callback de temporizador con demora cero justo antes de cada lote. Se midió cuándo pudo ejecutarse con `performance.now()` y, por separado, cuándo terminó el lote. El resultado bruto contiene las diez observaciones. [Datos del ensayo](../evidencias/medicion-motor.json) · [Protocolo ejecutable](../scripts/medir-motor.mjs)

| Mediana, n = 5 por condición | Cálculo en hilo principal | Cálculo en Web Worker |
|---|---:|---:|
| Espera del callback | 78,4 ms | 0,1 ms |
| Finalización del lote | 78,1 ms | 125,7 ms |

El hilo principal pudo atender el temporizador durante el cálculo en el worker. La ida y vuelta de los fotogramas y sus matrices añadió tiempo total. El resultado apoya usar un worker para mantener la interfaz disponible y limitar las solicitudes a un par en vuelo. La prueba mide un lote en un portátil. La latencia de un toque real en un iPad, el coste del renderizador y el consumo de batería requieren mediciones adicionales. Los valores muy cercanos a cero dependen de la resolución del reloj del navegador. [API Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) · [API Performance.now](https://developer.mozilla.org/en-US/docs/Web/API/Performance/now)

**Réplica tras añadir la extinción por O₂ (2026-12-01, rama `feat/motor-oxigeno`).** Se repitió el mismo protocolo en otro equipo: Chrome 159.0.8154.6 sin interfaz, Windows x64, Intel Core i5-1035G4, Node 26.13.1. La firma de control volvió a dar 31074, así que el cambio no altera el campo en condiciones nominales (21 % O₂).

| Mediana, n = 5 por condición | Cálculo en hilo principal | Cálculo en Web Worker |
|---|---:|---:|
| Espera del callback | 56,7 ms | 0,1 ms |
| Finalización del lote | 56,3 ms | 66,1 ms |

La conclusión se mantiene: el worker libera el hilo principal a cambio de más tiempo total. Los valores absolutos dependen del equipo y no deben compararse entre las dos tablas. [Datos de la réplica](../evidencias/medicion-motor-replica-oxigeno.json)

**Cálculo frente a render (Fase 3, 2026-12-01).** `scripts/medir-render.mjs` mide por separado, por fotograma: cálculo 1,41 ms, render WebGL 2 10,87 ms y Canvas 2D 0,10 ms (Chromium 159 sin interfaz con SwiftShader, i5-1035G4). La primera versión sincronizaba con `gl.finish()` y daba 0,025 ms: Chromium no espera al proceso de GPU, así que se cambió a `readPixels`. Con GPU por software el render domina; con una GPU real queda por medir. [Datos](../evidencias/medicion-render.json) · [Auditoría del motor](auditoria-motor.md)

## Modelo que se midió

El simulador evalúa una sección de 76 × 128 celdas a pasos fijos de 1/12 s. Superpone emisiones discretas en una corriente prescrita. La varianza de cada emisión crece con la difusión, el centro se desplaza con el flujo lateral y la flotación efectiva, y la contribución disminuye con la edad. Una banda alrededor de una concentración elegida representa la capa luminosa. El oxígeno, la presión, la temperatura ambiente y el perfil de fuente alteran el campo. Los coeficientes están elegidos con fines educativos. La composición del gas, la química, las temperaturas de llama y la extinción de un material concreto requieren un modelo experimentalmente calibrado. [Motor](../src/sim-engine/model.ts)

**Extinción por oxígeno.** El rango de O₂ va de 0 a 40 %. Por debajo de un umbral educativo de 16 % el motor devuelve un campo nulo y la interfaz muestra «Sin llama». El valor es solo un orden de magnitud: concentraciones límite medidas para propagación sobre PMMA rondan 17 % en microgravedad y 18 % en 1 g ([Sci. Rep. 2017](https://doi.org/10.1038/s41598-017-18398-4)). No es un dato de vela ni depende aún de la gravedad. La fuente específica para una mecha queda **PENDIENTE**. Las pruebas verifican extinción con 0 %, el corte en el umbral, la altura creciente Luna < Marte < Tierra medida desde la emisión y la simetría sin flujo ni flotación. [Salida en rojo](../evidencias/tdd-oxigeno-rojo.txt) · [Salida en verde](../evidencias/tdd-oxigeno-verde.txt)

Esta aproximación de transporte sustituyó el solver general de presión propuesto al inicio. Permite calcular cualquier instante de forma determinista, comparar dos cámaras con una sola base temporal y repetir el cálculo en CPU aunque falle la GPU. Cada fotograma WebGL integra muestras de profundidad de la sección para mostrar su volumen de revolución aproximado. Una pérdida de contexto activa la vista plana con los mismos campos que ya calculó el motor. La paleta indica A/B. [Renderizadores](../src/sim-engine/FlameViewport.tsx) · [Control de la sesión](../src/sim-engine/SimulationLab.tsx)

La relación alto/ancho se obtiene de la caja envolvente de las celdas con emisión de al menos 110 en la escala relativa de 0 a 255. En el paso 60 (5 s) para la comparación estándar, Tierra ocupa 88 × 32 celdas (2,75) y microgravedad 39 × 38 (1,03). Con las mismas condiciones, Luna da 52 × 36 y Marte 64 × 34. Esos números son resultados del modelo; no son mediciones de la NASA.

En las cámaras se usan aproximaciones de gravedad efectiva de 9,81 m/s² (Tierra), 1,62 (Luna) y 3,7 (Marte). La caída libre orbital se idealiza con 0 m/s² en el marco del instrumento. La atmósfera inicial compartida de 101,3 kPa, 21 % O₂, 293 K y flujo lateral nulo es una condición de ensayo seleccionada. [NASA: gravedad terrestre y lunar](https://science.nasa.gov/moon/by-the-numbers/) · [NASA: Planetary Fact Sheet, fila Gravity](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)

La fotografía GRC-1998-C-00485 de NASA Glenn muestra la vela en gravedad terrestre a la izquierda y la llama redondeada en microgravedad a la derecha. La comparación sustenta la dirección del cambio en la forma. Las dimensiones del motor, los colores de los canales y los escenarios de hábitat lunar o marciano son independientes de esta fotografía. Los registros FLEX del catálogo corresponden a gotas bajo otras condiciones. [Fuente NASA](https://science.nasa.gov/image-detail/amf-grc-1998-c-00485/) · [Fotografía empaquetada](../public/media/candle-gravity.jpg)

## Error detectado en la implementación asistida

Al ejecutar el primer motor en una malla más baja, la fila superior alcanzó 255 en Tierra, incluso cuando la prueba de tendencia alto/ancho ya pasaba. El borde truncaba la llama y sesgaba la medición. Ampliamos el espacio por encima del emisor y comprobamos en la malla final que el máximo superior en el paso 60 es 4, por debajo del umbral 110. La suite comprueba de forma directa el contorno y los límites nominales. Esto motivó conservar la medición de celdas sin depender de una captura del shader. [Pruebas del motor](../test/sim-engine/model.test.ts)
