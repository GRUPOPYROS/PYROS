# Evidencias de la entrega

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

La tabla conserva los resultados de la verificación local. Para comprobar la ejecución en GitHub y descargar los artefactos, abre el control `verificar` desde el PR de la entrega. [PR de integración](https://github.com/paugallardo-collab/PYROS/pull/4/checks) · [Historial de Actions](https://github.com/paugallardo-collab/PYROS/actions/workflows/ci.yml) · [Orden de revisión](../docs/entrega.md)

## Cuenta, recorrido y demo estática

| Evidencia | Qué verifica |
| --- | --- |
| [RF-55 rojo](rf55-rojo.txt) · [RF-55 verde](rf55-verde.txt) | Cuenta, simulación de Google, consentimiento, reintento, recuperación A/B y salida |
| [RF-56 rojo](rf56-rojo.txt) · [RF-56 verde](rf56-verde.txt) · [animación](paula-pitch.gif) | Cinco pasos del recorrido y navegación por teclado |
| [Inicio 1440 × 900](paula-inicio-escritorio.png) · [Inicio 1180 × 820](paula-inicio-tablet.png) | Inicio en Chromium, modo oscuro y claro |
| [Pitch 1440 × 900](paula-pitch-escritorio.png) · [Pitch 1180 × 820](paula-pitch-tablet.png) · [contraste](paula-contraste.txt) | Cámaras y navegación en los dos tamaños de pantalla; auditoría de tokens en ambos temas |
| [Lint](paula-lint.txt) · [Node](paula-unitarias.txt) · [cobertura](paula-cobertura.txt) · [build](paula-build.txt) · [navegador](paula-e2e.txt) · [navegador con ajustes finales](paula-e2e-focalizado.txt) | Salidas de las suites y la compilación |
| [GitHub Pages](paula-pages.txt) | Vista previa en `/PYROS/`, navegación sin servidor y variables en el build |
