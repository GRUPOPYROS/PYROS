# PYROS v1.0 · Notas de la candidata

**Candidata para revisión.** La rama de integración es `ci/entrega-hackaton`. La publicación de la versión v1.0 queda a cargo de Paula Gallardo y Sebastián Rosero tras revisar los cambios, el resultado de CI y el artefacto. [Inicio rápido](../README.md) · [Vídeo del recorrido](../evidencias/demo-jurado.webm) · [Defensa en tres minutos](defensa.md)

## Qué se puede presentar

- **Investigar dos corridas.** El comparador abre con FLEX-005 y FLEX-006, dos gotas de metanol estudiadas a bordo de la ISS. Incluye cuatro ensayos Saffire en Cygnus, filtros por condiciones, fichas de evidencia y un cuaderno que recupera pares A/B tras recargar el navegador. Para comparar materiales o métodos distintos, conviene abrir «Límites de esta comparación». [Procedencia y páginas originales](fuentes-nasa.md)
- **Hacer y comprobar una predicción.** «Modo jurado» pide elegir una forma para la llama en microgravedad. Al revelar se ven dos cámaras con el mismo reloj, escala, fuente y atmósfera. La relación alto/ancho se mide sobre la malla simulada. La fotografía de dos velas de NASA Glenn permite juzgar la tendencia cualitativa. El modo libre añade cuatro gravedades, controles de atmósfera y sesiones recuperables. [Captura del modo jurado en tablet](../evidencias/tablet-jurado.png) · [Método del motor](investigacion.md)
- **Preguntar por el par activo.** AI Scientist devuelve valores con fragmentos navegables de los estudios o explica qué dato falta. La recuperación funciona en local. Si el usuario activa Ollama con `llama3.2:3b` disponible, el proveedor puede ordenar los identificadores de las citas. La aplicación valida el orden recibido y conserva los hechos de los informes. [Contratos](api.md) · [Controles de seguridad](seguridad.md)
- **Consultar el mismo catálogo desde otro programa.** El servidor MCP de solo lectura permite descubrir las corridas y consultar condiciones, observaciones y fuentes por identificador. [Ejemplo ejecutado con FLEX-005](../evidencias/consulta-mcp.json) · [Conexión por stdio](mcp.md)

## Artefacto para el aula

La compilación se prepara desde un clon de la rama revisada, con Node.js 22.17 o posterior.

```sh
npm ci
npm run build
npm run demo:pack
```

La carpeta `build/pyros-v1.0/` contiene `dist/`, el servidor local, el lanzador de Windows, instrucciones, créditos científicos y la licencia. El ZIP que acompaña la entrega se distribuye fuera del repositorio. Para comprobar esa copia, extrae su contenido en otra carpeta y ejecuta `ABRIR-PYROS.cmd` en Windows o `node scripts/servir.mjs` en una terminal abierta en esa carpeta. Conserva la terminal abierta durante la presentación. [Inicio de la aplicación local](http://127.0.0.1:4173/) · [Entrada directa al reto](http://127.0.0.1:4173/#jurado)

## Comprobación de la candidata

| Qué revisar | Resultado observable |
| --- | --- |
| **Comparación persistente** | Guarda el par FLEX inicial. Guarda un segundo par con SAFFIRE-V-2, recarga y recupera el primero desde el cuaderno. Abre la cita de FLEX-005 y coteja la fila 30CAL03 de la tabla IX. [Prueba de navegador](../test/e2e/laboratorio.spec.ts) |
| **Demo sin conexión externa** | Con el servidor local funcionando, bloquea el acceso externo y abre `/#jurado`. Haz una predicción, revela, pausa y reinicia. La fotografía y las páginas locales de evidencia siguen disponibles. Cuando WebGL falla, ambas cámaras admiten la vista de sección 2D. [Grabación](../evidencias/demo-jurado.webm) |
| **Consulta sin respaldo** | Con el par FLEX, pregunta por la temperatura máxima o por el efecto de subir la presión. El asistente señala la insuficiencia de evidencia. [Pruebas de recuperación y comparación](../test/frontend/research.test.ts) |
| **Ingeniería reproducible** | Pasaron las 17 pruebas de Node y los seis casos de Playwright en escritorio y tablet horizontal emulada. El informe de Node registró 96,64 % de cobertura de líneas en los cuatro módulos ejercitados. [Lint](../evidencias/lint.txt) · [Pruebas y cobertura](../evidencias/calidad-unidad.txt) · [Navegador](../evidencias/navegador.txt) · [Compilación](../evidencias/compilacion.txt) · [Defecto rechazado por el hook](../evidencias/prueba-hook.txt) |

La carpeta del artefacto está pensada para un equipo con Node ya instalado. El cuaderno se mantiene en el navegador y origen que guardó la comparación. La lectura en otras computadoras requiere trasladar el paquete y empezar un cuaderno local. Las simulaciones describen tendencias educativas bajo una atmósfera de ensayo. Para obtener tiempos de combustión experimentales, se debe consultar la tabla del material y corrida correspondientes. [Arquitectura y persistencia](arquitectura.md) · [FLEX y Saffire](fuentes-nasa.md)
