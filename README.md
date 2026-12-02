# PYROS · Fuego en microgravedad

¿Cómo cambia la forma de una llama cuando solo cambia la gravedad? PYROS invita al jurado a hacer una predicción, comparar dos cámaras sincronizadas y contrastar su respuesta con una fotografía de la NASA. El laboratorio también permite investigar seis corridas publicadas, guardar una comparación y volver a la tabla que respalda cada observación.

Proyecto final de **Programación Asistida de Aplicaciones, USFQ**, de Paula Gallardo y Sebastián Rosero. [Guía para Sebastián: instalar, probar y colaborar](docs/guia-para-sebastian.md) · [Guion de defensa](docs/defensa.md) · [Demo grabada](evidencias/demo-jurado.webm) · [Notas de la candidata v1.0](docs/release-v1.0.md)

![Pantalla inicial de PYROS en escritorio. El comparador muestra dos corridas FLEX y permite abrir sus fuentes.](evidencias/escritorio.png)

## Abrir la demo

**Con el ZIP de la entrega.** Instala Node.js 22.17 o posterior, extrae todo el ZIP y abre `ABRIR-PYROS.cmd` en Windows. En otros sistemas, ejecuta `node scripts/servir.mjs` desde la carpeta extraída. Con el servidor en marcha, abre la dirección local. Los datos, imágenes, tipografía y páginas de evidencia vienen en el paquete. [Inicio](http://127.0.0.1:4173/) · [Entrar directamente al modo jurado](http://127.0.0.1:4173/#jurado)

**Desde GitHub.** Con acceso al repositorio y Node.js 22.17 o posterior, abre una terminal y ejecuta estos comandos. La rama de entrega contiene el laboratorio, las pruebas y el material de defensa. [Estado de publicación y revisión](docs/entrega.md)

```sh
git clone --branch ci/entrega-hackaton https://github.com/paugallardo-collab/PYROS.git
cd PYROS
npm ci
npm run build
node scripts/servir.mjs
```

Abre **http://127.0.0.1:4173/** y pulsa **Modo jurado**. La primera instalación con `npm ci` necesita acceso al registro de paquetes. Una vez compilada la aplicación, el servidor solo requiere Node. Para editar con recarga automática, ejecuta `npm run dev` y abre la dirección que Vite imprima en la terminal.

## Presentación de 90 segundos

| Tiempo | En pantalla | Pregunta o resultado |
| --- | --- | --- |
| 0–15 s | Pulsa **Modo jurado**. Pide al público que elija una de las tres formas. | ¿Qué forma esperas ver en la cámara en caída libre? |
| 15–40 s | Marca la predicción, pulsa **Revelar comparación** y después **Pausar**. | Lee la relación alto/ancho de ambos canales en el mismo instante. La presión, el O₂, la temperatura, la fuente y el flujo están igualados. |
| 40–55 s | Abre la fotografía de las dos velas. | La imagen de NASA Glenn permite contrastar el contorno. Las dimensiones en celdas corresponden a la simulación. |
| 55–90 s | Pulsa **Volver al catálogo**. Abre **Observaciones** para FLEX-005 y FLEX-006, luego la fuente de FLEX-005. | A igual presión y fracción de O₂, la tabla publica 6,34 s y 9,6 s de combustión. Los diámetros iniciales de gota también cambian. |

![Dos cámaras sincronizadas en la vista horizontal de tablet. Cada canal muestra la forma calculada y su relación alto/ancho.](evidencias/tablet-jurado.png)

## Investigar una comparación

1. En **Comparador**, conserva FLEX-005 y FLEX-006 o usa **Catálogo** para filtrar las seis corridas. Dos son gotas de metanol FLEX en la ISS. Cuatro son ensayos Saffire con tejidos a bordo de Cygnus.
2. Alterna **Condiciones** y **Observaciones**. Abre una fuente para localizar la fila y su unidad. Los valores ausentes aparecen como «no reportado». **Límites de esta comparación** explica cuándo cambian el material o el método.
3. Pulsa **Guardar comparación**, elige otro par y vuelve a guardar. Recarga la página y abre **Cuaderno → Recuperar** junto al primer par. Los canales A/B se restauran en su orden original mediante IndexedDB.
4. Con las dos corridas FLEX, abre **AI Scientist** y pregunta «¿Qué presión se registró?». Abre uno de los fragmentos que respaldan los 760 mmHg. Pregunta a continuación «¿Cuál fue la temperatura máxima?». El catálogo carece de esa medición y el asistente indica qué evidencia falta.
5. En **Simulación**, cambia entre Tierra, microgravedad, Luna y Marte, o modifica las condiciones compartidas. Luna y Marte representan cámaras de hábitat con una atmósfera de ensayo. Puedes guardar la sesión de cámaras y recuperarla en pausa.

### Cómo leer la evidencia

| En pantalla | Qué representa |
| --- | --- |
| **Dato NASA** | Mediciones transcritas de la tabla IX del informe FLEX y la tabla 2 del informe Saffire. Cada campo conserva la unidad de su documento. [Fuentes, páginas y selección](docs/fuentes-nasa.md) |
| **Simulación educativa** | El motor de transporte estima una distribución de emisión relativa en una malla. Calcula alto/ancho con las celdas que superan un umbral. Los colores identifican las cámaras. La comparación con las velas de NASA Glenn es cualitativa. [Método, coeficientes y límites](docs/investigacion.md) |
| **Interpretación IA** | Recuperación local de los fragmentos de los dos registros activos. La respuesta cita los fragmentos pertinentes o reconoce que falta evidencia. **Ordenar fuentes con Ollama** permite pedirle a `llama3.2:3b` en `127.0.0.1:11434` que ordene las citas disponibles. La consulta científica y sus fuentes siguen disponibles con Ollama apagado. [Controles del proveedor](docs/seguridad.md) |

## Reproducir la ingeniería

| Objetivo | Comando desde la raíz |
| --- | --- |
| Revisar el código y ejecutar pruebas unitarias y de integración | `npm run lint` y `npm run test:coverage` |
| Comprobar escritorio y tablet horizontal | `npm run build`, `npx playwright install chromium` y `npm run test:e2e` |
| Consultar el catálogo con un cliente MCP real | `npm run mcp:demo` |
| Probar el hook con un defecto controlado y su corrección | `node scripts/verificar-hook.mjs` |
| Repetir el ensayo de rendimiento del motor | `node scripts/medir-motor.mjs` con Chromium instalado |
| Generar la carpeta distribuible | Ejecuta `npm run build` y después `npm run demo:pack` para crear `build/pyros-v1.0/` |

La investigación midió el tiempo de espera de una tarea de la interfaz durante un lote de 24 pares de fotogramas. En el portátil ensayado, la mediana de cinco rondas fue de 78,4 ms con cálculo en el hilo principal y 0,1 ms con el worker. El lote completo tardó 78,1 ms y 125,7 ms respectivamente. [Datos de las diez rondas](evidencias/medicion-motor.json) · [Protocolo y limitaciones](docs/investigacion.md)

### Si algo falla al presentar

| Síntoma | Qué hacer |
| --- | --- |
| Node informa que falta `dist/index.html` | Desde el clon, ejecuta `npm run build`. Si usas el ZIP, extrae la carpeta completa antes de abrir el lanzador. |
| El puerto 4173 está ocupado | Abre primero la dirección local indicada arriba. Si corresponde a otro servicio, cierra ese proceso y vuelve a ejecutar el lanzador. |
| Desapareció una comparación guardada | Usa el mismo dispositivo, perfil de navegador y dirección de origen con los que la guardaste. El cuaderno de desarrollo y el de la demo usan puertos diferentes. |
| El proyector muestra la etiqueta «Sección 2D» | Continúa con la demostración. La vista de respaldo dibuja el campo del mismo motor y conserva el reloj y la medida alto/ancho. |
| La red del aula impide abrir el original de NASA | En la cita, pulsa **Ver página local**. Puedes abrir también el extracto PDF original de FLEX desde su ficha local. [Tabla IX, páginas originales](public/evidence/flex-tabla-ix.pdf) |
| El equipo de la sala impide ejecutar el programa | Reproduce la grabación del recorrido completo. [Vídeo de respaldo, WebM](evidencias/demo-jurado.webm) |

## Documentación y créditos

- **Diseño y proceso.** [Especificación con requisitos](spec/spec.md) · [Escenarios BDD](spec/scenarios.feature) · [Arquitectura](docs/arquitectura.md) · [Contratos de datos](docs/api.md) · [Bitácora de IA](docs/bitacora_ia.md) · [Retrospectiva](docs/retrospectiva.md).
- **Verificación.** [Configuración de CI](.github/workflows/ci.yml) · [Servidor MCP y cliente](docs/mcp.md) · [Consulta MCP registrada](evidencias/consulta-mcp.json) · [Salida del hook](evidencias/prueba-hook.txt).
- **Ciencia y materiales gráficos.** Mediciones de FLEX y Saffire, fotografía de dos velas de NASA Glenn y fotografía de portada del experimento Flame Design. [Procedencia científica](docs/fuentes-nasa.md) · [Imagen Flame Design de NASA](https://www.nasa.gov/image-article/studying-flames-microgravity/).
- **Licencias.** [Código del proyecto](LICENSE) · [Tipografía Barlow Semi Condensed](public/fonts/OFL.txt).
