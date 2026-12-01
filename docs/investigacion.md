# ¿Qué gana el laboratorio al trasladar el motor a un Web Worker?

Durante una demostración el profesor necesita poder pausar ambos escenarios mientras el motor calcula la forma de las llamas. Medimos cuánto se retrasa una tarea en la cola del navegador al evaluar un lote de fotogramas idénticos en dos configuraciones.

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

## Modelo que se midió

El simulador evalúa una sección de 76 × 128 celdas a pasos fijos de 1/12 s. Superpone emisiones discretas en una corriente prescrita. La varianza de cada emisión crece con la difusión, el centro se desplaza con el flujo lateral y la flotación efectiva, y la contribución disminuye con la edad. Una banda alrededor de una concentración elegida representa la capa luminosa. El oxígeno, la presión, la temperatura ambiente y el perfil de fuente alteran el campo. Los coeficientes están elegidos con fines educativos. La composición del gas, la química, las temperaturas de llama y la extinción de un material concreto requieren un modelo experimentalmente calibrado. [Motor](../src/sim-engine/model.ts)

Esta aproximación de transporte sustituyó el solver general de presión propuesto al inicio. Permite calcular cualquier instante de forma determinista, comparar dos cámaras con una sola base temporal y repetir el cálculo en CPU aunque falle la GPU. Cada fotograma WebGL integra muestras de profundidad de la sección para mostrar su volumen de revolución aproximado. Una pérdida de contexto activa la vista plana con los mismos campos que ya calculó el motor. La paleta indica A/B. [Renderizadores](../src/sim-engine/FlameViewport.tsx) · [Control de la sesión](../src/sim-engine/SimulationLab.tsx)

La relación alto/ancho se obtiene de la caja envolvente de las celdas con emisión de al menos 110 en la escala relativa de 0 a 255. En el paso 60 (5 s) para la comparación estándar, Tierra ocupa 88 × 32 celdas (2,75) y microgravedad 39 × 38 (1,03). Con las mismas condiciones, Luna da 52 × 36 y Marte 64 × 34. Esos números son resultados del modelo; no son mediciones de la NASA.

En las cámaras se usan aproximaciones de gravedad efectiva de 9,81 m/s² (Tierra), 1,62 (Luna) y 3,7 (Marte). La caída libre orbital se idealiza con 0 m/s² en el marco del instrumento. La atmósfera inicial compartida de 101,3 kPa, 21 % O₂, 293 K y flujo lateral nulo es una condición de ensayo seleccionada. [NASA: gravedad terrestre y lunar](https://science.nasa.gov/moon/by-the-numbers/) · [NASA: Planetary Fact Sheet, fila Gravity](https://nssdc.gsfc.nasa.gov/planetary/factsheet/)

La fotografía GRC-1998-C-00485 de NASA Glenn muestra la vela en gravedad terrestre a la izquierda y la llama redondeada en microgravedad a la derecha. La comparación sustenta la dirección del cambio en la forma. Las dimensiones del motor, los colores de los canales y los escenarios de hábitat lunar o marciano son independientes de esta fotografía. Los registros FLEX del catálogo corresponden a gotas bajo otras condiciones. [Fuente NASA](https://science.nasa.gov/image-detail/amf-grc-1998-c-00485/) · [Fotografía empaquetada](../public/media/candle-gravity.jpg)

## Error detectado en la implementación asistida

Al ejecutar el primer motor en una malla más baja, la fila superior alcanzó 255 en Tierra, incluso cuando la prueba de tendencia alto/ancho ya pasaba. El borde truncaba la llama y sesgaba la medición. Ampliamos el espacio por encima del emisor y comprobamos en la malla final que el máximo superior en el paso 60 es 4, por debajo del umbral 110. La suite comprueba de forma directa el contorno y los límites nominales. Esto motivó conservar la medición de celdas sin depender de una captura del shader. [Pruebas del motor](../test/sim-engine/model.test.ts)
