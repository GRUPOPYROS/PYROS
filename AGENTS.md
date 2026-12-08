# AGENTS.md · Instrucciones de trabajo de PYROS

Estas instrucciones se aplican a todo el repositorio. `CLAUDE.md` importa este archivo. Trabaja y responde en español. Consulta al equipo si un conflicto de alcance, datos o permisos requiere su decisión.

## Proyecto y alcance de v1.0

PYROS es el proyecto final de Paula Gallardo y Sebastián Rosero para Programación Asistida de Aplicaciones, USFQ, periodo 2026-10. Responde al reto *Flame in Freefall*. Documenta en el repositorio el trabajo que vaya a presentarse para la rúbrica de `Proyecto_Final.pdf`.

- **NASA Research Center.** La pantalla inicial permite elegir un par entre seis corridas FLEX y Saffire, comparar condiciones y observaciones, abrir el fragmento citado, guardar el par y recuperarlo desde IndexedDB.
- **Simulation Lab.** Dos cámaras sincronizadas comparan la misma llama con distinta gravedad. Ambas usan una escala y un reloj común, y se pueden pausar y reiniciar a la vez. La exploración añade Luna y Marte. El modo jurado con predicción se retiró en RF-42; el enlace antiguo `#jurado` abre este simulador.
- **AI Scientist.** Responde sobre los registros seleccionados con fragmentos consultables localmente. El proveedor Ollama opcional ordena identificadores de evidencias ya recuperadas.

La propuesta y el análisis preservan el diseño inicial. Para cambios en la versión ejecutable, consulta [arquitectura](docs/arquitectura.md), [contratos](docs/api.md) y [especificación](spec/spec.md).

## Especificación, ramas y revisión

1. Antes de programar cada funcionalidad, registra un criterio con ID `RF-xx` o `RNF-xx` en `spec/spec.md` y un escenario verificable en `spec/scenarios.feature`. Mantén la trazabilidad de requisito a escenario y prueba.
2. Planifica cada fase. Cuando el equipo ya haya autorizado el trabajo de principio a fin, continúa las decisiones rutinarias dentro de ese alcance. Reserva para los integrantes las decisiones que requieran nueva autorización.
3. Trabaja en ramas pequeñas con prefijos `feat/`, `fix/`, `docs/`, `test/`, `ci/`, `chore/` o `refactor/`. Haz commits atómicos con Conventional Commits. Evita el push directo a `main`. Cuando los PR dependan entre sí, indica cuál revisar primero y contra qué rama se compara cada uno.
4. Abre un PR por fase o subfase, con la plantilla de `.github/pull_request_template.md`, instrucciones reproducibles, evidencia y revisor sugerido. La revisión cruzada corresponde a Sebastián y Paula. La política del proyecto exige CI en verde antes de integrar.
5. Conserva la autoría real. Cada integrante debe aportar y revisar su propio trabajo. Nunca suplantes su identidad ni simules revisiones. Registra el uso de IA en `docs/bitacora_ia.md`. Omite trailers de coautoría de IA y leyendas «Generated with…» en commits y PR.
6. **Autorización de entrega (7 de diciembre de 2026).** El equipo autorizó al agente (Claude Code) a revisar PR, fusionarlos en `main` con CI en verde, reapuntar PR apilados, cambiar la rama por defecto del repositorio, borrar ramas ya fusionadas y publicar releases. Cada revisión, merge y commit del agente se registra como trabajo del agente en el PR y en `docs/bitacora_ia.md`. El agente publica sus revisiones como comentarios propios y nunca aprueba ni firma a nombre de Paula ni de Sebastián. Se detiene a preguntar si una acción borraría trabajo que no está en GitHub o si la CI sigue en rojo tras tres intentos. Sin force push.

## Arquitectura que se mantiene

| Área | Contrato |
| --- | --- |
| Catálogo y fuentes | `src/data/catalog.v2.json` (esquema `src/data/schema.ts`, ver `docs/modelo-datos.md`) es la entrada común del navegador y de MCP; el comparador lo lee mediante `src/data/adapter.ts`. Cada medición lleva valor, unidad y `sourceId` del registro. `public/evidence/` conserva las fichas locales y el extracto original de FLEX. |
| Interfaz y persistencia | React, TypeScript estricto y Vite. `src/frontend/research.ts` compara registros y recupera citas. `notebook.ts` guarda pares ordenados en transacciones de IndexedDB y valida la lectura. |
| Motor | `src/sim-engine/model.ts` calcula una sección de advección y difusión con flotación prescrita y pérdidas. Es determinista y usa pasos de 1/12 s. `engine.worker.ts` calcula los dos campos. `FlameViewport.tsx` representa los campos mediante WebGL o Canvas 2D. |
| Asistente | La recuperación descriptiva opera en el cliente. `src/data/ollama.ts` llama por acción del usuario al modelo opcional en loopback, limita los candidatos y valida los ID recibidos. |
| MCP | `src/mcp-server/server.mjs` usa el SDK oficial, stdio y Zod. Ofrece `listar_experimentos` y `consultar_experimento` sobre un archivo fijo. |
| Distribución | Vite genera `dist/`. El servidor estático de Node escucha en `127.0.0.1:4173`. La instalación estándar se resuelve con Node, npm y el lockfile. |

