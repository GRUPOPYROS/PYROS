# Evidencias de la entrega

## PYROS v2.1

| Evidencia | Registro |
|---|---|
| Video de respaldo grabado desde el ZIP de v2.1 | [Recorrido de un minuto](demo-recorrido.webm) |
| CI de `main`, demo empaquetada e informe de cobertura | [Ejecución de GitHub Actions](https://github.com/GRUPOPYROS/PYROS/actions/runs/48105892208) |
| Pruebas de navegador | [Escritorio y tableta emulada](v21-e2e.txt) |
| Herramientas MCP y hooks del agente | [Consulta MCP](final-mcp-demo.txt) · [Pruebas de hooks](hooks-agente.txt) |

## Evidencia histórica de PYROS v1.0

| Qué puede comprobar el jurado | Registro |
|---|---|
| Comparar → guardar → recargar → recuperar, seleccionar una hipótesis y consultar una cita | [Vídeo de la app en ejecución](demo-jurado.webm) |
| Lectura de controles y valores en escritorio y pantalla táctil horizontal emulada | [Comparador de escritorio](escritorio.png) · [Jurado de escritorio](jurado.png) · [Comparador de tablet](tablet-inicio.png) · [Jurado de tablet](tablet-jurado.png) |
| Pruebas unitarias y de integración, incluidas las del servidor MCP sobre stdio | [Salida TAP y cobertura de módulos cargados por Node](calidad-unidad.txt) |
| Tres recorridos ejecutados en dos tamaños con red externa bloqueada y una prueba con WebGL desactivado | [Salida Playwright](navegador.txt) |
| Comprobación estática, tipos y compilación | [ESLint](lint.txt) · [Compilación de producción](compilacion.txt) |
| Un defecto bloqueado y la corrección aceptada por el hook real | [Prueba controlada](prueba-hook.txt) |
| Respuesta del catálogo por MCP a un cliente local | [Traza JSON](consulta-mcp.json) |
| Distribución de latencias de diez lotes, máquina y versiones | [Mediciones](medicion-motor.json) · [Método](../docs/investigacion.md) |
| Vulnerabilidades conocidas reportadas por el registro npm para el lockfile | [Auditoría npm](auditoria-npm.json) |

El comando `npm run test:coverage` también genera `coverage/lcov.info` para las herramientas de cobertura. Actions conserva ese archivo con el nombre `pyros-cobertura`.

La tabla conserva los resultados de la verificación local de v1.0. [CI del PR de integración](https://github.com/GRUPOPYROS/PYROS/pull/4/checks) · [Historial de Actions](https://github.com/GRUPOPYROS/PYROS/actions/workflows/ci.yml) · [Índice de entrega](../docs/entrega.md)
