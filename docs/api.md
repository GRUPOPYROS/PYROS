# Contratos de datos

La fuente de verdad es `src/data/catalog.json`. El build incorpora el catálogo para que funcione sin cuenta o API remota. El servidor de la demo distribuye el build a través de HTTP en el puerto 4173.

| Objeto | Campos y reglas |
|---|---|
| Registro | `id` único, título, programa, plataforma, combustible, tipo, resumen y límites. |
| Condición u observación | `key` estable, etiqueta, `value` textual o nulo, `unit`, y `sourceId` que resuelve a una fuente del mismo registro. Un valor nulo se muestra como «no reportado». La unidad se conserva tal como figura en el documento. |
| Fuente | Identificador, título, localizador de fila/tabla/página, fragmento curado en español, enlace al original NASA y enlace local de consulta cuando está disponible. |
| Comparación guardada | Par ordenado A/B de identificadores distintos y fecha de guardado. Recuperar restituye la selección en ese orden. El cuaderno valida los IDs contra el catálogo disponible. |
| Sesión de simulación | Guarda los dos entornos, condiciones compartidas y el instante en el almacenamiento local. Al recuperar se validan los valores y la sesión vuelve en pausa. |

El MCP expone operaciones de lectura con entradas JSON y errores explícitos. Su contrato y el ejemplo medido están en [MCP](mcp.md). Para añadir una corrida, incorporar la fila con un identificador nuevo, la unidad y el localizador publicado, verificar las fuentes y ejecutar las pruebas del catálogo antes de revisar el cambio.