## Calidad, datos y seguridad

- Aplica TDD cuando proceda. Guarda salida real del caso que falla, reproduce el defecto, aplica la corrección y vuelve a ejecutar la prueba. Las suites viven en `test/sim-engine/`, `test/frontend/`, `test/backend/` y `test/e2e/`. La carpeta `test/backend/` prueba el servicio MCP.
- Verifica lint, tipos, pruebas y build antes de abrir un PR de código. Prueba el recorrido afectado en el navegador. Para revisiones de código, simplificación y seguridad usa las herramientas disponibles o documenta la comprobación equivalente en el PR.
- Entrega un localizador de fuente verificable por cada medición experimental. Conserva las unidades, el tipo de muestra y el método. Representa un campo conocido cuyo valor falta con `null` y muéstralo como «no reportado». Documenta los límites de las comparaciones entre ensayos.
- Cita las fuentes de las constantes físicas. Mantén independientes la gravedad y la atmósfera del ensayo. Explica que la relación alto/ancho sale de la máscara calculada y que el modelo es educativo. La foto de NASA permite contrastar tendencias de forma.
- La IA interpreta fragmentos. Una pregunta sin respaldo recibe «no hay evidencia suficiente» y la descripción del dato o ensayo requerido. Valida los identificadores de Ollama y mantén la consulta local disponible ante errores.
- Usa el mínimo privilegio. Valida los argumentos MCP, las entradas del motor y los datos que se leen del navegador. Usa datos públicos o sintéticos. Nunca leas, imprimas ni añadas al repositorio secretos ni el contenido de `.env`.
- Antes de añadir dependencias comprueba el registro oficial, mantenimiento, fecha de publicación y auditoría de vulnerabilidades. Conserva el lockfile, registra el resultado real y documenta los problemas abiertos. [Seguridad](docs/seguridad.md)

## Diseño del laboratorio

La comparación A/B ocupa el lugar principal. Conserva la identidad visual de instrumento científico, el fondo grafito, colores consistentes por canal, unidades legibles y etiquetas que distingan dato NASA, simulación e interpretación. Reutiliza los estilos compartidos en `src/frontend/console.css` y los estilos de cámara en `src/sim-engine/simulation.css`. Mantén etiquetas accesibles, controles por teclado y contraste AA. Comprueba escritorio y tablet horizontal, pausa simultánea, consulta de fuentes y respaldo 2D. Distingue las capturas de viewport y una prueba en dispositivo físico.

## Comandos

Ejecutar en la raíz con Node 22.17 o superior y npm. La demo estándar arranca sin crear un archivo de entorno.

| Objetivo | Comando |
| --- | --- |
| Instalar versiones del lockfile | `npm ci` |
| Desarrollo local | `npm run dev` |
| Lint, pruebas y cobertura de Node | `npm run lint`, `npm test`, `npm run test:coverage` |
| TypeScript estricto y compilación de Vite | `npm run build` |
| Servir el build y abrir la app | `node scripts/servir.mjs` y abrir `http://127.0.0.1:4173/` (Análisis SI en `#centro`, simulador en `#simulacion`) |
| Instalar Chromium y probar escritorio y tablet | `npx playwright install chromium`, `npm run build`, `npm run test:e2e` |
| Configurar y probar el hook | `npm run hook:install`, `node scripts/verificar-hook.mjs` |
| Hooks del agente (Claude Code) | `.claude/settings.json`: PreToolUse bloquea `.env` (`scripts/hooks/bloquear-env.mjs`) y PostToolUse ejecuta ESLint sobre el archivo editado (`scripts/hooks/lint-editado.mjs`). Pruebas: `node --test test/hooks/hooks-agente.test.mjs`. |
| Comprobar los archivos preparados en Git | `npm run quality` |
| Consultar el MCP con un cliente de prueba | `npm run mcp:demo` |
| Repetir la medición de hilo principal y worker | `node scripts/medir-motor.mjs` |
| Preparar la carpeta de distribución `build/pyros-v2.0/` (la versión sale de `package.json`) | `npm run build`, después `npm run demo:pack` |

## Cierre de fase

Documenta archivos y rama, PR y revisor sugerido, comandos y resultados reales, puntos pendientes de verificar, criterio de la rúbrica y siguiente paso. Registra en la bitácora la instrucción recibida, herramientas usadas, decisiones, comprobaciones y errores detectados. Distingue ejecución automatizada, inspección del agente y revisión humana realizada.
