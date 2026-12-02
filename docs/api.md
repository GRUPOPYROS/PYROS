# Contratos de datos

La fuente de verdad es `src/data/catalog.v2.json`, validado por `src/data/schema.ts` (ver [modelo de datos](modelo-datos.md)). El catálogo v1 se conserva solo como copia histórica en `test/fixtures/catalog-v1.json` para la prueba de no pérdida. El build incorpora el catálogo para que funcione sin cuenta o API remota. El servidor de la demo distribuye el build a través de HTTP en el puerto 4173.

| Objeto | Campos y reglas |
|---|---|
| Registro | `id` único, título, programa, plataforma, combustible, tipo, resumen y límites. |
| Condición u observación | `key` estable, etiqueta, `value` textual o nulo, `unit`, y `sourceId` que resuelve a una fuente del mismo registro. Un valor nulo se muestra como «no reportado». La unidad se conserva tal como figura en el documento. |
| Fuente | Identificador, título, localizador de fila/tabla/página, fragmento curado en español, enlace al original NASA y enlace local de consulta cuando está disponible. |
| Comparación guardada | Par ordenado A/B de identificadores distintos y fecha de guardado. Recuperar restituye la selección en ese orden. El cuaderno valida los IDs contra el catálogo disponible. |
| Sesión de simulación | Guarda los dos entornos, condiciones compartidas y el instante en el almacenamiento local. Al recuperar se validan los valores y la sesión vuelve en pausa. |

El MCP expone operaciones de lectura con entradas JSON y errores explícitos. Su contrato y el ejemplo medido están en [MCP](mcp.md). Para añadir una corrida, incorporar la fila con un identificador nuevo, la unidad y el localizador publicado, verificar las fuentes y ejecutar las pruebas del catálogo antes de revisar el cambio.

## Contratos detallados

PYROS no tiene backend HTTP propio: los «endpoints» son interfaces dentro del cliente y el servidor MCP. Todos usan JSON.

### Servidor MCP `pyros-catalogo` (stdio, `npm run mcp`)

| Herramienta | Entrada | Salida correcta | Error |
|---|---|---|---|
| `listar_experimentos` | `{}` | `content[0].text` = JSON `[{id, title, program, investigation}]` | — |
| `consultar_experimento` | `{"id": string}` validado con Zod: 1–48 caracteres, `^[A-Z0-9-]+# Contratos de datos

La fuente de verdad es `src/data/catalog.v2.json`, validado por `src/data/schema.ts` (ver [modelo de datos](modelo-datos.md)). El catálogo v1 se conserva solo como copia histórica en `test/fixtures/catalog-v1.json` para la prueba de no pérdida. El build incorpora el catálogo para que funcione sin cuenta o API remota. El servidor de la demo distribuye el build a través de HTTP en el puerto 4173.

| Objeto | Campos y reglas |
|---|---|
| Registro | `id` único, título, programa, plataforma, combustible, tipo, resumen y límites. |
| Condición u observación | `key` estable, etiqueta, `value` textual o nulo, `unit`, y `sourceId` que resuelve a una fuente del mismo registro. Un valor nulo se muestra como «no reportado». La unidad se conserva tal como figura en el documento. |
| Fuente | Identificador, título, localizador de fila/tabla/página, fragmento curado en español, enlace al original NASA y enlace local de consulta cuando está disponible. |
| Comparación guardada | Par ordenado A/B de identificadores distintos y fecha de guardado. Recuperar restituye la selección en ese orden. El cuaderno valida los IDs contra el catálogo disponible. |
| Sesión de simulación | Guarda los dos entornos, condiciones compartidas y el instante en el almacenamiento local. Al recuperar se validan los valores y la sesión vuelve en pausa. |

El MCP expone operaciones de lectura con entradas JSON y errores explícitos. Su contrato y el ejemplo medido están en [MCP](mcp.md). Para añadir una corrida, incorporar la fila con un identificador nuevo, la unidad y el localizador publicado, verificar las fuentes y ejecutar las pruebas del catálogo antes de revisar el cambio.

## Contratos detallados

PYROS no tiene backend HTTP propio: los «endpoints» son interfaces dentro del cliente y el servidor MCP. Todos usan JSON.

### Servidor MCP `pyros-catalogo` (stdio, `npm run mcp`)

| Herramienta | Entrada | Salida correcta | Error |
|---|---|---|---|
| `listar_experimentos` | `{}` | `content[0].text` = JSON `[{id, title, program}]` | — |
 | `content[0].text` = JSON de la corrida v2: `measurements` (valor y unidad originales, `normalized`, `kind`, `sourceId`), `investigation` resumida y `sources` usadas con localizador | ID desconocido: `{isError: true, content: [{type: "text", text: "El identificador no figura en el catálogo."}]}`. Una entrada que no cumple el esquema la rechaza el SDK con un error de validación. |

Ambas herramientas declaran `readOnlyHint: true`, `destructiveHint: false` y `openWorldHint: false`.

### Mensajes del Web Worker del motor (`engine.worker.ts`)

| Dirección | Forma | Reglas |
|---|---|---|
| Hilo principal → worker | `SampleRequest {conditions: Conditions, left: number, right: number, tick: number}` | `left` y `right` son g en m/s² (0–12). `tick` es un entero ≥ 0 a 12 pasos/s. `conditions`: presión 60–125 kPa, O₂ 0–40 %, temperatura 260–325 K, flujo 0–0,35 m/s, `fuel` `wax` o `gas`. |
| Worker → hilo principal | `FramePair {tick, left: Field, right: Field}` con `Field {emission: Uint8Array(76×128), width, height, aspect, extinguished}` | Con O₂ por debajo de 16 % (`OXYGEN_LIMIT`) llega `extinguished: true`, la emisión es nula y las medidas valen 0. Con condiciones fuera de rango el motor lanza `RangeError` y la vista recurre al hilo principal. |

Hay como máximo un par en vuelo: la siguiente solicitud se envía solo al recibir la respuesta.

### Persistencia local

| Almacén | Clave | Esquema | Validación al leer |
|---|---|---|---|
| IndexedDB `pyros-notebook` v1, almacén `comparisons` | `keyPath: "key"` = `"<idA>/<idB>"` | `{key, a, b, savedAt: epoch ms}` | Se descartan los pares cuyos ID no estén en el catálogo; se ordena por `savedAt` descendente |
| `localStorage` `pyros.camera.v1` | — | `{left, right, conditions, tick}` | `parseSnapshot`: JSON válido, entornos conocidos, `validConditions` y `tick` entero ≥ 0; si no, «La sesión guardada no se pudo leer.» |

### Proveedor opcional Ollama

`POST http://127.0.0.1:11434/api/generate` con `model: "llama3.2:3b"`, `format: "json"`, `temperature: 0`. Solo se envían la pregunta (≤ 600 caracteres) y hasta 8 fragmentos (≤ 1400 caracteres cada uno). La respuesta debe ser `{"ids": [...]}` con ID conocidos; en otro caso se rechaza y se conservan las citas locales.
