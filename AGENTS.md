# AGENTS.md · Instrucciones de trabajo de PYROS

Estas instrucciones se aplican a todo el repositorio. `CLAUDE.md` importa este archivo. Trabaja y responde en español. Consulta al equipo si un conflicto de alcance, datos o permisos requiere su decisión.

## Proyecto y alcance

PYROS es el proyecto final de Paula Gallardo y Sebastián Rosero para Programación Asistida de Aplicaciones, USFQ, periodo 2026-10. Responde al reto *Flame in Freefall*. Documenta en el repositorio el trabajo que vaya a presentarse para la rúbrica de `Proyecto_Final.pdf`.

- **Investigaciones.** Explorador, comparador de corridas FLEX y Saffire con su fuente, Datos PSI (12 programas, 19 investigaciones y 20 tablas ingeridas) y cuaderno en IndexedDB.
- **Análisis SI.** Resumen con «Lo esencial», gráficas, clasificaciones, hábitats y controles de seguridad del reto, e interpretación con advertencia. El AI Scientist responde con fragmentos consultables; el proveedor Ollama opcional solo ordena identificadores ya recuperados.
- **Simulador.** Dos cámaras sincronizadas comparan la misma llama con distinta gravedad, con escala y reloj comunes. El laboratorio 3D muestra Tierra, órbita, Luna y Marte con el modo de cada vista declarado. El modo jurado se retiró en RF-42; `#jurado` abre el simulador.
- **Pyro.** Ayudante con chat en el navegador que responde con datos citados (RF-43, RF-51, RF-52, RF-54).

La propuesta y el análisis preservan el diseño inicial. Para cambios en la versión ejecutable, consulta [arquitectura](docs/arquitectura.md), [contratos](docs/api.md) y [especificación](spec/spec.md).

## Agentes del proyecto

El trabajo con IA ya no lo hace un único agente que toca todo el programa. Hay una sesión orquestadora y dos agentes especializados, cada uno con su propio alcance de archivos. Las definiciones ejecutables están en `.claude/agents/`; el flujo, el caso real y la comparación con un solo agente están en [docs/multiagente.md](docs/multiagente.md).

| Agente | Definición | Se encarga de | Puede editar | No toca |
| --- | --- | --- | --- | --- |
| **Orquestador** (sesión principal de Claude Code dirigida por Paula o Sebastián) | este archivo | Planificar la fase, registrar el requisito, repartir el trabajo, integrar, verificar, abrir y fusionar PR, documentación transversal y bitácora | Spec, docs, datos, IA, MCP, servidor, CI y la integración final | El trabajo en curso de un especialista |
| **simulacion-3d** | [`.claude/agents/simulacion-3d.md`](.claude/agents/simulacion-3d.md) | Motor de la simulación, worker, cámaras 2D y laboratorio 3D: física educativa, ley d², escena Three.js, HUD y respaldo sin WebGL | `src/sim-engine/**`, `test/sim-engine/**`, `test/e2e/laboratorio.spec.ts`, `docs/auditoria-motor.md`, evidencias del simulador | Estilos globales, datos del catálogo, IA, MCP, servidor |
| **diseno** | [`.claude/agents/diseno.md`](.claude/agents/diseno.md) | Identidad visual, tokens, estilos, maquetación responsive, accesibilidad visual, capturas y presentación | `src/frontend/tokens.css`, `src/frontend/console.css`, `src/sim-engine/simulation.css`, el marcado visual de los componentes, `DESIGN.md`, `docs/presentacion/**`, `evidencias/*.png`, scripts de capturas | Lógica de datos, motor, IA, MCP, servidor |

Reglas de reparto:

1. El orquestador registra el `RF-xx` o `RNF-xx` y el escenario antes de delegar, y entrega a cada especialista una tarea con archivos, criterio de aceptación y comando de verificación.
2. Cada especialista trabaja en su propia rama o worktree y no edita archivos fuera de su columna. Si necesita un cambio fuera, lo devuelve como petición al orquestador.
3. Dos especialistas nunca editan el mismo archivo a la vez. Un componente con lógica y estilo (por ejemplo `Scene3D.tsx`) pertenece a `simulacion-3d`; `diseno` solo propone su marcado visual.
4. El orquestador revisa el diff de cada especialista antes de integrarlo y registra en la bitácora qué hizo cada agente.

