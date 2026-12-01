# Sebastián, cómo abrir, comprobar y presentar PYROS

La candidata que puedes probar está en la rama **`ci/entrega-hackaton`** del repositorio de Paula. Allí están el comparador de seis corridas de la NASA, el reto de gravedad con dos simulaciones sincronizadas, el asistente con citas y el cuaderno que recuerda tus comparaciones. Para empezar tu parte de la defensa, pregunta al jurado «Si solo cambia la gravedad, ¿la llama conservará la punta?» y recoge las predicciones a mano alzada. [Rama de entrega](https://github.com/paugallardo-collab/PYROS/tree/ci/entrega-hackaton) · [Guion de tres minutos](defensa.md)

## 1. Abre tu copia desde la terminal

Paula te invitó con permiso de escritura. Inicia sesión en GitHub con **SebastianRKN** y acepta la invitación para poder ver el repositorio privado y subir una rama propia. [Abrir la invitación de PYROS](https://github.com/paugallardo-collab/PYROS/invitations)

Necesitas Git, Node.js **22.17 o posterior** con npm y un navegador. La clonación y la primera instalación requieren internet. En una terminal abierta en la carpeta donde quieras guardar el proyecto, ejecuta el bloque completo. El comando de clonación selecciona la rama de la candidata.

```sh
git clone --branch ci/entrega-hackaton https://github.com/paugallardo-collab/PYROS.git PYROS-sebastian
cd PYROS-sebastian
npm ci
npm run build
node scripts/servir.mjs
```

Deja esa terminal abierta y visita **http://127.0.0.1:4173/**. La portada muestra «Fuego en microgravedad» y las corridas FLEX-005 y FLEX-006. Puedes desconectar internet y seguir usando la demo, las fotografías y las fichas locales. Para cerrar el servidor, vuelve a la terminal y presiona `Ctrl+C`. [Entrada directa al modo jurado](http://127.0.0.1:4173/#jurado)

**Si prefieres el ZIP**, abre Actions con tu sesión de GitHub. Elige una ejecución de PYROS con marca verde, baja hasta **Artifacts** y descarga **PYROS-v1.0-demo**. Extrae el ZIP completo. En Windows ejecuta `ABRIR-PYROS.cmd`. En macOS o Linux ejecuta `node scripts/servir.mjs` desde la carpeta extraída. Con Node instalado, el paquete abre la demo sin compilarla. [Descargar desde GitHub Actions](https://github.com/paugallardo-collab/PYROS/actions/workflows/ci.yml)

## 2. Haz cuatro comprobaciones en el navegador

| Acción | Qué deberías poder explicar al jurado |
| --- | --- |
| En **Comparador**, conserva FLEX-005 y FLEX-006, pulsa **Observaciones** y abre la fuente de FLEX-005. Elige **Ver página local**. | La tabla IX registra 6,34 s y 9,6 s de combustión para dos gotas de metanol. Comparten 760 mmHg y 21 % molar de O₂. También cambia su diámetro inicial. Puedes mostrar la fila del dato y explicar por qué dos corridas son insuficientes para aislar una causa. [Tablas y procedencia](fuentes-nasa.md) |
| Pulsa **Guardar comparación**, cambia el registro B a SAFFIRE-V-2 y guarda ese segundo par. Recarga, abre **Cuaderno** y pulsa **Recuperar** junto a FLEX-005 / FLEX-006. | El navegador conserva ambos pares y recupera el orden de A y B. El cuaderno utiliza IndexedDB. Vuelve siempre al mismo navegador, perfil, dirección y puerto para encontrarlo. [Persistencia y decisión de arquitectura](arquitectura.md) |
| Pulsa **Modo jurado**, recoge una predicción, elígela y pulsa **Revelar comparación**. Después de unos segundos, pulsa **Pausar**. | Lee el cociente alto/ancho de las dos cámaras en ese instante. El motor calcula la geometría. La fotografía de las dos velas, debajo, permite contrastar la tendencia de forma con una observación independiente de NASA Glenn. [Cálculo, medición y límites](investigacion.md) |
| Abre **AI Scientist** con el par FLEX. Pulsa **¿Qué presión se registró?**, abre un **Fragmento** y luego pregunta «¿Cuál fue la temperatura máxima?». | El primer resultado lleva a la fuente del dato. Para la segunda pregunta falta evidencia. El asistente funciona con recuperación local y el uso opcional de Ollama se limita a ordenar citas. [Contratos de datos](api.md) |

Si el equipo del aula falla, puedes reproducir el mismo recorrido grabado o apoyar la explicación con capturas. [Vídeo de respaldo](../evidencias/demo-jurado.webm) · [Comparador en escritorio](../evidencias/escritorio.png) · [Reto en tablet horizontal](../evidencias/tablet-jurado.png)

## 3. Reproduce una verificación técnica

Desde la raíz del clon, ejecuta los comandos en una segunda terminal. Playwright necesita Chromium y su primera descarga requiere internet. La prueba de navegador usa la compilación de `dist/` creada en el paso 1.

```sh
npm run lint
npm run test:coverage
npx playwright install chromium
npm run test:e2e
npm run mcp:demo
```

El último comando inicia un cliente y un servidor MCP locales, descubre sus herramientas y solicita FLEX-005. Abre la traza de referencia y localiza la unidad de presión y el identificador de la tabla. Para explicar una prueba de interfaz, elige el caso que guarda dos pares, recarga la página y recupera uno anterior. [Traza MCP de la entrega](../evidencias/consulta-mcp.json) · [Prueba de persistencia en el navegador](../test/e2e/laboratorio.spec.ts) · [Resultados de referencia](release-v1.0.md)

## 4. Haz una contribución que puedas defender

Una tarea concreta para una primera revisión es cotejar **SAFFIRE-I-1 y SAFFIRE-III-1**. Abre la tabla 2 del documento original, identifica el flujo de cada ensayo y comprueba en el comparador qué condiciones coinciden y qué longitudes de llama se registraron. Puedes documentar tu comprobación con la referencia de la tabla y una captura propia o corregir cualquier discrepancia que encuentres. Como alternativa, ensaya **Pausar → Reiniciar** con el equipo de la sala y registra el navegador, el tamaño de pantalla y el comportamiento observado. [Fuente Saffire y filas seleccionadas](fuentes-nasa.md) · [Escenarios de aceptación](../spec/scenarios.feature)

Puedes compartir ese trabajo en una rama propia a partir de la versión que acabas de probar.

```sh
git switch ci/entrega-hackaton
git switch -c docs/verificacion-saffire
```

Revisa tus cambios con `git diff`, prepara los archivos concretos con `git add` y escribe un commit que describa lo que hiciste. Después de aceptar la invitación, sube esa rama con `git push -u origin docs/verificacion-saffire`. En GitHub selecciona **`paugallardo-collab/PYROS:ci/entrega-hackaton`** como destino del PR para revisar el cambio sobre esta candidata.

En el PR incluye qué comprobaste, dónde se puede reproducir, qué resultado obtuviste y una evidencia propia. Pídele a Paula que revise el cambio. Las revisiones, el merge y la decisión de publicar se registran cuando el equipo los realice. [Flujo de colaboración](flujo_trabajo.md) · [Plantilla de PR](../.github/pull_request_template.md)
