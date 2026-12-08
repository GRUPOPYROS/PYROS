# Sebastián, cómo abrir, comprobar y presentar PYROS

La versión entregada (v2.0) está en la rama **`main`** del repositorio de Paula. Empieza en la página de inicio con el carrusel de programas; desde allí están Análisis SI con el resumen de cada comparación y sus fuentes, el comparador de seis corridas de la NASA, el simulador con dos cámaras sincronizadas, el asistente con citas y el cuaderno que recuerda tus comparaciones. El modo jurado con predicción se retiró en RF-42: la defensa se centra en lo que pide el reto, los datos de la NASA y lo que pasó en cada comparación. [Rama de entrega](https://github.com/paugallardo-collab/PYROS/tree/main) · [Guion de tres minutos](defensa.md)

## 1. Abre tu copia desde la terminal

El repositorio es público: cualquiera puede clonarlo. Para subir una rama propia usa la cuenta **SebastianRKN**, a la que Paula dio permiso de escritura.

Necesitas Git, Node.js **22.17 o posterior** con npm y un navegador. La clonación y la primera instalación requieren internet. En una terminal abierta en la carpeta donde quieras guardar el proyecto, ejecuta el bloque completo. El comando de clonación selecciona la rama entregada.

```sh
git clone --branch main https://github.com/paugallardo-collab/PYROS.git PYROS-sebastian
cd PYROS-sebastian
npm ci
npm run build
node scripts/servir.mjs
```

Deja esa terminal abierta y visita **http://127.0.0.1:4173/**. La portada muestra el logotipo PYROS, **Analizar evidencia** y el carrusel de los 12 programas de la NASA. Puedes desconectar internet y seguir usando la demo, las fotografías y las fichas locales. Para cerrar el servidor, vuelve a la terminal y presiona `Ctrl+C`. [Entrada directa a Análisis SI](http://127.0.0.1:4173/#centro)

**Si prefieres el ZIP**, abre Actions con tu sesión de GitHub. Elige una ejecución de PYROS con marca verde, baja hasta **Artifacts** y descarga **PYROS-v1.0-demo**. Extrae el ZIP completo. En Windows ejecuta `ABRIR-PYROS.cmd`. En macOS o Linux ejecuta `node scripts/servir.mjs` desde la carpeta extraída. Con Node instalado, el paquete abre la demo sin compilarla. [Descargar desde GitHub Actions](https://github.com/paugallardo-collab/PYROS/actions/workflows/ci.yml)

## 2. Haz cuatro comprobaciones en el navegador

| Acción | Qué deberías poder explicar al jurado |
| --- | --- |
| En **Comparador**, conserva FLEX-005 y FLEX-006, pulsa **Observaciones** y abre la fuente de FLEX-005. Elige **Ver página local**. | La tabla IX registra 6,34 s y 9,6 s de combustión para dos gotas de metanol. Comparten 760 mmHg y 21 % molar de O₂. También cambia su diámetro inicial. Puedes mostrar la fila del dato y explicar por qué dos corridas son insuficientes para aislar una causa. [Tablas y procedencia](fuentes-nasa.md) |
| Pulsa **Guardar comparación**, cambia el registro B a SAFFIRE-V-2 y guarda ese segundo par. Recarga, abre **Cuaderno** y pulsa **Recuperar** junto a FLEX-005 / FLEX-006. | El navegador conserva ambos pares y recupera el orden de A y B. El cuaderno utiliza IndexedDB. Vuelve siempre al mismo navegador, perfil, dirección y puerto para encontrarlo. [Persistencia y decisión de arquitectura](arquitectura.md) |
| Pulsa **Simulador** y, después de unos segundos, **Pausar**. | Lee el cociente alto/ancho de las dos cámaras en ese instante. El motor calcula la geometría; es un modelo educativo, no una medición. La fotografía de NASA Glenn de las dos velas (GRC-1998-C-00485) ya no se muestra en la app, pero sigue en el [registro de fuentes](registro-fuentes.md) para contrastar la tendencia de forma. [Cálculo, medición y límites](investigacion.md) |
| Abre **AI Scientist** con el par FLEX. Pulsa **¿Qué presión se registró?**, abre un **Fragmento** y luego pregunta «¿Cuál fue la temperatura máxima?». | El primer resultado lleva a la fuente del dato. Para la segunda pregunta falta evidencia. El asistente funciona con recuperación local y el uso opcional de Ollama se limita a ordenar citas. [Contratos de datos](api.md) |

Si el equipo del aula falla, puedes reproducir el mismo recorrido grabado o apoyar la explicación con capturas. [Vídeo de respaldo](../evidencias/demo-recorrido.webm) · [Comparador en escritorio](../evidencias/escritorio.png) · [Simulador en tablet horizontal](../evidencias/tablet-simulador.png)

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
git switch main
git switch -c docs/verificacion-saffire
```

Revisa tus cambios con `git diff`, prepara los archivos concretos con `git add` y escribe un commit que describa lo que hiciste. Después, sube esa rama con `git push -u origin docs/verificacion-saffire`. En GitHub selecciona **`paugallardo-collab/PYROS:ci/entrega-hackaton`** como destino del PR para revisar el cambio sobre esta candidata.

En el PR incluye qué comprobaste, dónde se puede reproducir, qué resultado obtuviste y una evidencia propia. Pídele a Paula que revise el cambio. Las revisiones, el merge y la decisión de publicar se registran cuando el equipo los realice. [Flujo de colaboración](flujo_trabajo.md) · [Plantilla de PR](../.github/pull_request_template.md)