## Especificación, ramas y revisión

1. Antes de programar cada funcionalidad, registra un criterio con ID `RF-xx` o `RNF-xx` en `spec/spec.md` y un escenario verificable en `spec/scenarios.feature`. Mantén la trazabilidad de requisito a escenario y prueba.
2. Planifica cada fase. Cuando el equipo ya haya autorizado el trabajo de principio a fin, continúa las decisiones rutinarias dentro de ese alcance. Reserva para los integrantes las decisiones que requieran nueva autorización.
3. Trabaja en ramas pequeñas con prefijos `feat/`, `fix/`, `docs/`, `test/`, `ci/`, `chore/` o `refactor/`. Haz commits atómicos con Conventional Commits. `main` está protegida: todo entra por PR con la CI en verde. Cuando los PR dependan entre sí, indica cuál revisar primero y contra qué rama se compara cada uno.
4. Abre un PR por fase o subfase, con la plantilla de `.github/pull_request_template.md`, instrucciones reproducibles, evidencia y revisor sugerido. La revisión cruzada corresponde a Sebastián y Paula, que dejan su revisión en GitHub con su propia cuenta. La política del proyecto exige CI en verde antes de integrar.
5. Conserva la autoría real. Cada integrante debe aportar y revisar su propio trabajo. Nunca suplantes su identidad ni simules revisiones. Registra el uso de IA en `docs/bitacora_ia.md`, indicando qué agente hizo cada parte. Omite trailers de coautoría de IA y leyendas «Generated with…» en commits y PR.
6. **Autorización de entrega (7 de diciembre de 2026).** El equipo autorizó al orquestador (Claude Code) a revisar PR, fusionarlos en `main` con CI en verde, reapuntar PR apilados, cambiar la rama por defecto del repositorio, borrar ramas ya fusionadas y publicar releases. Los agentes especializados no fusionan ni publican. Cada revisión, merge y commit se registra como trabajo del agente en el PR y en `docs/bitacora_ia.md`. El orquestador publica sus revisiones como comentarios propios y nunca aprueba ni firma a nombre de Paula ni de Sebastián. Se detiene a preguntar si una acción borraría trabajo que no está en GitHub o si la CI sigue en rojo tras tres intentos. Sin force push.

## Arquitectura que se mantiene

| Área | Contrato | Agente |
| --- | --- | --- |
| Catálogo y fuentes | `src/data/catalog.v2.json` (esquema `src/data/schema.ts`, ver `docs/modelo-datos.md`) es la entrada común del navegador y de MCP; el comparador lo lee mediante `src/data/adapter.ts`. Cada medición lleva valor, unidad y `sourceId` del registro. `public/evidence/` conserva las fichas locales y el extracto original de FLEX. | Orquestador |
| Interfaz y persistencia | React, TypeScript estricto y Vite, con vistas y view models (`src/frontend/viewmodels/`). `src/frontend/research.ts` compara registros y recupera citas. `notebook.ts` guarda pares ordenados en transacciones de IndexedDB y valida la lectura. El servidor opcional persiste en PostgreSQL o memoria (`src/server/store/`). | Orquestador (lógica) · diseno (estilos y marcado visual) |
| Motor | `src/sim-engine/model.ts` calcula una sección de advección y difusión con flotación prescrita y pérdidas. Es determinista y usa pasos de 1/12 s. `engine.worker.ts` calcula los dos campos. `FlameViewport.tsx` representa los campos mediante WebGL o Canvas 2D. `Scene3D.tsx` y `lab3d.*` dibujan el laboratorio 3D. | simulacion-3d |
| Asistente | La recuperación descriptiva opera en el cliente. `src/data/ollama.ts` llama por acción del usuario al modelo opcional en loopback, limita los candidatos y valida los ID recibidos. | Orquestador |
| MCP | `src/mcp-server/server.mjs` usa el SDK oficial, stdio y Zod. Ofrece `listar_experimentos` y `consultar_experimento` sobre un archivo fijo. | Orquestador |
| Distribución | Vite genera `dist/`. El servidor estático de Node escucha en `127.0.0.1:4173`. La instalación estándar se resuelve con Node, npm y el lockfile. | Orquestador |

## Calidad, datos y seguridad

- Aplica TDD cuando proceda. Guarda salida real del caso que falla, reproduce el defecto, aplica la corrección y vuelve a ejecutar la prueba. Las suites viven en `test/sim-engine/`, `test/frontend/`, `test/backend/` y `test/e2e/`. La carpeta `test/backend/` prueba el servicio MCP.
- Verifica lint, tipos, pruebas y build antes de abrir un PR de código. Prueba el recorrido afectado en el navegador. Para revisiones de código, simplificación y seguridad usa las herramientas disponibles o documenta la comprobación equivalente en el PR.
- Entrega un localizador de fuente verificable por cada medición experimental. Conserva las unidades, el tipo de muestra y el método. Representa un campo conocido cuyo valor falta con `null` y muéstralo como «no reportado». Documenta los límites de las comparaciones entre ensayos.
- Cita las fuentes de las constantes físicas. Mantén independientes la gravedad y la atmósfera del ensayo. Explica que la relación alto/ancho sale de la máscara calculada y que el modelo es educativo. La foto de NASA permite contrastar tendencias de forma.
- La IA interpreta fragmentos. Una pregunta sin respaldo recibe «no hay evidencia suficiente» y la descripción del dato o ensayo requerido. Valida los identificadores de Ollama y mantén la consulta local disponible ante errores.
- Usa el mínimo privilegio. Valida los argumentos MCP, las entradas del motor y los datos que se leen del navegador. Usa datos públicos o sintéticos. Nunca leas, imprimas ni añadas al repositorio secretos ni el contenido de `.env`.
- Antes de añadir dependencias comprueba el registro oficial, mantenimiento, fecha de publicación y auditoría de vulnerabilidades. Conserva el lockfile, registra el resultado real y documenta los problemas abiertos. [Seguridad](docs/seguridad.md)

## Diseño del laboratorio

Es el terreno del agente `diseno`. La comparación A/B ocupa el lugar principal. Conserva la identidad visual de instrumento científico, el fondo grafito, colores consistentes por canal, unidades legibles y etiquetas que distingan dato NASA, simulación e interpretación. Reutiliza los estilos compartidos en `src/frontend/console.css` y los estilos de cámara en `src/sim-engine/simulation.css`. Mantén etiquetas accesibles, controles por teclado y contraste AA. Comprueba escritorio y tablet horizontal, pausa simultánea, consulta de fuentes y respaldo 2D. Distingue las capturas de viewport y una prueba en dispositivo físico.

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
| Hooks del agente (Claude Code) | `.claude/settings.json`: PreToolUse bloquea `.env` (`scripts/hooks/bloquear-env.mjs`) y PostToolUse ejecuta ESLint sobre el archivo editado (`scripts/hooks/lint-editado.mjs`). Valen para el orquestador y para los dos agentes especializados. Pruebas: `node --test test/hooks/hooks-agente.test.mjs`. |
| Agentes especializados | `.claude/agents/simulacion-3d.md` y `.claude/agents/diseno.md`; en Claude Code se invocan como subagentes por su nombre. Prueba de formato: `node --test test/hooks/agentes.test.mjs`. |
| Comprobar los archivos preparados en Git | `npm run quality` |
| Consultar el MCP con un cliente de prueba | `npm run mcp:demo` |
| Repetir la medición de hilo principal y worker | `node scripts/medir-motor.mjs` |
| Preparar la carpeta de distribución `build/pyros-v2.1/` (la versión sale de `package.json`) | `npm run build`, después `npm run demo:pack` |

## Cierre de fase

Documenta archivos y rama, PR y revisor sugerido, comandos y resultados reales, puntos pendientes de verificar, criterio de la rúbrica y siguiente paso. Registra en la bitácora la instrucción recibida, el agente que hizo cada parte, herramientas usadas, decisiones, comprobaciones y errores detectados. Distingue ejecución automatizada, inspección del agente y revisión humana realizada.
