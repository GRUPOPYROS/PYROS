# Bitácora de uso de IA — PYROS

> Requisito del curso (semanas 1–2 y sección 8): qué herramientas se usaron, para qué, qué se verificó a mano y al menos **tres casos reales** en los que el agente se equivocó o propuso algo inseguro.
> Regla: **solo hechos reales**. Nada de casos inventados.

## Herramientas

| Herramienta | Uso | Integrante(s) |
|---|---|---|
| Claude Code (extensión de VS Code, modelo Claude Opus 5.5) | Redacción de documentos, planificación por fases, scaffolding y comandos de Git | Sebastián |
| Codex, con la skill `prograsistida` | Especificación de v1, catálogo y contraste de fuentes, interfaz, motor, MCP, pruebas, investigación y materiales de defensa | Implementación asistida por encargo del equipo. La revisión y la aprobación corresponden a Paula Gallardo y Sebastián Rosero. |

Instrucciones persistentes para el agente: `AGENTS.md` (importado por `CLAUDE.md`).

## Plantilla por fase

```
### Fase N — <nombre> (AAAA-MM-DD) · rama · PR
- Prompts clave:
- Qué se delegó al agente:
- Qué se verificó a mano (y cómo):
- Decisiones:
- Errores / propuestas inseguras del agente: (enlazar a la tabla de abajo)
```

---

## Registro

Las fases 0 y 1 conservan el registro histórico que ya estaba en el repositorio. Las decisiones de arquitectura que rigieron la implementación posterior se documentan en la entrada de v1. Las verificaciones de esta entrega atribuidas a Codex se hicieron mediante herramientas o inspección de archivos e imágenes.

### Fase 0: Contexto (2026-12-01) · `docs/initial-specification` · PR #1

- **Prompt clave:** prompt maestro del proyecto (rol, reglas no negociables, arquitectura y 12 fases). El agente debía leer la rúbrica, el reto (págs. 30–31), `analisis_viabilidad.md` y `propuesta.md`, y revisar el estado de Git antes de actuar.
- **Qué se delegó:**
  - Leer los documentos y resumirlos en 10 líneas.
  - Revisar ramas y PRs.
  - Inventariar las skills disponibles.
  - Subir la rama.
- **Lo que hizo el agente antes de esta fase:** redactó `docs/analisis_viabilidad.md` y `docs/propuesta.md` (commit `e21883f`). **Ambos están pendientes de verificación manual por el equipo.**
- **Verificado a mano / con comandos:**
  - `git status`, `git branch -a` y `git ls-remote` mostraron que la rama no estaba en GitHub, así que no podía existir un PR.
  - `gh auth status` dio "not logged in", por lo que el agente no podía crear PRs. El PR #1 lo abrió Sebastián desde la web.
  - El PDF del reto se leyó con `pdftotext`, porque `pdftoppm` no estaba instalado para renderizarlo.
  - El título del reto en el PDF del curso dice "**SI**-Powered". Se verificará en spaceappschallenge.org en la Fase 2.
- **Skills:**
  - No existen la skill *frontend-design* ni el comando `/review`; se usará `/code-review` y una checklist de diseño manual.
  - Sí existen `/code-review`, `/security-review`, `/simplify`, `run`, `update-config`, `skill-creator` y `dataviz`.
- **Decisión:** no se pone coautoría de IA en los commits; el uso de IA se declara en esta bitácora (ver caso 1).

### Fase 1: Gobierno del repositorio (2026-12-01) · `chore/repo-governance` · PR PENDIENTE

- **Prompt clave:** "Fase 1 — Gobierno del repo" (AGENTS.md, CLAUDE.md, .gitignore, .env.example, estructura de carpetas, bitácora y protección de `main`). El agente presentó un plan en modo plan y Sebastián lo aprobó antes de que se escribieran archivos.
- **Qué se delegó:** redacción de `AGENTS.md`, `CLAUDE.md`, `.gitignore`, `.env.example`, `.gitattributes`, `docs/flujo_trabajo.md`, la plantilla de PR, `evidencias/README.md` y esta bitácora.
- **Verificado con comandos:**
  - `git check-ignore -v .env .env.local` confirmó que ambos se ignoran y `git check-ignore .env.example` que este no se ignora.
  - La API pública de GitHub respondió 200 sin autenticación, así que el repo es público y los rulesets son gratuitos.
  - `git merge-base` y `git log origin/main` confirmaron que el PR #1 ya estaba unido (`5f4f76e`).
- **Pendiente de verificar a mano:**
  - Que el JSON de `gh api …/rulesets` de `docs/flujo_trabajo.md` funcione. Se escribió de memoria y no se ha ejecutado; si se usa la vía web, este punto no aplica.
  - Que el equipo revise `AGENTS.md`.
- **Decisión:** se añadió `.gitattributes` (`eol=lf`), que no estaba en el plan, porque Git avisaba de conversiones LF→CRLF en Windows y el CI correrá en Linux.

### Implementación y verificación de v1 (2026-12-01)

**Instrucción del equipo.** Implementar el recorrido «elegir dos registros → comparar → guardar → recargar → recuperar», preparar una predicción sobre gravedad para el jurado y entregar evidencia para los siete rubros del curso. La especificación y los escenarios quedaron registrados antes de implementar las funciones, en `b1314d2`. [Criterios de aceptación](../spec/spec.md) · [Escenarios BDD](../spec/scenarios.feature)

**Trabajo de Codex.** El agente coordinó la curación del catálogo, el puesto de investigación, la recuperación de citas y el motor. Contrastó las corridas con las tablas de los equipos de FLEX y Saffire. Para comprobar las dos filas FLEX, extrajo las páginas 19–20 impresas del informe, verificó que el texto recuperara los ID de ingeniería y las cifras y examinó las dos páginas renderizadas. Las observaciones, los resultados de simulación y las interpretaciones usan etiquetas distintas. [Fuentes y límites](fuentes-nasa.md)

**Decisiones técnicas.** La arquitectura inicial contemplaba servicios FastAPI/PostgreSQL y un solucionador general de fluidos. Para presentar desde un portátil, la v1 usa catálogo versionado, IndexedDB, recuperación local y un modelo reducido con reloj fijo. El cliente puede pedir a Ollama que ordene referencias previamente seleccionadas. La medición del motor compara el mismo cálculo en el hilo principal y en un worker con cinco observaciones por modalidad. [Arquitectura](arquitectura.md) · [Método y mediciones](investigacion.md)

**Comprobaciones ejecutadas.**

- El cliente MCP abrió un proceso por `stdio`, descubrió las dos herramientas, enumeró seis corridas y consultó FLEX-005. La respuesta contiene 6.34 s y la tabla IX. El servidor devolvió un error ante un identificador ausente. La consulta negativa fue parte de la prueba de contrato. [Traza MCP](../evidencias/consulta-mcp.json) · [Prueba de integración](../test/backend/catalog-mcp.test.mjs)
- Playwright ejecutó los recorridos de cuaderno, modo jurado con WebGL deshabilitado y preguntas con y sin evidencia en escritorio y tablet horizontal, con solicitudes externas bloqueadas. El tamaño de tablet corresponde a un viewport de Chromium. [Pruebas de navegador](../test/e2e/laboratorio.spec.ts)
- El ensayo del hook introdujo deliberadamente una declaración inválida en un repositorio temporal. El hook detectó el error en el archivo preparado y admitió el commit al corregirlo. Se conserva la salida de ambas ejecuciones. [Salida del hook](../evidencias/prueba-hook.txt)

**Participación humana.** Los nombres de Paula y Sebastián en el pitch identifican a quienes presentarán. La implementación descrita aquí corresponde al trabajo asistido de Codex. La revisión cruzada, el ensayo por los presentadores, la aprobación de PR y la decisión de publicar siguen a cargo del equipo.

### Bloque C2 · Extinción por oxígeno (2026-12-01, rama `feat/motor-oxigeno`)

**Herramienta.** Claude Code (Claude Opus 5.5) en el equipo de Sebastián.

**Instrucción de Sebastián.** Completar el proyecto delegando la implementación al agente. Sebastián decide el alcance y revisa los PR.

**Qué hizo el agente.**
- Escribió primero las pruebas del motor: extinción con 0 %, corte en el umbral, rango 0–40 %, altura Luna < Marte < Tierra y simetría sin flujo.
- Sustituyó la prueba que comparaba `aspect` con `height / width` del propio motor (tautológica) por una medición independiente desde la emisión.
- Implementó `OXYGEN_LIMIT` y `extinguished` en `model.ts`, el estado «Sin llama» en la UI, RF-07 y dos escenarios BDD.
- Repitió la medición del motor en el equipo de Sebastián.

**Qué se verificó.**
- Salida real en rojo: 3 de 11 fallan. Salida en verde: 11 de 11.
- `tsc`, ESLint, build y un E2E nuevo en escritorio y tablet.
- La firma de control del benchmark se mantuvo en 31074.

**Decisión.** El umbral de 16 % es educativo. Se cita como orden de magnitud a partir de datos de PMMA y la fuente para una mecha queda PENDIENTE. Por eso no se presenta como dato de vela.

**Pendiente para Sebastián.** Revisar el diff y poder explicar en la defensa por qué la prueba anterior era tautológica y qué significa el umbral.

### Bloque C1 · ViewModels MVVM (2026-12-01, rama `refactor/viewmodels`)

**Qué hizo el agente.**
- Escribió primero `test/frontend/viewmodels.test.ts`. En rojo falló con `ERR_MODULE_NOT_FOUND` porque los módulos no existían.
- Extrajo la lógica a funciones puras (`comparison.logic.ts`, `catalog.logic.ts`, `scientist.logic.ts` y `simulation.logic.ts`).
- Creó los hooks `useComparison`, `useCatalog`, `useScientist` y `useSimulation`.
- Dejó `App.tsx` y `SimulationLab.tsx` como vistas. `App.tsx` pasó de 18 llamadas a `useState` a 4, y `SimulationLab.tsx` de 10 a 0.

**Mejoras de comportamiento detectadas al extraer.**
- `readSnapshot` mostraba al usuario el mensaje crudo de `JSON.parse` si la sesión guardada estaba corrupta. `parseSnapshot` lo traduce a «La sesión guardada no se pudo leer».
- `orderCitations` conserva las citas que el ranking no menciona. Antes solo lo garantizaba `rankEvidence`.

**Qué se verificó.** Las 5 pruebas nuevas pasaron de rojo a verde. En total pasan 27 unitarias y de integración y 8 E2E, con `tsc`, ESLint y build limpios. El worker se sigue empaquetando (`engine.worker-*.js`).

**Pendiente para Sebastián.** Poder explicar la separación View / ViewModel / lógica pura y por qué las pruebas atacan la lógica pura y no los hooks: no hay React Testing Library en el proyecto.

### Bloque C3 · Accesibilidad del laboratorio (2026-12-01, rama `feat/ux-laboratorio`)

**Qué hizo el agente.**
- No había una skill `frontend-design`, así que auditó a mano con una checklist escrita.
- Creó `scripts/auditar-contraste.mjs`: 11 pares, todos AA.
- Encontró cinco problemas: tipografía de 8–10 px, deslizadores sin unidad para el lector de pantalla, atajos no anunciados, grupo de predicciones sin rol y ausencia de «reducir movimiento».
- Escribió primero dos E2E, que fallaron en rojo, y aplicó las cinco mejoras.

**Qué se verificó.** 12 E2E (escritorio y tablet), `tsc`, ESLint y build. [Auditoría con salidas](../evidencias/auditoria-accesibilidad.md)

**Decisión.** Sebastián delegó la elección de mejoras al agente. Se aplicaron las cinco porque ninguna cambia el flujo de la demo.

**Pendiente para Sebastián.**
- Probar con teclado y en una tablet real antes de la defensa.
- Probar con NVDA o VoiceOver.

### Bloque C4 · Hooks del agente: bloque avanzado (2026-12-01, rama `chore/hooks-agente`)

**Qué hizo el agente.**
- Cargó la skill `update-config`, que documenta la estructura de los hooks de Claude Code: entrada JSON por stdin, código 2 para bloquear en PreToolUse y `decision: "block"` en PostToolUse.
- Escribió primero `test/hooks/hooks-agente.test.mjs`. En rojo fallaron 4 de 5. La quinta pasaba de forma vacía porque el script no existía y no producía salida.
- Implementó `scripts/hooks/bloquear-env.mjs` y `scripts/hooks/lint-editado.mjs`, y configuró `.claude/settings.json`.

**Qué se verificó.**
- 5 de 5 en verde.
- Pipe-test con el comando literal de la configuración: `.env` y `.env.local` bloqueados con código 2, `.env.example` permitido, y ESLint devuelve `decision: block` en un archivo con una variable sin usar.
- Suite completa: 32 pruebas. [Evidencia](../evidencias/hooks-agente.txt)

**Límite honesto.** El agente trabajaba en una sesión abierta sobre otra carpeta, así que no pudo ver los hooks dispararse en vivo dentro de Claude Code. Sebastián debe hacer esa prueba abriendo Claude Code en este repositorio; los pasos están en la evidencia.

**Complementa** el hook de Git `pre-commit` que ya existía (`.githooks/`). Así se cubren dos momentos: la edición del agente y el commit.

### Bloques C5 y C6 · Seguridad de la CI y documentación (2026-12-01, rama `ci/seguridad-docs`)

**Qué hizo el agente.**
- Ejecutó `npm audit`: 0 vulnerabilidades en 255 dependencias.
- Añadió `npm audit --audit-level=high` a la CI y `.github/dependabot.yml` (npm y GitHub Actions, semanal).
- Redactó el modelo STRIDE, la tabla de trazabilidad RF → escenario → prueba y los contratos de MCP, worker, almacenamiento local y Ollama.

**Qué se verificó.** Cada fila de la trazabilidad usa el nombre real de una prueba, extraído con `grep` de los archivos de `test/`. Los rangos de los contratos se copiaron de `validConditions`, `server.mjs`, `notebook.ts` y `ollama.ts`.

**Pendiente para Sebastián.** Revisar línea a línea STRIDE y contratos, y confirmar que la CI corre en verde en GitHub. Desde este equipo no se puede ver Actions: `gh` no tiene sesión iniciada.

### Fases 0 y 1 del prompt de producto (2026-12-01, ramas `docs/auditoria-fase0` y `feat/fase1-modelo-datos`)

**Instrucción de Sebastián.** Ejecutar el prompt maestro de producto. Al pedir «haz los merges», el agente no los hizo, por estas razones:
- AGENTS.md reserva la aprobación y el merge a los integrantes.
- Los PRs de Paula no tienen revisión cruzada.
- `gh` no tiene sesión iniciada.

El agente siguió sobre la cadena de ramas existente.

**Qué hizo el agente.**
- **Auditoría (`docs/auditoria-fase0.md`):** con salidas reales de lint, tipos, pruebas, build, E2E y audit, y una revisión en el navegador integrado.
- **Título del reto:** lo verificó en la página oficial con el navegador integrado: «SI-Powered».
- **Esquema y catálogo v2:** escribió el esquema Zod v2 (en rojo, `ERR_MODULE_NOT_FOUND`; en verde, 6 de 6) y migró el catálogo sin perder ninguna de las 42 mediciones.
- **Documentación:** RF-08 a RF-13, RNF-05, seis escenarios BDD, el modelo de datos, tres ADR y el registro de fuentes.

**Qué queda sin verificar.**
- Las fuentes NTRS no tienen fecha de consulta.
- Hardware, sensores, método e incertidumbre quedaron en `null`.
- Ninguna persona del equipo ha verificado todavía los valores del catálogo contra el PDF.

**Skills.** `impeccable`, `emil` y `taste` no están instaladas. `frontend-design` existe en el catálogo de plugins pero no está habilitada. Se aplicó una checklist manual.

### Fase 2 · bloque 1: escenarios, ranking y etiquetas de origen (2026-12-01, rama `feat/fase2-ranking-escenarios`)

**Instrucción de Sebastián.** Hacer los push, los PRs y los merges, y seguir con la Fase 2. El agente unió los PRs #1–#11 con la CI en verde. No aprobó ninguno en su nombre: `main` no tiene protección y los PRs no tienen aprobación.

**Qué hizo el agente.**
- **Fuentes:** verificó en el navegador integrado la gravedad (NASA Planetary Fact Sheet) y «ISS ~0g» (página de FM2). NTRS dio 504, así que las cifras de atmósfera lunar quedaron como SUPUESTO.
- **Pruebas primero:**
  - ranking: en rojo `ERR_MODULE_NOT_FOUND`, en verde 7 de 7;
  - lógica de edición de escenarios: en rojo `ERR_MODULE_NOT_FOUND`;
  - dos E2E.
- **Implementación:**
  - `ranking.ts` y `scenarios.json`;
  - las vistas `RankingView` y `EvidenceTag`;
  - la etiqueta RESULTADO DEL MODELO en el laboratorio;
  - «Dato NASA» reemplazado por «DATO PUBLICADO».
- **Skill `dataviz`:** una sola serie, sin leyenda, barras finas con valor directo y tabla de desglose. Su validador da PASS en contraste y FAIL en «lightness band», un control que solo aplica a paletas categóricas.

**Decisión.** No multiplicar la puntuación por la cobertura (ver ADR 0004). En su lugar se marca «faltan datos» en la fila. La decisión surgió al ver en el navegador que FLEX-005, sin dato de flujo, salía primero con 100 %.

### Fase 2 · bloque 2: catálogo único, explorador y cuaderno (2026-12-01, rama `feat/fase2-comparador-cuaderno`)

**Qué hizo el agente.**
- **Un solo catálogo.** El comparador y el MCP leen solo `catalog.v2.json`. Una prueba de equivalencia demuestra que el adaptador reproduce exactamente los registros v1. La migración había perdido la campaña por corrida y se corrigió con `campaign`.
- **Explorador (RF-09).** Filtros por texto, investigación, combustible, tipo, eje y rangos normalizados. Comparación de 2 a 6 corridas con relación, nota de conversión y avisos de comparabilidad.
- **Cuaderno (RF-13).**
  - Las sesiones guardan corridas, filtros, nota y citas, o bien escenario y pesos.
  - Se almacenan en IndexedDB v2, que conserva los pares v1.
  - Se pueden exportar a JSON con las citas completas.

**Qué se verificó.** Rojo y verde de explorador y cuaderno (`evidencias/tdd-*`), 18 E2E de escritorio y tablet, lint y tipos.

**Límites.** Una sesión de escenario aún no se restaura en la vista Escenarios; solo se guarda y se exporta. La descarga del JSON se probó en Chromium.

### Fase 3 · auditoría del motor (2026-12-01, rama `feat/fase3-motor`)

**Qué hizo el agente.**
- **Auditoría:** `docs/auditoria-motor.md`, con 10 hallazgos. Entre ellos: flotación prescrita, flujo que casi no deforma la llama, extinción brusca y WebGL 1 en lugar de 2.
- **Contrato del motor:** `ENGINE_LIMITS` como contrato único. Pruebas de contrato y de barrido de 768 combinaciones (en rojo: `does not provide an export named 'ENGINE_LIMITS'`).
- **Evidencias de sensibilidad y coste:** el barrido de sensibilidad (`evidencias/barrido-motor.txt`) y la medición de cálculo frente a render.
- **Render:** `painters.ts` con WebGL 2 primero.
- **Interfaz:** explicación en pantalla de por qué en microgravedad se ve un anillo (es un corte vertical).
- **Decisión:** ADR 0005, que deja fuera Three.js y WebGPU.

**Qué se verificó.** 4 pruebas nuevas, todas las anteriores y 20 E2E, entre ellos el recorrido sin WebGL.

**Pendiente para Sebastián.**
- Pedir a un docente de combustión que revise `docs/auditoria-motor.md`.
- Medir el render en un equipo con GPU física.

### Fase 5 · IA, RAG y MCP (2026-12-02, rama `feat/fase5-ia-mcp`)

**Qué hizo el agente.**
- **Evaluación del recuperador:** 18 preguntas etiquetadas antes de ejecutar. La primera ejecución acertó 17/18 (el verbo «usó» bloqueaba una pregunta descriptiva); tras corregirlo, 18/18.
- **Pruebas del proveedor Ollama:** límites de tamaño, texto inyectado en la respuesta y errores (HTTP, JSON roto, lista vacía, cancelación).
- **MCP:** las herramientas `listar_escenarios` y `calcular_ranking`, de solo lectura, con límites y errores tipados.
- **ADR 0006:** los embeddings no se adoptan y no se midieron (se explica por qué).

**Qué se verificó.**
- 70 pruebas unitarias y de integración.
- Traza MCP actualizada (`evidencias/consulta-mcp.json`).

**Límite.** No hay pruebas con un modelo Ollama real: todas las respuestas del proveedor están simuladas con `fetch` falso.

### Fase 6 · calidad, seguridad y documentación (2026-12-02, rama `feat/fase6-calidad-entrega`)

**Qué hizo el agente.**
- **Servidor de la demo:** CSP y cabeceras de seguridad, con pruebas. Los 20 E2E pasan con la CSP activa.
- **Cobertura:** umbrales mínimos. Comprobó que un umbral no alcanzado hace fallar la ejecución (código 1).
- **Revisión de seguridad manual:** `/security-review` lee la carpeta de la sesión, que es otro repositorio.
- **Documentación:** `DESIGN.md` escrito a mano (Impeccable no está instalado) y README actualizado con los cinco módulos, los límites y la privacidad.

**Pendiente del equipo.**
- Activar la protección de `main`.
- Que Paula revise los PR #5–#16.
- Verificar a mano el catálogo contra los PDF.
- Probar con un lector de pantalla, un iPad, una GPU física y Ollama real.
- Decidir si `LICENSE` debe nombrar a ambos integrantes (hoy solo dice «Sebastian Rosero»).

### v2 · pendiente 1: pruebas de la API, contrato del almacén y recuperación de FLEX-005 (2026-12-02, rama `feat/producto-v2`)

**Instrucción recibida.** Continuar PYROS v2 desde `docs/continuidad-v2.html` (sesión lanzada por otra sesión de Claude Code): pruebas HTTP de `createApp` con `MemoryStore`, contrato de `Store` sobre memoria y PGlite y corrección de «¿Cuánto duró FLEX-005?», con TDD y evidencias.

**Herramientas.** Claude Code (Opus 5.5), `node --test`, jose (`generateKeyPair`, `createLocalJWKSet`, `SignJWT`) para un «Google» local sin red, PGlite 0.6.1 (ya en devDependencies; no se añadieron dependencias).

**Qué hizo el agente.**
- `test/backend/servidor-api.test.ts` (16 pruebas): salud y configuración, CSRF, 415/400/413, límite de tasa, sesión con JWKS local y su cierre, tokens rechazados, consentimiento, CRUD y límite de 500, exportar y borrar, admin frente a usuario, cuota 429 con `resetAt`, recomendación y la pregunta de FLEX-005 en UTF-8 y Latin-1.
- `test/backend/almacen-contrato.test.ts` (10 pruebas): la misma batería sobre `MemoryStore` y `PostgresStore` con PGlite.
- Tres defectos reales encontrados por las pruebas (casos 24–26) y corregidos.

**Comprobaciones (ejecución automatizada).** `npm test` 133/133; `npm run lint` y `tsc --noEmit` limpios. Rojo y verde en `evidencias/tdd-api-rojo.txt`, `tdd-almacen-rojo.txt`, `tdd-api-almacen-verde.txt`, `tdd-recuperacion-flex005-rojo.txt` y `-verde.txt`; suite completa en `evidencias/pruebas-v2-pendiente1.txt`.

**Caracterización, no TDD.** De las 16 pruebas de API, 13 pasaron en cuanto el reloj se inyectó: describen comportamiento ya escrito en la sesión anterior. Solo cuentan como rojo→verde las de sesión (reloj), id inexistente/`data` ausente y FLEX-005.

**Límite.** No se probó contra un PostgreSQL real ni con el cliente OAuth real de Google. La causa exacta del fallo de FLEX-005 en la prueba de humo anterior no se pudo reproducir con la pregunta literal (ver caso 23).

### v2 · pendientes 2 a 4: abstención y evaluación de la IA, interfaz v2 y laboratorio 3D (2026-12-03, rama `feat/producto-v2`)

**Instrucción recibida.** Seguir con los pendientes 2 a 8 de `docs/continuidad-v2.html` §6, en orden, con TDD y evidencias. El usuario añadió en el chat: «continua desde donde te quedaste».

**Herramientas.** Claude Code (Opus 5.5), `node --test`, Playwright (escritorio y tablet), el navegador integrado de la app de escritorio contra el servidor v2 en `127.0.0.1:8787`, y Ollama local con `llama3.2:3b` en un i5-1035G4 con 8 GB. No se añadieron dependencias: `three` 0.187.0 ya estaba verificada en el ADR 0007.

**Qué hizo el agente.**
- **Pendiente 2 · IA** (c25b33f, b21703f):
  - Abstención ante preguntas causales («¿por qué…?») y ante magnitudes que ninguna fuente integrada mide (temperatura, hollín, radiación, gases, diámetro de la llama, propagación). La respuesta dice qué dato falta.
  - `src/server/ai/evaluate.ts` y 20 preguntas etiquetadas **antes** de ejecutar (`test/fixtures/preguntas-evaluacion-v2.json`).
  - En modo evidencia acierta 20/20.
- **Medición real con Ollama** (`evidencias/evaluacion-ia-llama3.2-3b.json`):

  | Configuración | Correctas | Latencia p50 | Latencia p95 |
  | --- | --- | --- | --- |
  | Evidencia, sin modelo | 20/20 | 2 ms | — |
  | Generador | 19/20 | 10,0 s | 25,1 s |
  | Generador y verificador | 20/20 | 15,9 s | 30,8 s |

  El verificador es el mismo modelo, así que **no es independiente** y se declara así. Es una medición en un equipo, no una prueba de aprobado o suspenso.
- **Pendiente 3 · interfaz** (73ca8ce):
  - Cliente `src/frontend/api.ts` con CSRF, cookies del mismo origen, cuota 429 y detección sin servidor.
  - Vistas: AI Scientist conversacional con informe descargable, Datos PSI (diferido), Cuenta con Google Identity Services y consentimiento, administración y panel de recomendación.
  - Sin servidor, la app vuelve a la recuperación local de v1.
  - La navegación de 7 módulos se corrigió para que no desborde a 1024 px.
- **Pendiente 4 · laboratorio 3D** (bf0f89a, 3083e6d):
  - `scene3d.logic.ts` (7 pruebas, rojo y verde) y `Scene3D.tsx` con Three.js diferido.
  - Los tres modos se declaran, la gravedad se cita, el flujo sin dato aparece como «no reportado», los sensores se marcan SUPUESTO y la escala se calcula con la medida publicada.
  - Respaldo en tabla sin WebGL. Dos E2E por proyecto.

**Comprobaciones.**
- **Ejecución automatizada:**
  - `npm test` 148/148;
  - `tsc --noEmit` y `npm run lint` sin errores;
  - Playwright 26/26.
  - Build: fragmento principal de 431,71 kB (132,73 kB gzip). El fragmento 3D diferido mide 568,90 kB (142,67 kB gzip). Detalle en `evidencias/laboratorio3d-v2.txt`.
- **Inspección del agente en el navegador:**
  - laboratorio 3D en órbita y en la Luna;
  - AI Scientist con y sin servidor;
  - medida de la barra de navegación a 1024 px.
  - Se encontraron dos defectos del 3D (casos 33 y 34).
- **Revisión humana:** pendiente.

**Límite.**
- El inicio de sesión real con Google no se probó en el navegador: no hay un `GOOGLE_CLIENT_ID` real. Lo cubren las pruebas de API con un JWKS local.
- No hay prueba en una tablet física.
- Quedan PENDIENTES la comparación de dos escenas 3D lado a lado y las gráficas de series PSI, porque aún no hay tablas ingeridas.

### v2 · pendiente 5: tokens, temas claro y oscuro, contraste y Pyro (2026-12-03, rama `feat/producto-v2`)

**Instrucción recibida.** Pendiente 5 de `docs/continuidad-v2.html` (RF-28 y RF-29):
- tokens en un solo archivo con proporción 60-30-10;
- temas claro y oscuro según `prefers-color-scheme`, con selector manual;
- contraste AA, ampliando `scripts/auditar-contraste.mjs`;
- Pyro con burbujas que no se repiten, voz apagada por defecto y controles para silenciar, reducir movimiento y ocultar.

El documento pedía leer antes las skills de diseño.

**Herramientas.**
- Skill Impeccable: contexto del proyecto y piso de calidad. Su lanzador pide una entrevista de dirección visual; no se hizo, porque esta sesión la lanzó otra y las decisiones ya estaban fijadas en el documento de continuidad. Se trató como extensión del sistema existente.
- Skill emil (`animate`): puerta de frecuencia y propósito, curvas y duraciones.
- `node --test`, Playwright y el navegador integrado.
- No se añadieron dependencias.

**Qué hizo el agente.**
- `src/frontend/tokens.css` con `light-dark()`. El tema oscuro conserva los valores de v1; el claro es «papel de laboratorio».
- Un script migró unos 90 colores literales de `console.css` y `simulation.css` a tokens. Si encontraba un color sin token, se detenía.
- Las cámaras, la escena 3D y la foto NASA quedan oscuras en ambos temas.
- Panel de Preferencias con popover nativo. La auditoría de contraste ahora lee los tokens: 80 pares en claro, oscuro y pantallas.
- Pyro en SVG propio. Su llama solo se mueve mientras habla, porque una animación continua sobre algo siempre visible no pasa la puerta de emil.

**Comprobaciones.**
- **Ejecución automatizada:**
  - `npm test` 155/155;
  - lint sin errores;
  - auditoría 80/80;
  - Playwright 30/30;
  - el build sigue compilando.
  - Rojo en `evidencias/tdd-tema-pyro-rojo.txt` (módulo ausente) y `-rojo-2.txt` (rojo de comportamiento: `console.css` aún declaraba colores). Verde en `-verde.txt`.
- **Inspección del agente en el navegador:**
  - comparador, simulación y Preferencias en ambos temas;
  - burbuja contextual de Pyro;
  - cámaras oscuras sobre papel.
- **Revisión humana:** pendiente.

**Límite.**
- La voz no se escuchó: en el E2E, `speechSynthesis` está simulado.
- No hay prueba con un lector de pantalla real.
- La proporción 60-30-10 se declara en los tokens, pero no se mide sobre la superficie renderizada.

### v2 · pendientes 6 y 7: Docker, variables de entorno y documentación (2026-12-03, rama `feat/producto-v2`)

**Instrucción recibida.** Pendientes 6 y 7 de `docs/continuidad-v2.html`:
- `docker-compose.yml` (postgres, api y ollama), `Dockerfile` y archivo de variables de ejemplo sin valores;
- costes ≤ USD 30 al mes con precios verificados y fechados;
- arquitectura, operación, despliegue, inventario y límites científicos;
- trazabilidad RF-17 a RF-29, README y bitácora.

**Herramientas.**
- Claude Code (Opus 5.5).
- Dos subagentes de consulta web: etiquetas de imágenes en Docker Hub y precios oficiales de Hetzner, DigitalOcean, Porkbun, Cloudflare y Let's Encrypt.
- Docker CLI (solo `compose config`) y scripts de Node propios para el grafo de importaciones y los enlaces de la documentación.

**Qué hizo el agente.**
- Dockerfile en dos etapas, compose con red interna y API endurecida (`read_only`, sin capacidades, solo loopback). Archivo de ejemplo con todas las variables de `config.ts`.
- Cinco documentos (costes, despliegue, operación, inventario de datos, arquitectura v2), siete filas de trazabilidad y el escenario «Revisar costes».

**Comprobaciones (ejecución automatizada).**
- `docker compose config --quiet` con un archivo de entorno ficticio, nunca el real: válido. Sin variables obligatorias falla con mensajes claros.
- Servidor con el entorno de producción fuera de Docker: `/api/health` 200 y la interfaz 200. Sin `QUOTA_SALT` no arranca.
- Grafo de importaciones del servidor: solo `jose`, `pg` y `zod`, y todo dentro de lo que copia el Dockerfile tras la corrección del caso 40.
- 0 enlaces relativos rotos en los documentos tocados.
- Evidencia: `evidencias/docker-v2-comprobacion.txt`.

**Inspección del agente.** Cada afirmación de `operacion.md` se contrastó con `app.ts` y `AccountView.tsx` (caso 43).

**Límite (PENDIENTE).**
- `docker build` y `docker compose up` no se ejecutaron: el demonio de Docker Desktop no estaba en marcha, y descargar imágenes requiere autorización.
- Faltan los digests de las imágenes.
- Faltan la disponibilidad del plan, la IPv4 y el IVA en la consola de Hetzner.
- Falta la latencia del modelo en una vCPU.
- La pila no se probó en ARM.
- Varias cifras de Docker Hub salieron de un resumen de JSON truncado.

### v2 · pendiente 8: cobertura, revisión de código, simplificación y PR (2026-12-03, rama `feat/producto-v2`)

**Instrucción recibida.** Pendiente 8 de `docs/continuidad-v2.html`:
- E2E actualizados, `npm run test:coverage` con su umbral y `npm run build` con el fragmento 3D medido;
- `/code-review` y `/simplify`, comprobación en el navegador;
- push y PR contra `main` con la plantilla, Paula como revisora sugerida y sin merge.

**Herramientas.**
- Claude Code (Opus 5.5) con `/code-review` (nivel alto, rango `b21703f..HEAD`) y `/simplify`.
- `/simplify` lanzó cuatro subagentes de solo lectura (reutilización, simplificación, eficiencia y altura de la corrección).
- Panel de navegador de Claude y Playwright.

**Hallazgos de `/code-review` (9) y resultado.**
1. La guía recomendaba `openssl rand -base64 32` para la contraseña de PostgreSQL, que va dentro de `DATABASE_URL`: Base64 produce `/`, `+` y `=`. Corregido a `-hex 32`.
2. El ejemplo de variables fijaba `LLM_PROVIDER=none`, que al copiarse anula el `ollama` por defecto de compose. Ahora queda vacío y comentado.
3. El tejido se dibujaba siempre 4 × 10 cm aunque la etiqueta citaba el tamaño publicado. `fabricPlane` conserva la proporción publicada (TDD: `tdd-escena3d-tejido-rojo/verde.txt`).
4. Contextos WebGL sin liberar al desmontar: `forceContextLoss()` en la limpieza. `/simplify` eliminó después la sonda previa, que creaba un contexto extra.
5. Un campo numérico vacío se convertía en 0. Ahora `NumberField` guarda un borrador y solo envía números finitos (comprobado en el navegador).
6. Pyro leía en voz alta la burbuja automática antes de cualquier gesto. `speakTip` recibe la activación de usuario del navegador.
7. Activar la voz no leía la burbuja abierta. E2E en rojo con el build anterior (`tdd-pyro-voz-rojo.txt`) y corregido.
8. Docker y compose no tenían criterio ni escenario. Se añadió RNF-11 con su escenario y `test/backend/despliegue.test.mjs`. Esa prueba falla con los archivos de `91f625c` (hallazgos 1 y 2) y pasa con los corregidos (`tdd-despliegue-rojo/verde.txt`).
9. Destello del tema del sistema al cargar con tema manual: **omitido**. Evitarlo exige un script en línea en `index.html` y la CSP lo prohíbe.

**`/simplify`: aplicado.**
- `Run` del esquema en lugar de un tipo copiado a mano.
- Un solo `measurementNumber` y un solo `fmt` para la escena 3D.
- `RANGES` exportado para los `min`/`max` de los campos.
- `prefersReducedMotion` reutilizado de `useSimulation.ts`.
- Sin el parámetro `platform` muerto de `buildScene` ni la doble llamada a `fabricPlane`; sensores calculados una vez.
- Preferencias de Pyro: solo se escriben si cambian.
- `color-scheme: dark` sin repetir en las consultas de `simulation.css`.

**`/simplify`: omitido (fuera de alcance o cambio de comportamiento).**
- Reconstruir solo la parte de la escena que cambia y renderizar bajo demanda en lugar de a 60 fps.
- Sacar las preferencias de `App` a un almacén externo para evitar un render completo.
- Unificar el formateador «no reportado» de `RankingView` y los envoltorios de `localStorage`.
- Derivar los rangos de oxígeno de `ENGINE_LIMITS`: los rangos de escena y de motor difieren a propósito, y el motor recorta.
- `toggle` común para las preferencias de Pyro y borrar `nextTheme` (solo lo usan las pruebas).

**Comprobaciones (ejecución automatizada).**
- `npm run lint` y `tsc --noEmit`: limpios.
- `npm run test:coverage`: 161/161; 98,89 % líneas, 90,60 % ramas, 94,56 % funciones (umbral 90/80/85).
- `npm run build`: principal 438,97 kB (135,41 gzip), `Scene3D` diferido 569,00 kB (142,77 gzip). Evidencia: `evidencias/cobertura-v2.txt`.
- E2E (Playwright, escritorio y tablet): 30/30 en 5,6 min (`evidencias/e2e-v2-final.txt`).

**Inspección del agente.** Laboratorio 3D en el navegador con SAFFIRE-V-2: tejido 41 × 50 cm en proporción, campo de oxígeno que se vacía y se reescribe, y «Restaurar» (`evidencias/navegador-v2-revision.txt`).

**Revisión humana.** Pendiente: el PR queda para Paula, sin merge del agente.

**Límite (PENDIENTE).** Los mismos que en los pendientes 6 y 7 para Docker. Además, falta escuchar la voz real de Pyro, y el inicio de sesión con Google no se probó con un ID de cliente real.

### v2 · RF-30: laboratorio 3D completo y llama en volumen (2026-12-03, rama `feat/producto-v2`)

**Instrucción recibida.** Sebastián, con una captura del laboratorio 3D: «la simulación 3D está terrible», debe ser un laboratorio completo y no un cubo vacío, con el fuego y todo «físicamente realista», en 3D y no como un PNG.

**Decisión sobre «físicamente realista».**
- Se mantiene el motor educativo como única fuente de la forma de la llama, porque PYROS no tiene un modelo de combustión validado. La vista sigue rotulada «Simulación física validada: no disponible».
- Lo realista se apoya en:
  - escala real (1 unidad = 10 cm);
  - datos publicados del catálogo (ley d² con la tasa de combustión de FLEX hasta el diámetro de extinción, y longitud de llama estable de Saffire);
  - la llama como volumen 3D animado paso a paso por el motor, en vez de una textura plana.
- Lo que el catálogo no reporta se declara SUPUESTO en la leyenda: el tamaño de la llama de la gota, el color según el combustible y la posición de la llama en el tejido.

**Qué hizo el agente.**
- Spec: RF-30 con su escenario «Ver la llama en volumen» y su fila de trazabilidad, antes del código.
- `lab3d.logic.ts` (TDD, 6 pruebas): ley d² y reloj de quema, tamaño publicado o SUPUESTO, caja del volumen alineada con la fuente del motor (`SOURCE_Y`, ahora exportada), paleta por combustible y equipo rotulado como esquema.
- `lab3d.scene.ts`:
  - módulo octogonal con racks, luces, pasamanos, escotillas y una ventana al exterior (la Tierra desde órbita, o el suelo de la Luna, Marte o la Tierra);
  - rack con banco extraíble;
  - para gota y mecha: cámara de combustión metálica con ventana, interior negro mate, agujas y fibra, encendedores de hilo caliente, cámara de vídeo, sensor de O₂, manómetro y cables;
  - para Saffire: túnel de flujo con ventilador que gira, tejido a escala real con su marco, zona quemada y anemómetro;
  - llama trazada por rayos sobre el campo del motor: revolución para gota y mecha, extrusión a lo ancho para el tejido;
  - luz puntual de la llama.
- `Scene3D.tsx`:
  - render bajo demanda: solo cuando la cámara se mueve o el motor avanza un paso de 1/12 s;
  - vistas Muestra, Cámara y Laboratorio, botón Pausar/Reanudar e indicador de tiempo y diámetro;
  - con «reducir movimiento», empieza en pausa;
  - modo de bajo coste con renderizador por software (sin entorno ni sombras y menos pasos).
- `fabricPlane` pasa a escala real (TDD: `tdd-escena3d-escala-rojo/verde.txt`).

**Comprobaciones (ejecución automatizada).**
- Lint y tipos limpios.
- `npm run test:coverage`: 167/167; 98,93 % de líneas y 90,61 % de ramas.
- E2E completo (escritorio y tablet): 32/32 en 4,5 min; RF-25 y RF-30 repetidos tras el último ajuste: 6/6 (`evidencias/laboratorio3d-completo.txt`).

**Inspección del agente en el navegador** (capturas `evidencias/laboratorio3d-*.png`):
- FLEX-005 en órbita: la gota se consume de 1,92 a 0,81 mm y la llama azul y esférica rodea la gota.
- En la Luna, la misma llama se alarga hacia arriba por la flotación del motor.
- SAFFIRE-V-2: banda amarilla y naranja a lo ancho del tejido, aguas abajo de la zona quemada.

**Límite.**
- Es un modelo educativo, no una simulación validada.
- La geometría del equipo es esquemática: las fuentes no describen el hardware de FLEX ni de Saffire.
- Con la ley d² y la tasa publicada, FLEX-006 dura 8,06 s, frente a los 9,6 s del catálogo. La leyenda muestra ambos valores y no los ajusta.
- El fragmento diferido de `Scene3D` pasa de 569 a unos 624 kB, por el entorno `RoomEnvironment` y el código de la escena.

### v2 · RF-31: HUD dentro del laboratorio y vista desde la cámara de vídeo (2026-12-03, rama `feat/producto-v2`)

**Instrucción recibida.** Sebastián: «el botón de la cámara no me pone en la vista de la cámara»; además, los datos manipulables deben estar dentro del laboratorio, como el HUD de un videojuego.

**Diagnóstico.** El botón «Cámara» encuadraba la cámara de combustión: en español «cámara» nombra el recipiente y el aparato de vídeo. La cámara de vídeo dibujada, además, estaba detrás de la tapa del recipiente y no veía la muestra.

**Qué hizo el agente.**
- Spec: RF-31, el escenario «Manejar el laboratorio desde el HUD» y su fila de trazabilidad, antes del código.
- `lab3d.logic.ts` (TDD; rojo en `evidencias/tdd-hud-camara-rojo.txt`, verde en `tdd-hud-camara-verde.txt`):
  - `VESSEL`, `flowDuct` y `flameAnchorX` sacan de la escena la geometría que necesitan las pruebas;
  - `videoCamera` coloca la cámara fuera del recipiente, frente a la ventana, apuntando a la muestra; en Saffire, al costado del túnel;
  - `labViews` da cuatro vistas con nombre inequívoco: Muestra, Cámara de combustión o Túnel de flujo, Cámara de vídeo y Laboratorio;
  - la vista «Cámara de vídeo» nace medio decímetro delante del objetivo, con su campo de visión (10° para la gota de 2 mm);
  - las pruebas comprueban que la cámara no tapa la vista del recipiente;
  - `videoExposure` baja la exposición ante la llama con hollín (SUPUESTO). Esta prueba se escribió junto con el código, sin rojo previo.
- `lab3d.scene.ts`:
  - la cámara de vídeo usa esas posiciones, con poste anclado al banco, piloto de grabación y cable al rack;
  - `setState` cambia oxígeno, presión, flujo y gravedad sin reconstruir el laboratorio: solo se recalculan la llama y los vectores.
- `Scene3D.tsx` y `console.css`:
  - HUD superpuesto con cuatro grupos accesibles:
    - Misión: partir de y entorno;
    - Parámetros: deslizador, valor exacto, lectura, origen y Restaurar;
    - Telemetría: gravedad, flujo, tiempo y diámetro;
    - Vista: vistas con `aria-pressed` y Pausar;
  - el centro queda libre y el visor de la cámara de vídeo muestra las esquinas del encuadre;
  - bajo 760 px de ancho, o sin WebGL, los mismos paneles bajan bajo la escena;
  - todo con tokens: se añaden `--flow` y `--screen-panel`, y la auditoría de contraste suma 6 pares del HUD (86 pares, 0 por debajo).

**Comprobaciones (ejecución automatizada).**
- Lint y tipos limpios.
- `npm run test:coverage`: 169/169; 98,95 % de líneas y 90,54 % de ramas (`evidencias/hud-laboratorio3d-cobertura.txt`).
- E2E completo (escritorio y tablet) con la nueva prueba RF-31 y RF-25 adaptada: 34/34 en 4,8 min (`evidencias/hud-laboratorio3d-e2e.txt`).

**Inspección del agente en el navegador** (capturas `evidencias/hud-laboratorio3d-*.png`, Chromium con SwiftShader a 1440 × 900 y a 700 px):
- FLEX-005: la vista de vídeo enmarca la gota, la llama azul, la fibra y los encendedores a través de la ventana.
- SAFFIRE-V-2: la cámara filma la llama en oblicuo desde el costado del túnel.
- En ancho estrecho, los paneles quedan bajo la escena.

**Límite.**
- La posición de la cámara y la exposición son esquemáticas.
- En Saffire, vista casi de canto, la llama sigue cerca de saturar, porque la emisión se integra a lo ancho de los 41 cm del tejido.
- La burbuja de Pyro puede cubrir la esquina inferior derecha de la escena; por eso el panel Vista va al centro.

### v2 · RNF-12: diseño responsive y sensación nativa (2026-12-03, rama `feat/producto-v2`)

**Instrucción recibida.** Sebastián: usar las skills de Emil, taste e impeccable para mejorar el diseño de toda la página y asegurar que sea responsive en cualquier pantalla.

**Skills y alcance.**
- impeccable (`polish` y `adapt`, modo Operate): refinamiento que conserva la identidad de instrumento científico, el fondo grafito, los tokens y el contraste AA. No es un rediseño. Se conservan los rótulos en mayúsculas y las barras laterales de color por canal.
- emil (`mobile-native`, `animate`): sin resaltado gris al tocar, `text-size-adjust`, hover solo con puntero fino, respuesta al pulsar con `:active` (escala 0,97, 120 ms, ease-out, sin transformación con movimiento reducido), campos de 16 px en pantalla táctil, `viewport-fit=cover` y márgenes `env(safe-area-inset-*)`, `user-select: none` solo en controles.
- taste: su flujo y su puerta de cierre están pensados para páginas de marketing; aquí solo se aplicaron sus reglas generales (sin desbordamiento horizontal, objetivos táctiles, foco visible).

**Diagnóstico** (auditoría con Playwright de 7 módulos, laboratorio 3D y modo jurado, de 320 a 2560 px):
- a 320 y 390 px, Cuaderno y Preferencias se solapaban en la cabecera;
- a 1440 px, «Cuenta» quedaba oculto tras el borde de la navegación, sin indicio de que había más módulos;
- en táctil: selectores de 28 px, botones de evidencia de 15 × 19 px, filas del ranking de 37 px y selectores de entorno con letra menor de 16 px (el navegador acerca la página al enfocarlos);
- títulos de panel con tamaños distintos, relleno doble en varios paneles, IDs del explorador partidos y la tabla de parámetros del laboratorio 3D más ancha que el teléfono.

**Qué hizo el agente.**
- Spec: RNF-12, el escenario «Usar PYROS en cualquier pantalla» y su fila de trazabilidad, antes del código.
- TDD: `test/e2e/responsive.spec.ts` recorre 320, 390, 768, 1024, 1280, 1440 y 2560 px (táctil por debajo de 1024) y mide desbordamiento, solapes de cabecera, módulos ocultos, módulo activo a la vista y controles táctiles de 44 px en todos los módulos y en el laboratorio 3D. Rojo en `evidencias/tdd-responsive-rojo.txt`, verde en `tdd-responsive-verde.txt`.
- `App.tsx`: `useNavOverflow` marca con `data-more` si la navegación tiene más módulos a un lado y centra el módulo activo al cambiar. En teléfonos estrechos, la tarjeta del registro dice «Registro» junto a su letra, sin repetirla.
- `console.css` y `simulation.css`:
  - cabecera en rejilla en teléfono; separaciones con `clamp()` en escritorio; los siete módulos caben desde 1280 px y por debajo la navegación se desplaza con desvanecido en el borde y `scroll-snap`;
  - «Cuaderno» muestra solo el icono por debajo de 1280 px, con nombre accesible y `title`;
  - títulos de panel unificados (24 px, fuente de display), sin relleno doble, lista de corridas en rejilla con ID en una línea, ranking fijo al desplazar en escritorio, desglose del laboratorio 3D apilado en teléfono;
  - con puntero grueso, mínimo de 44 × 44 px en botones, selectores, deslizadores, casillas, resúmenes y referencias de evidencia, y campos de 16 px.
- `index.html`: `viewport-fit=cover`. No se desactiva el zoom.

**Comprobaciones (ejecución automatizada).**
- Lint y tipos limpios; `npm run test:coverage`: 169/169; auditoría de contraste: 86 pares, 0 por debajo de su mínimo; build correcto.
- E2E completo (escritorio y tablet, con RNF-12): 35/35 en 3,1 min; RNF-12 se omite en el proyecto tablet porque crea sus propios contextos (`evidencias/responsive-e2e.txt`).
- Auditoría final con Playwright a 320, 390, 768, 1280 y 2560 px: desbordamiento 0 en los 7 módulos, el laboratorio 3D y el modo jurado.

**Inspección del agente** (capturas de Chromium en `evidencias/responsive-*.png`): sin desplazamiento horizontal en ningún ancho; cabecera sin solapes; cámaras lado a lado a 768 px; «A Registro» en una línea a 320 px (antes y después en `responsive-320-comparador-antes.png` y `responsive-320-comparador.png`).

**Seguimiento (2026-12-04).** La CI del PR pasó («verificar»). Quedaba abierto que los enlaces de la tabla de Datos PSI medían 43 × 19 px en táctil.
- TDD: la prueba RNF-12 mide también los enlaces de tablas (`table a[href]`), que no están en texto corrido. Al principio siguió en verde: `go` medía antes de que llegara el fragmento diferido de Datos PSI (caso 54). Ahora espera a la red y a que desaparezca el «Cargando…». Rojo con 32 enlaces por debajo de 44 px (`evidencias/tdd-responsive-enlaces-rojo.txt`); verde tras el arreglo (`tdd-responsive-enlaces-verde.txt`).
- `console.css`: con puntero grueso, los enlaces de tabla miden al menos 44 × 44 px; «fuente ↗» del explorador sigue en su propia línea. Captura: `evidencias/responsive-390-datos-psi.png`.
- Lint y tipos limpios, 169/169, contraste 86 pares sin fallos; E2E completo: 35/35 en 7,1 min, con RNF-12 omitida en tablet (`evidencias/responsive-e2e.txt`). La prueba RNF-12 tarda 44 s en lugar de 19 s por las esperas de carga.

**Límite.**
- No se probó en un dispositivo físico. La emulación táctil de Chromium no reproduce el hover pegado, el zoom de iOS, las áreas seguras ni el teclado en pantalla; hay que confirmarlo en un teléfono real.
- La matriz experimental se desplaza dentro de su caja a 320 px; la página no.
- El botón flotante de Pyro puede cubrir la esquina de una tarjeta en teléfono.

---

### v2 · RF-32 a RF-36: Centro de inteligencia SI (2026-12-07, rama `feat/centro-si`, apilada sobre `feat/producto-v2`)

**Instrucción recibida.** Sebastián, con un prompt de fase: añadir el módulo «Centro de inteligencia SI». Es un panel interactivo que reutiliza el código v2 y coordina la selección de evidencia con gráficas, tabla, ensayos comparables, clasificaciones, interpretación SI y escena 3D. «SI» es el término de NASA Space Apps para IA. No significa superinteligencia ni entrenar un modelo propio. Condiciones del prompt:
- filtros solo donde haya datos;
- ninguna serie o cobertura inventada;
- similitud y riesgo nunca confundidos;
- sin IA comercial de pago;
- sin despliegue;
- PR sin fusionar.

**Diagnóstico previo** (lectura del código):
- `data/psi/manifest.json` tiene `files: []`: no hay tablas PSI ingeridas.
- El catálogo tiene 6 corridas con valores escalares publicados y fuente NTRS, sin series temporales.
- El inventario tiene 12 programas y 19 investigaciones, solo con metadatos.
- Por tanto, las gráficas solo pueden mostrar valores del catálogo y el cálculo de la ley d². Las tablas PSI se dibujan cuando existan.

**Skills.** Las tres skills estaban instaladas.
- impeccable: refinamiento en modo Operate con los tokens existentes.
- emil: objetivos táctiles de 44 px, sin animaciones nuevas en el panel.
- taste: solo sus reglas generales, porque su flujo es de páginas de marketing.

**Qué hizo el agente.**
- Spec antes del código: RF-32 a RF-36 con su trazabilidad, cinco escenarios BDD, y RNF-12 pasa a «ocho módulos».
- TDD: `test/frontend/centro.test.ts` (10 pruebas). Rojo en `evidencias/tdd-centro-rojo.txt`, verde en `tdd-centro-verde.txt`.
- `src/data/centro.ts`, lógica pura que reutiliza `filterRuns`, `compareRuns`, `rankRuns`, `estimateRisk`, la cobertura PSI e `ingestFile`:
  - facetas con datos y el entorno como dato fijo;
  - estado PSI por programa con enlace al repositorio;
  - variables graficables, dispersión con faltantes listados y normalización de presión a kPa;
  - curvas d² con la duración calculada frente a la publicada;
  - series de tablas ingeridas;
  - ensayos comparables con tolerancias SUPUESTO visibles;
  - tres clasificaciones separadas;
  - resumen con referencias y pregunta sugerida.
- Reutilización:
  - `ScientistConversation` se extrae de `ScientistChat` para usar la misma conversación verificada (abstención, memoria y verificación);
  - `Lab3D` acepta la corrida inicial y un título propio (`useId` en lugar de un ID fijo).
- Interfaz:
  - `CentroView.tsx` (diferido, unos 41 kB), `useCentro.ts` y `Charts.tsx` (SVG con ejes y unidades, marcas distintas por serie y tabla de datos como alternativa accesible);
  - estilos solo con tokens en `console.css`;
  - nueva entrada de navegación y consejo de Pyro.
- E2E: `test/e2e/centro.spec.ts` (4 pruebas) y el módulo nuevo en la prueba RNF-12.

**Fuentes y cálculos de la SI.**
- Valores: los del catálogo con su `sourceId` (NTRS).
- Ley d²: t = (d₀² − d_ext²)/K con K publicado.
  - FLEX-005: 6,313 s calculados frente a 6,34 s publicados (−0,42 %).
  - FLEX-006: 8,06 s frente a 9,6 s (−16,04 %).
  - La diferencia se muestra sin atribuirle causa.
- Ensayos comparables: |ΔO₂| ≤ 1 punto porcentual, |Δp| ≤ 5 kPa, |Δflujo| ≤ 0,05 m/s, mismo tipo y material, y misma geometría cuando está publicada. Son tolerancias educativas SUPUESTO.
- Clasificaciones:
  - la similitud usa el ranking de RF-12;
  - la cobertura cuenta los campos publicados de cada corrida;
  - el riesgo aparece «no disponible» porque no hay datos de riesgo.
- Recomendación: la de RF-23, con sus umbrales, sin certificación.

**Comprobaciones (ejecución automatizada).**
- Lint y tipos limpios.
- `npm run test:coverage`: 179/179 (`evidencias/centro-cobertura.txt`); `src/data/centro.ts` con 100 % de líneas y 85,07 % de ramas.
- Contraste: 86 pares sin fallos.
- Build correcto.
- E2E completo (escritorio y tablet): 42/42 en 6,9 min, con 2 omitidas a propósito en tablet: RNF-12, que crea sus propios contextos, y RF-36, con dos escenas 3D por software (`evidencias/centro-e2e.txt`). La primera ejecución dio 7/8 en el Centro SI (`centro-e2e-primera.txt`, casos 55 y 56).
- Las tres preguntas sugeridas pasaron por `answerQuestion` en modo evidencia: respuesta con evidencia RES/LIM.
- Con el servidor local en 8787 sin modelo, la conversación devolvió «Respuesta verificada». Esto no está cubierto por E2E.

**Inspección del agente.** Capturas de Chromium a 1440, 1024 y 390 px (`evidencias/centro-*.png`). Primera versión con gráficas demasiado grandes y rótulos cortados (caso 57), y paneles sin relleno: corregidos.

**Límite.**
- No hay series PSI: el dibujo de tablas ingeridas solo se probó con un CSV de prueba, no en el navegador.
- Descargar tablas PSI exige permiso del equipo.
- No hay datos de riesgo.
- El modelo no está validado y las recomendaciones no son certificación.
- La vista 3D lado a lado duplica el coste de dibujo; es opcional y diferida.
- No se probó en un dispositivo físico.

## v2 · Entrega final: pendientes, inicio «Órbita» e integración (7 de diciembre de 2026)

**Instrucción recibida.** Sebastián entregó un prompt de cierre: dejar PYROS terminado y entregado el mismo día, con el diseño «Órbita» en la página principal. Autorizó al agente a revisar y fusionar PR en `main`, reapuntar PR apilados, cambiar la rama por defecto, borrar ramas fusionadas y publicar el release, con todo registrado como trabajo del agente y sin aprobaciones a nombre del equipo. Hitos: 15:30 rama verde y pendientes, 19:00 inicio integrado, 21:00 `main` y release v2.0.

**Herramientas.** Claude Code (Opus) en un worktree; skills impeccable (piso de calidad), emil (movimiento y sensación nativa) y taste (solo reglas generales: su flujo es de webs de marketing); navegador integrado y Playwright para capturas; `gh` para PR y release.

**Pendientes priorizados al empezar.**
- P0 (impiden entregar): verificación completa en verde; Órbita integrado o entregado aparte; PR #18 y #19 fusionados; release con ZIP.
- P1 (rúbrica): gráficas PSI con datos reales o límite documentado; prueba automática de la voz de Pyro; Google sin `GOOGLE_CLIENT_ID`; README, defensa, entrega y retrospectiva de v2.
- P2 (mejora): Docker verificado; prueba en dispositivo físico; las otras 17 tablas PSI.

**Qué hizo el agente.**
- Verificación base con salidas en `evidencias/final-*.txt`: `npm ci`, lint, cobertura, build, instalación de Chromium, E2E, hook, cliente MCP y paquete. Docker no se pudo comprobar (daemon con error 500).
- PSI-69: transcribió la tabla experimental desde la página pública de PSI (sin la API interna), verificó el SHA-256 en el navegador y en el archivo, la ingirió con el pipeline existente y el Centro SI la grafica sin servidor. Documentó lo que no se pudo convertir y la diferencia de tamaño con el original declarado.
- Voz de Pyro y Google sin client ID: pruebas E2E de caracterización (el comportamiento ya existía); la de la voz se validó con una mutación que la hace fallar (`evidencias/tdd-voz-pyro-mutacion.txt`).
- Inicio «Órbita» (rama `feat/home-orbita`):
  - spec RF-37 a RF-41 y cinco escenarios BDD antes del código; boceto del equipo guardado en `docs/diseno/orbita-referencia.png`;
  - TDD de la lógica pura `inicio.logic.ts` (rutas por hash, tarjetas, previsualización, carrusel): rojo `tdd-inicio-rojo.txt`, verde `tdd-inicio-verde.txt`; y de la ayuda de Pyro en el inicio: rojo `tdd-pyro-inicio-rojo.txt`, verde `tdd-pyro-inicio-verde.txt`;
  - vista `InicioView.tsx`, hook `useCarousel.ts`, marca compartida `Brand.tsx` e iconos extraídos a `Icon.tsx`; rutas por hash en `App.tsx` con `pushState` y `popstate`;
  - el Explorador, el Centro SI y Datos PSI aceptan un programa inicial (`#explorar/FLEX`, `#centro/FLEX`, `#datos/ACME`);
  - `PROGRAM_IDS` pasa a `src/data/psi/programs.ts` para que las rutas no carguen Zod en el fragmento inicial;
  - E2E `test/e2e/inicio.spec.ts` (10 casos por proyecto) y RNF-12 ampliado con el inicio de 320 a 2560 px; las pruebas que suponían que «/» era el Comparador abren ahora `/#comparador`.
- Documentación: README v2 con capturas del inicio, `docs/release-v2.md`, `docs/entrega.md` con la tabla de la rúbrica, `docs/defensa.md` (empieza por el carrusel y conserva el recorrido v1.0 como plan B), retrospectiva, arquitectura, DESIGN.md y AGENTS.md con la autorización. Se quitó la frase que llamaba privado al repositorio.
- Paquete: `demo:pack` toma la versión de `package.json` (2.0.0) y genera `build/pyros-v2.0/`; la CI sube ese artefacto.

**Decisiones.**
- Pyro no abre su burbuja solo en el inicio (`auto: false`): fija abajo a la derecha taparía tarjetas y controles en móvil. Se abre al pulsarlo y se cierra cuando el carrusel aparece o se usa.
- Solo el foco de teclado detiene el carrusel: tras cerrar el detalle con el ratón, el foco vuelve a la tarjeta y el carrusel sigue; con teclado espera a que el foco salga.
- Los clones del bucle son `aria-hidden` e `inert`; como `inert` impide hacer clic, un clic sobre un clon llega a la pista y selecciona el original.
- El logotipo animado es una petición expresa del equipo; se limita al inicio, usa `transform` y `opacity` y queda quieto con movimiento reducido.

**Comprobaciones (ejecución automatizada).**
- `npm run lint` limpio (`evidencias/orbita-lint.txt`); `tsc` sin errores; build correcto.
- `npm run test:coverage`: 186/186, 99,02 % de líneas y 90,15 % de ramas; `inicio.logic.ts` al 100 % de líneas (`evidencias/orbita-cobertura.txt`).
- E2E completo en escritorio y tableta: 67 pasadas y 3 omitidas a propósito en tableta, en 17,5 min (`evidencias/orbita-e2e.txt`).

**Inspección del agente.** Capturas de Chromium en escritorio, tableta, móvil, detalle, previsualización y tema oscuro (`evidencias/orbita-*.png`, regenerables con `node scripts/capturas-inicio.mjs`). La primera versión del gráfico de barras del bloque Centro SI tenía texto de unos 7 px (caso 64); se corrigió a 11,2 px medidos.

**Revisión humana.** Pendiente: la revisión cruzada de Paula y Sebastián no la sustituye el agente.

**Revisión e integración en GitHub (trabajo del agente).** Cada revisión se publicó como comentario del agente en su PR. Ninguna figura como aprobación de Paula ni de Sebastián.
- PR #19: su CI en Linux fallaba en RNF-12. A 1280 px, «Cuenta» quedaba fuera de la navegación, porque con Liberation Sans faltaban 26 px. El agente midió el ancho con métricas de Arial y DejaVu, y desde 1440 px el texto de «Cuaderno» pasa a ser solo icono (5e571a7, `evidencias/ci-nav-1280-rojo.txt`).
- PR #18: la revisión del servicio encontró que, detrás del proxy inverso que exige la guía de despliegue, la cuota anónima y el límite de tasa se contaban por la IP del proxy. Todos los visitantes compartían el mismo cupo. Se corrigió con TDD, de rojo (`tdd-proxy-rojo.txt`) a verde (`tdd-proxy-verde.txt`), mediante `TRUST_PROXY` y la última IP de `X-Forwarded-For` (896a9c0 y 230753a). En la misma pasada, una ruta mal codificada pasó a responder 400 en vez de 500, y las rutas desconocidas comparten ahora una sola métrica.
- PR #20: `psiUrl` estaba definida tres veces. Queda una sola en `src/data/psi/programs.ts` (b6b5679).
- Orden de integración:
  1. #18 → `main`, con la CI en verde;
  2. #19 reapuntado a `main` y fusionado;
  3. #20 reapuntado a `main`.
  Las correcciones se propagaron con merges, sin force push. Los conflictos en `spec/spec.md` solo eran filas contiguas y se conservaron las dos versiones.
- Los pendientes documentados en cada revisión no bloquean la entrega:
  - parámetro `catalog` sin uso;
  - `estimateRisk` importado desde `src/server`;
  - tablas PSI leídas sin esquema en `main.ts`;
  - carrusel que sigue avanzando fuera de la vista;
  - contadores del límite de tasa que se vacían por encima de 10 000 claves.

**Release y verificación desde un clon limpio (ejecución automatizada, 7 de diciembre de 2026).**
- Release [`v2.0`](https://github.com/paugallardo-collab/PYROS/releases/tag/v2.0) publicado sobre `main` (d7be75b). Adjunta `pyros-v2.0.zip`: 2 375 111 bytes, SHA-256 `4eb76eb2605bee26697f82f640ae358ae6ffbb0588131f8ab99618cf8d5afc57`, generado con `npm run build` y `npm run demo:pack`.
- Se borraron las 19 ramas remotas ya fusionadas en `main`; antes de borrar cada una se comprobó que era ancestro de `main`. Se conserva `ci/entrega-hackaton` porque sigue siendo la rama por defecto.
- **No se pudo cambiar la rama por defecto a `main`.** La cuenta del agente tiene permiso de escritura, no de administración, y la API respondió 404. Lo tiene que hacer Paula, la propietaria, en Settings → General → Default branch. Después se puede borrar `ci/entrega-hackaton`, que ya está fusionada.
- Clon nuevo de `main` en una carpeta temporal, siguiendo el README al pie de la letra:
  - `npm ci`: correcto;
  - `npm run lint`: limpio;
  - `npm test`: 188/188;
  - `npm run build`: correcto;
  - `node scripts/servir.mjs`: sirve en `127.0.0.1:4173`.
- Recorrido de la defensa con Playwright sobre ese clon, a 1440 × 900. Los seis pasos se completaron:
  1. el carrusel avanza solo;
  2. al pasar el puntero se abre la previsualización de FLEX;
  3. el detalle de FLEX enlaza a PSI-69 y al DOI;
  4. Modo jurado: se predice, se revela y se pausa (`#jurado`);
  5. **Abrir el laboratorio 3D** lleva a `#laboratorio-3d` y la escena pasa de órbita a Luna (gravedad 1,6 m/s², «Escenario exploratorio»);
  6. AI Scientist responde «¿Qué presión se registró?» con 760 mmHg citado.
- Único error de consola: el 404 de `/api/config`, que es la sonda que detecta que no hay servidor v2 (comportamiento previsto y probado).
- El primer intento del paso 5 falló por un selector del script del agente: el entorno se elige en un `<select>`, no con un botón. No era un defecto de la app.

**Límites.** Solo PSI-69 está ingerida; Google necesita `GOOGLE_CLIENT_ID` en producción; Docker sin verificar; tableta y móvil solo emulados; sin lector de pantalla real.

## v2 · Ingesta de las tablas experimentales originales de PSI (7 de diciembre de 2026, rama `feat/psi-tablas`)

**Instrucción recibida.** Sebastián descargó las tablas experimentales de PSI en `Downloads/PSI-tablas` y pidió:
- copiarlas a `data/psi/raw/` (sin subirlas a Git) y ejecutar `npm run psi:ingest`;
- tratar el carácter 0x96 de PSI-69, que está en Windows-1252, como «sin dato»;
- revisar el inventario de PSI-159 (333 filas frente a 1016 declaradas), sabiendo que el conteo del inventario incluye la cabecera;
- hacer commit de `data/psi/manifest.json` y `data/psi/tablas/`;
- comprobar que Datos PSI y el carrusel muestran esos programas como «Integrado».

**Qué hizo el agente.**
- Perfiló los 20 CSV antes de ingerir: codificación, BOM, registros con un lector CSV real y celdas no numéricas.
- Encontró tres defectos del pipeline:
  - solo decodificaba UTF-8;
  - contaba como datos las filas que solo tienen comas;
  - comparaba las filas declaradas sin descontar la cabecera.
- Registró los criterios en RF-18 y RF-39 y el escenario «Ingerir las tablas originales de PSI». Escribió cinco pruebas en rojo (`evidencias/tdd-psi-tablas-rojo.txt`) y las corrigió:
  - `decodeText`: UTF-8 o Windows-1252, y la transformación queda registrada;
  - «–» → `null`;
  - las filas vacías se omiten y se cuentan;
  - la comparación descuenta la cabecera;
  - la cobertura suma las filas de todas las tablas de una investigación;
  - la tarjeta del carrusel muestra «Integrado · tabla PSI · N filas».
- `npm run psi:ingest`:
  - 20 archivos y 18 investigaciones con tabla, 1 983 filas de datos (`evidencias/psi-ingesta.txt`);
  - PSI-69 ya es el original: 24 776 B y sha256 `37c88ce8…`, en lugar de la transcripción de 24 584 B.
- Actualizó las pruebas que describían el estado anterior. Lo nuevo que comprueban:
  - cobertura: hay 18 tablas integradas;
  - PSI-69 tiene 274 filas de datos;
  - ACME y SAFFIRE tienen gráfica PSI;
  - la tarjeta de ACME muestra «742 filas».

**Decisiones.**
- **«Integrado» se aplica a la tabla, no al programa.** RF-17 exige que un programa solo sea «integrado» si lo están todos sus archivos. Los volúmenes completos (de GB a TB) siguen pendientes, así que los 12 programas quedan «parcial»: 0 de 12 integrados. La tabla de cada investigación sí figura «Integrado» en Datos PSI, y la tarjeta del carrusel dice «Integrado · tabla PSI · N filas». Así el texto no promete más de lo que hay.
- **PSI-159: el inventario conserva 1016.** Es el valor que declara PSI. La revisión mostró de dónde sale: el CSV de llama inversa tiene 154 registros, 861 filas con solo comas y la cabecera. La tabla de llama normal (179) no entra en esa cifra. Queda documentado en `docs/inventario-datos.md` y anotado en el manifiesto.
- **PSI-10.** Sus 208 filas declaradas corresponden a la tabla de llama normal. La tabla de llama inversa queda con su diferencia anotada.
- **Solo «–» se trata como dato ausente.** Es la marca documentada de PSI-69. Otras tablas usan «n/a», «-» o «~ 0»: se conservan como texto y se anotan, porque convertirlas sería interpretar.

**Comprobaciones (ejecución automatizada).**
- Lint limpio.
- `npm run test:coverage`: todas las pruebas pasan; 99,03 % de líneas y 90,22 % de ramas.
- `npm run build`: correcto. El fragmento diferido del Centro SI pasa a 296 kB (75 kB con gzip) porque incluye las 20 tablas; el fragmento inicial no cambia.
- E2E de inicio y Centro SI en escritorio: 14/14 (`evidencias/psi-e2e.txt`).

**Inspección del agente.** Se revisaron con Chromium el carrusel (ACME, 742 filas; DAFT, 2 filas) y Datos PSI (tablas «Integrado», programas «Parcial»).

**Errores detectados.** La primera versión de `docs/inventario-datos.md` decía 2 694 filas de datos. El total real del manifiesto es 1 983, y se corrigió antes del commit (caso 68).

**Revisión e integración (trabajo del agente).** El agente abrió el [PR #22](https://github.com/paugallardo-collab/PYROS/pull/22), publicó su revisión como comentario propio (no es una aprobación de Paula ni de Sebastián) y lo fusionó en `main` (d843381) con la CI en verde (run 47948716709), según la autorización de entrega. Pendientes que anotó la revisión: otras marcas de ausencia («n/a», «-»), carga diferida de las tablas por archivo y validación con Zod de `data/psi/tablas/*.json` en el servidor. La revisión cruzada humana sigue a cargo del equipo.

---

## Casos en que el agente se equivocó o propuso algo riesgoso

| # | Fase | Qué pasó | Cómo se detectó | Corrección |
|---|---|---|---|---|
| 1 | 0 | Por defecto, el agente firmó el commit `e21883f` con `Co-Authored-By: Claude`. El equipo quiere que solo figuren sus integrantes, porque la nota individual se mide por el historial de Git. Además, el agente reescribió el commit (`5386f53`, con `push --force-with-lease`) **después** de que el PR #1 ya se había unido con la versión original, así que `main` conserva el trailer en `e21883f`. | Lo señaló Sebastián. En la Fase 1, `git log origin/main` mostró que el merge usó `e21883f`. | Se añadió a `AGENTS.md` la regla de no poner trailers de IA. El historial de `main` **no** se reescribe, porque exigiría un force-push a la rama protegida; se deja documentado aquí. Lección: comprobar el estado del PR antes de reescribir una rama publicada. |
| 2 | 1 | Al crear la rama con `git switch -c chore/repo-governance origin/main`, Git dejó configurado `origin/main` como upstream. Un `git push` sin argumentos habría intentado empujar a `main`. | El agente lo vio en la salida ("set up to track 'origin/main'"). | `git branch --unset-upstream`; la rama se publicará con `git push -u origin chore/repo-governance`. Lección: usar `--no-track` al ramificar desde una rama remota. |
| 3 | AI Scientist | «¿Si subo la presión arderá más tiempo?» y «¿A qué presión estallaría un tanque?» devolvían citas de presión de la cámara. Esos registros solo informan de condiciones ya observadas. | Las dos consultas dieron una respuesta respaldada en apariencia durante las pruebas de recuperación. | Se acotaron las preguntas a intenciones descriptivas y a las variables del par seleccionado. Ambas consultas reciben «no hay evidencia suficiente». [Regresión de consultas](../test/frontend/research.test.ts) |
| 4 | Comparación | Si una magnitud coincidía en dos estudios, la respuesta podía presentar como equivalentes un tejido y una gota estudiados con aparatos distintos. | Un caso sintético con presión igual y métodos y materiales diferentes exigió identificar esa limitación y falló. | La explicación examina plataforma, tipo y material. El caso quedó incluido entre las pruebas de interpretación. [Regresión de comparabilidad](../test/frontend/research.test.ts) |
| 5 | Motor | La primera malla recortaba la parte alta de la llama terrestre. Una prueba que solo comprobaba qué llama era más alta seguía pasando. | Al inspeccionar el campo, la emisión en el borde superior llegó a 255 frente a un umbral de medida de 110. | Se amplió el margen por encima del emisor. En el paso 60 el borde quedó en 4 y una prueba verifica que las cuatro máscaras nominales caben dentro del sensor. [Resultados y método](investigacion.md) · [Prueba del motor](../test/sim-engine/model.test.ts) |
| 6 | Evidencia sin conexión | El primer E2E esperaba un PDF al pulsar «Ver página local». El vínculo abría una ficha HTML de consulta. | La respuesta HTTP de la ficha FLEX tenía tipo `text/html`, distinto del que exigía la prueba. | El E2E comprueba el tipo real y busca el ID de corrida en el texto de la ficha. La ficha enlaza a dos páginas originales de NASA empaquetadas como PDF. [Prueba del recorrido](../test/e2e/laboratorio.spec.ts) · [Ficha local](../public/evidence/flex.html) · [PDF original](../public/evidence/flex-tabla-ix.pdf) |
| 7 | C2 · Motor | Las pruebas nuevas de altura por gravedad y de simetría pasaron desde el primer intento. Presentarlas como «TDD en rojo» habría sido falso: son pruebas de caracterización del comportamiento existente. Además, el primer intento de guardar la salida en rojo escribió en `/tmp`, que no existe en Git Bash de Windows, y produjo un archivo vacío. | La salida en rojo mostró ✔ en esas dos pruebas; el `grep` sobre el archivo de `/tmp` no devolvió nada. | Solo las tres pruebas de oxígeno cuentan como rojo→verde. Las otras se documentan como caracterización. La salida se guardó en el scratchpad de la sesión y luego en `evidencias/tdd-oxigeno-rojo.txt`. |
| 8 | C1 · Refactor | Para reescribir `SimulationLab.tsx`, el agente lanzó un comando que mezclaba un heredoc de Python con un `node -e`. Bash avisó «here-document … delimited by end-of-file» y el agente creyó que no se había ejecutado. Repitió la reescritura con otro script, que abortó porque el archivo ya estaba cambiado. | El guardián del segundo script falló («Corte inesperado») y `git diff --stat` mostró el cambio ya aplicado. | Se inspeccionó el archivo resultante, se verificó que no quedaban `useState` ni setters antiguos y se pasaron `tsc`, las pruebas y el E2E. Lección: no encadenar intérpretes con heredocs ambiguos y comprobar siempre `git diff` tras un comando con avisos. |
| 9 | C5 · CI | El agente añadió a la CI un paso que repetía las pruebas de los hooks, que ya corren dentro de `npm run test:coverage`. Además, la prueba «fuera del proyecto» usaba la ruta `C:/otro/proyecto/x.ts`, que en Linux (el sistema de la CI) no es absoluta: se habría resuelto dentro del repositorio y ESLint habría fallado al no encontrar el archivo. | Al revisar `scripts/tests.mjs` (recoge todo `test/` salvo `e2e`) y pensar en qué hace `path.resolve` en Linux. | Se quitó el paso duplicado, la prueba usa `os.tmpdir()` y el hook ignora archivos inexistentes. Hay una prueba nueva para ese caso. |
| 10 | Fase 0 · fuentes | Al intentar verificar el título oficial, el subagente de WebFetch falló por un error de certificado TLS («unable to get local issuer certificate»). Una búsqueda web devolvió un post de LinkedIn que lo llamaba «AI-Powered». Aceptar esa fuente secundaria habría introducido un título incorrecto. | El fallo explícito del subagente y la discrepancia con el PDF del curso. | Se abrió la página oficial en el navegador integrado: el título es «SI-Powered». Solo se cita la página oficial. |
| 11 | Fase 2 · explorador | La primera versión de `filterRuns` rechazaba `±Infinity` con `Number.isFinite`. Con eso, un rango abierto por un lado («O₂ ≥ 22») habría mostrado «Rango inválido». Además, una prueba del agente esperaba `null` en la celda de flujo de FLEX, cuando el catálogo sí registra el campo como «no reportado» con su fuente. | Revisando el ViewModel antes de la UI (lo que pasaba de `±Infinity` como rango abierto) y por la salida real de la prueba (`actual: {… value: null …}`). | Prueba nueva en rojo, cambio a `Number.isNaN` y verde. La expectativa de la celda se corrigió a `value: null`, que es más fiel a la fuente. |
| 12 | Fase 2 · cuaderno | El agente escribió la implementación de `sessions.ts` en el mismo paso que su prueba. El rojo se obtuvo después, retirando el módulo temporalmente. Es un TDD más débil que escribir la prueba primero. | Revisión del orden de las llamadas al preparar la evidencia. | Se declara aquí. La evidencia `tdd-cuaderno-rojo.txt` corresponde a la ausencia del módulo, no a un comportamiento incorrecto. |
| 13 | Fase 3 · medición | La primera medición del render WebGL sincronizaba con `gl.finish()` y dio 0,025 ms por fotograma. Era imposible con GPU por software: Chromium no espera al proceso de GPU con `finish`. Presentarla habría sido un benchmark falso. | El valor era tres órdenes de magnitud menor que el de Canvas 2D sobre una imagen 16 veces menor, con SwiftShader. | Sincronización con `readPixels` (10,87 ms) y explicación en el script, el ADR 0005 y la auditoría. |
| 14 | Fase 5 · MCP | Al escribir la prueba del ranking por MCP, el agente dejó una aserción terminada en `|| true` que siempre pasaba. Era una prueba tautológica, justo lo que AGENTS.md prohíbe. | Revisión de la prueba antes de implementar. | Se eliminó la línea antes de escribir el código. Las demás aserciones comprueban valores concretos. |
| 15 | Fase 6 · seguridad | La primera prueba de *path traversal* usaba `fetch` con `%2e%2e`. `fetch` normaliza la ruta antes de enviarla, así que la prueba no atacaba nada. Después el agente esperaba un 403 donde el servidor responde un 404 seguro, porque `new URL()` normaliza `/../` dentro de la raíz. | Por el resultado real de la prueba (`actual: 404`). | Rutas enviadas sin normalizar con `http.request`. Se comprueba la propiedad que importa: nunca un 200 fuera de `dist/`. Una barra codificada sí da 403. |
| 16 | Fase 6 · README y umbral | El agente escribió en el README «el equipo no participó en el certamen», una afirmación sin verificar. Además, intentó demostrar el umbral de cobertura con un caso que no podía fallar (líneas al 100 % en `ollama.ts`). | Relectura del texto frente a la regla del prompt; el código de salida 0 en una prueba que debía fallar. | Se eliminó la frase. El umbral se comprobó con ramas (94,44 % < 100 % → código 1). |
| 17 | v2 · datos PSI | Supuso que PSI exigía registro y lo planteó como hecho en una pregunta al usuario. | Al navegar PSI se vio que es acceso abierto (CC0). | Se corrigió en el chat y en `docs/continuidad-v2.html`. |
| 18 | v2 · datos PSI | Dijo «20 investigaciones»; son 19. | El conteo del script. | Corregido. |
| 19 | v2 · ingesta | La herramienta de edición convirtió el escape `\uFEFF` en un BOM literal dentro de `ingest.ts`. | El hook pre-commit (ESLint `no-irregular-whitespace`) bloqueó el commit. | Se usó `charCodeAt(0) === 0xfeff`. |
| 20 | v2 · IA | La recuperación tomaba «FLEX-006» también como el programa FLEX (PSI-69), porque el guion contaba como separador. | 2 pruebas en rojo (actual: `['FLEX-006','PSI-69']`). | Se ajustó el límite de palabra. |
| 21 | v2 · servidor | Usó *parameter properties* de TypeScript, que `--experimental-strip-types` no admite. Las pruebas pasaban porque ninguna importaba `app.ts`. | El servidor falló al arrancar en la prueba de humo. | Campos explícitos en `app.ts`, `provider.ts` y `postgres.ts`. Lección: faltaban pruebas de la API (ya existen). |
| 22 | v2 · datos PSI | Intentó descargar con `curl` desde la API interna de PSI (`/geode-py/ws/`). | Bloqueado por el clasificador de permisos de Claude Code. | No se eludió; el equipo descarga los CSV a mano. |
| 23 | v2 · pendiente 1 | El documento de continuidad atribuía el fallo de «¿Cuánto duró FLEX-005?» al alias y al orden de evidencias. Con la pregunta literal, `retrieve` ya devolvía `burnTime`. Además, el agente lanzó un `cat > archivo` sin heredoc que se quedó esperando la entrada estándar hasta el tiempo límite. | Reproducción directa de `retrieve` y el tiempo límite del comando. | Se probaron paráfrasis («¿Cuánto tiempo duró la combustión…?» → `RES:`) y el envío en Latin-1, como hace `Invoke-RestMethod` de PowerShell 5.1 sin charset. Ambas fallaban; se corrigieron con sinónimos y `decodeBody`. Que la prueba de humo usara Latin-1 es una **hipótesis**: no queda registro de la herramienta usada. |
| 24 | v2 · servidor | `verifyGoogleIdToken` comprobaba la caducidad con el reloj real e ignoraba el reloj `now` inyectado en `createApp`, con el que se fija la caducidad de la sesión. | 7 pruebas de API en rojo (401 en lugar de 200) con un token válido para el reloj del servicio. | Se pasa `now()` como `currentDate` a `jwtVerify`. |
| 25 | v2 · almacén | `MemoryStore.saveItem` creaba un elemento nuevo si recibía un `id` inexistente; `PostgresStore` lanzaba «No encontrado». Como el tope de 500 solo se comprobaba sin `id`, en memoria se podía superar. | Prueba de API (201 en lugar de 404) y prueba de contrato (falla solo `MemoryStore`). | `MemoryStore` rechaza un `id` ajeno o inexistente, igual que PostgreSQL. |
| 26 | v2 · servidor | `itemSchema` aceptaba elementos sin `data` (`z.unknown()`); en PostgreSQL eso enviaba `NULL` a una columna `NOT NULL` y daba 500. | Revisión de `postgres.ts` al diseñar el contrato. Se comprobó con PGlite: `null value in column "data" … violates not-null constraint`. En la salida en rojo de la API falló antes la aserción del id inexistente, en la misma prueba. | `data: z.json()`; un elemento sin `data` recibe 400. |
| 27 | v2 · herramientas | El agente escribió archivos con barras invertidas mediante heredocs de Bash y Python: `\b` se convirtió en un carácter de retroceso dentro de `retrieve.ts`, la expresión `[/\\]` de `vite.config.ts` perdió una barra y un `sed` posterior las quitó todas. | Las pruebas de recuperación fallaron, y `git diff` mostró las expresiones regulares alteradas. | Se restauraron con la herramienta de edición. Regla adoptada: los archivos con barras invertidas solo se escriben con Edit o Write. |
| 28 | v2 · bitácora | El mismo problema metió un BOM literal en la fila 19 de esta bitácora, y llegó a publicarse. | Revisión del diff publicado. | Se corrigió en a6f567c con un script de Node que escribe el escape como texto. |
| 36 | v2 · bitácora | Al redactar el caso 28, la herramienta de edición volvió a convertir el escape de U+FEFF en un BOM literal, y llegó a publicarse en 82bdc2b. | Un `grep` del BOM después del commit. | Se sustituyó por el texto «U+FEFF» con un script que construye el carácter con `String.fromCharCode`. Regla: en la documentación se escribe el código del carácter, nunca su escape. |
| 37 | v2 · tokens | La primera prueba de «sin colores fuera de tokens.css» buscaba `white` y `black` como palabras, así que habría fallado por cada `white-space` de las hojas. | Revisión de la prueba antes de migrar el CSS. | Ahora busca `white` o `black` como valor de una propiedad. |
| 38 | v2 · Pyro | La burbuja usaba `role="status"` y chocó con las pruebas E2E que esperan un único estado por pantalla (4 fallos). Además, una región viva que se inserta junto con su texto suele no anunciarse. | Salida de Playwright: `getByRole('status')` resolvía a dos elementos. | Un párrafo oculto y persistente con `aria-live="polite"`; la burbuja visible no tiene rol. |
| 39 | v2 · E2E | En la suite completa, el E2E del laboratorio 3D en tablet superó el límite de 45 s; aislado tarda de 9 a 13 s. Subir el límite puede ocultar una regresión real de rendimiento. | Reejecución aislada, 4/4 en verde. | `test.slow()` solo en ese escenario, con la causa en un comentario (WebGL por software en paralelo) y los tiempos aislados registrados aquí. |
| 40 | v2 · Docker | La primera versión del Dockerfile copiaba solo `src/server` y `src/data`, pero el servidor importa también `src/science/stats.ts` y `src/frontend/research.ts`. El contenedor no habría arrancado, y el fallo solo se habría visto al desplegar. | Script que recorre las importaciones desde `src/server/main.ts`, ejecutado porque el demonio de Docker no permitía construir la imagen. | El Dockerfile copia todo `src/`. El script queda descrito en la evidencia. |
| 41 | v2 · hooks | El hook `bloquear-env.mjs` bloqueó un comando de commit cuyo mensaje y evidencia mencionaban el archivo de entorno por su nombre. No se leyó ningún secreto: el bloqueo fue preventivo y el comando no llegó a ejecutarse. | Mensaje del hook. | La evidencia y el mensaje se escribieron con el editor, y el commit se hizo con `git commit -F`, sin nombrar ese archivo en el comando. |
| 42 | v2 · costes | El borrador de `costes.md` afirmaba que las imágenes Docker se publican para ARM64, sin haberlo verificado. | Relectura del documento frente a lo que habían comprobado los subagentes. | Se reescribió como no verificado, con el comando para comprobarlo (`docker manifest inspect`). |
| 43 | v2 · operación | El borrador de `operacion.md` decía que el rol de administrador «se evalúa en cada sesión», y citaba botones como «Exportar (JSON)». En el código, el rol se asigna al iniciar sesión, y los botones se llaman «Exportar mis datos (JSON)» y «Borrar mi cuenta…». | Contraste con `app.ts` (`upsertUser` en el inicio de sesión) y `AccountView.tsx`. | Texto corregido antes del commit. |
| 29 | v2 · evaluación IA | La primera ejecución con Ollama se cortó con `timeout 590`. Un `| grep` posterior ocultó el código de salida, así que pareció terminada. | El JSON estaba incompleto: faltaban configuraciones. | El script escribe el JSON después de cada configuración con la marca `completo`, y se volvió a ejecutar mostrando el código de salida. |
| 30 | v2 · interfaz | Con 7 módulos, la barra de navegación desbordaba a 1024 px: el `scrollWidth` de la página era 1111. | Medición en el navegador integrado. | Se ajustó el CSS con consultas a 1280 y 1100 px. Ahora la página mide 1009 px y la barra 680 = 680. |
| 31 | v2 · recomendación | El panel de riesgo repetía la frase del motivo dos veces. | Inspección en el navegador. | Se muestra solo `risk.reason`. |
| 32 | v2 · laboratorio 3D | `BODIES` citaba 1,62, 3,71 y 9,81 m/s² a la NASA Planetary Fact Sheet, que publica un decimal (1,6; 3,7; 9,8). Además, la prueba usaba un flujo de 3 m/s, fuera del rango que ella misma exigía. | Al comparar con `scenarios.json`, que cita la misma fuente, y por la salida en rojo. | Se alinearon los valores con la precisión de la fuente y la prueba pasó a 1,5 m/s. |
| 33 | v2 · laboratorio 3D | La primera escala decía «×25» y «a escala aproximada» sin calcularlo. Después, la llama no se veía: el vidrio transparente de la cámara escribía profundidad y se dibujaba antes que el plano de la llama. | Revisión del texto frente a las medidas del catálogo, y captura del navegador sin llama aunque la etiqueta accesible indicaba una relación alto/ancho de 1,42. | `sampleNote` calcula el factor con el diámetro o el tamaño publicados (×5,21 para FLEX-005). Se puso `depthWrite:false` en el vidrio y `renderOrder` 1 en la llama. |
| 34 | v2 · laboratorio 3D | Al pasar FLEX-005 a la Luna, la descripción seguía diciendo «ISS · laboratorio Destiny». | Lectura de la etiqueta accesible en el navegador. | La plataforma publicada solo se muestra en órbita; en otro cuerpo dice «hábitat esquemático». El E2E lo comprueba. |
| 35 | v2 · hooks | El hook PreToolUse `bloquear-env.mjs` agotó su tiempo y bloqueó un comando que añadía CSS. | Mensaje del hook. | Se comprobó que el CSS no se había añadido antes de repetir el comando, para no duplicarlo. |
| 44 | v2 · laboratorio 3D | La primera corrección del campo vacío (hallazgo 5 de `/code-review`) solo ignoraba el valor vacío. Como el `<input>` seguía controlado por el valor del modelo, React restauraba el número anterior y el campo no se podía vaciar para reescribirlo. | Subagente de «altura» de `/simplify`. | `NumberField` con borrador local; comprobado en el navegador con teclado real. |
| 45 | v2 · pruebas | La primera versión de la prueba RNF-11 exigía versión mayor.menor.parche (PostgreSQL publica 17.12) y que el ejemplo no trajera ningún valor, aunque trae valores locales no secretos (`PORT`, `HOST`). El rojo mezclaba esos falsos positivos con los defectos reales. Además, un `sed` sobre la expresión regular perdió las barras invertidas y no aplicó el cambio. | Salida en verde que seguía fallando sobre el árbol corregido. | Se exige versión mayor.menor, secretos vacíos y que ningún valor del ejemplo anule un valor por defecto de compose. La edición se hizo con el editor. El rojo final solo marca los hallazgos 1 y 2. |
| 46 | v2 · laboratorio 3D | Primera versión de la llama en volumen: se trazaba desde las caras traseras de la caja. Donde esas caras quedaban detrás del tejido opaco, la prueba de profundidad descartaba el rayo entero, y en Saffire solo se veía un resplandor en un borde. | Captura del navegador con la etiqueta accesible indicando llama. | Se traza desde las caras frontales, y desde las traseras solo si la cámara está dentro del volumen. El rayo se corta en el plano del tejido. |
| 47 | v2 · laboratorio 3D | La cámara de combustión de vidrio casi transparente se leía como «anillos flotantes», y su interior metálico brillante ocultaba la llama azul y tenue del metanol. | Capturas del navegador. | Recipiente metálico con una ventana frontal e interior negro mate; la intensidad de cada paleta se ajustó mirando la escena. |
| 48 | v2 · pruebas | Con WebGL por software (SwiftShader), montar la escena ocupó el hilo principal 5 s: el E2E RF-25 no encontraba el panel. Además, un heredoc volvió a perder las barras invertidas de una expresión regular del E2E, y el hook `bloquear-env` agotó su tiempo una vez y bloqueó un comando (no se ejecutó). | Salida del E2E, medición con Playwright (5010 ms hasta ver el panel) y comprobación del final de la bitácora. | Modo de bajo coste ante renderizador por software, `PCFShadowMap` (el suave ya no existe en three 0.187) y 20 s de margen en el primer `expect`. El E2E y la bitácora se editaron con el editor. |
| 49 | v2 · laboratorio 3D | RF-30 nombró «Cámara» a la vista de la cámara de combustión, ambigua en español. La cámara de vídeo dibujada estaba detrás de la tapa del recipiente: no podía ver la muestra. | Reporte de Sebastián: el botón no lo ponía en la vista de la cámara. | Vistas con nombre inequívoco y posición de la cámara calculada en la lógica, con pruebas: fuera del recipiente, frente a la ventana y sin tapar la vista del recipiente. |
| 50 | v2 · laboratorio 3D | Primera colocación de la cámara de Saffire, sobre el túnel: miraba a lo largo de la columna de la llama y la imagen salía blanca y saturada. Un heredoc volvió a borrar las barras invertidas de una expresión regular del E2E nuevo. | Captura con Playwright y revisión del E2E antes de ejecutarlo. | La cámara pasa al costado del túnel, con exposición propia de la vista. La expresión regular se corrigió con el editor. |
| 51 | v2 · pruebas | Con el HUD, el lienzo ocupa todo el ancho (1254 × 729 px en escritorio). Con SwiftShader, el E2E RF-31 de escritorio agotó los 135 s en el último paso; la suite tardó 10,8 min, con 33/34. | Salida del E2E y contexto del error (la página ya estaba en Marte con 30 % de O₂). | Con renderizador por software, la escena se dibuja a media resolución. RF-25, RF-30 y RF-31: 8/8 en 1,7 min; suite completa: 34/34 en 4,8 min. |
| 52 | v2 · RNF-12 | La primera versión del E2E responsive pulsaba «Laboratorio 3D» con la página aún en Cuenta: el botón no existía y la prueba esperó hasta agotar los 5 min (8 min de suite). Antes, un `expect` estricto detenía la prueba en el primer fallo y ocultaba el resto. | Salida del E2E rojo. | La prueba vuelve a Simulación antes de abrir el laboratorio y usa `expect.soft` para listar todos los fallos: 19 s. |
| 53 | v2 · RNF-12 | Al separar los módulos con un `gap` global en `.bar-inner`, la regla pisaba la rejilla de la cabecera móvil. Además, Preferencias heredaba `margin-left: auto` de `.notebook-btn` y quedaba lejos de Cuaderno en escritorio. | Capturas de la cabecera a 390, 1280, 1440 y 2560 px. | El `gap` pasa a una consulta desde 581 px y Preferencias recibe un margen que compensa ese `gap`. |
| 54 | v2 · RNF-12 | Al ampliar la prueba a los enlaces de tabla, siguió en verde aunque la auditoría había medido enlaces PSI de 43 × 19 px: Datos PSI se carga en diferido y la prueba medía antes de que la tabla existiera, así que nunca lo había revisado en táctil. | Contraste entre la auditoría y la prueba, y sonda en el servidor estático de la E2E (38 enlaces presentes). | `go` espera a la red y a que desaparezca «Cargando…»; la prueba pasa a rojo con 32 enlaces y vuelve a verde tras el arreglo. |
| 55 | v2 · Centro SI | En el E2E de la escena 3D, `getByLabel('Escena B')` coincidía con el selector y con la región de la escena; con `exact: true` no encontraba nada porque el texto de la etiqueta incluye el de las opciones. | Salida del E2E rojo (`evidencias/centro-e2e-primera.txt`). | Se usa `getByRole('combobox', {name: 'Escena B', exact: true})`. |
| 56 | v2 · Centro SI | Al elegir en la escena B la corrida de la escena A, el ViewModel rechazaba el par repetido y no pasaba nada: un fallo de uso real que el agente no había previsto. | El E2E RF-36 esperó en vano el título «Escena B · FLEX-005». | `setPair` intercambia las dos escenas; el E2E lo comprueba. |
| 57 | v2 · Centro SI | Primera versión de las gráficas: ocupaban todo el ancho, los rótulos de los puntos del borde se cortaban y en teléfono el texto quedaba en unos 7 px. | Capturas a 1440 y 390 px. | Ancho máximo de 760 px, margen del 6 % en el dominio, rótulos anclados al final cerca del borde y desplazamiento horizontal con ancho mínimo de 500 px en teléfono. |
| 58 | v2 · Centro SI | Al escribir la expresión regular del eje de oxígeno (`/^O\b|…/`) desde un heredoc de Python, `\b` se convirtió en un carácter de retroceso real (0x08) en `src/data/centro.ts`; la gráfica de PSI-69 tomaba «Ambient pressure» como eje X. | La prueba unitaria de `psiChartColumns` esperaba «O initial ambient composition» y falló. | Reemplazo a nivel de bytes y comprobación de que no quedan 0x08. Lección: editar secuencias con barra invertida con la herramienta de edición, no con heredocs. |
| 59 | v2 · Centro SI | Tras ingerir PSI-69, filtrar por un material de Saffire seguía mostrando la gráfica de FLEX: el E2E falló porque «Eje Y» coincidía con dos selectores. | E2E de `centro.spec.ts` en modo estricto. | Las tablas se limitan a los programas de la selección (mejora de uso real) y el localizador de la prueba se acota a su sección. |
| 60 | v2 · Pendientes | Las pruebas de la voz de Pyro y de Cuenta sin `GOOGLE_CLIENT_ID` pasaron a la primera: caracterizan comportamiento que ya existía y no tuvieron fase roja. | Revisión del agente antes de registrarlas como TDD. | Se registran como pruebas de caracterización; la de la voz se validó con una mutación que la hace fallar. |
| 61 | v2 · Inicio | `App.tsx` llamaba `history.pushState`, pero `history` era el historial del cuaderno que devuelve `useComparison`, no `window.history`. | `tsc` (TS7015) antes del build. | `window.history` explícito. |
| 62 | v2 · Inicio | Para comprobar la previsualización con el puntero, el agente usó coordenadas del panel del navegador integrado con un viewport emulado: el puntero cayó sobre el encabezado y no sobre una tarjeta, y la previsualización «no aparecía». | Inspección de `:hover` con JavaScript en la página. | Hover, foco y Escape se verifican con Playwright en `inicio.spec.ts`. |
| 63 | v2 · Inicio | Dos fallos de la primera versión del E2E del inicio eran de la prueba: `Math.round` devolvía `-0` y `toBe(0)` lo distingue, y `getByLabel('Investigación')` coincidía también con la región del cuaderno. | Primera ejecución de `inicio.spec.ts` (16 de 20). | Comparación normalizada y localizador por rol `combobox`. |
| 64 | v2 · Inicio | El gráfico de barras del bloque Centro SI escalaba su SVG y el texto quedaba en unos 7 px, por debajo del mínimo de 11 px de DESIGN.md. | Inspección de la captura móvil. | `viewBox` y alto ajustados; tamaño efectivo medido: 11,2 px a 390 y 1440 px. |
| 65 | v2 · Proceso | Mientras la suite E2E saturaba la CPU, el hook que bloquea `.env` excedió su tiempo y bloqueó lecturas y comandos del agente durante varios minutos; después bloqueó un comando legítimo solo porque su texto mencionaba ese nombre de archivo. | Errores «timed out; blocking because onFailure is block» y «acceso bloqueado». | El agente esperó al final de la suite y escribió el texto desde un archivo, sin saltarse el hook. Conviene ampliar el tiempo del hook o no correr la suite y editar a la vez. |
| 66 | v2 · Entrega | El agente dio por buena la cabecera de ocho módulos con el E2E local de Windows (Segoe UI); en la CI de Linux, con otra fuente de respaldo, «Cuenta» no cabía a 1280 px. | CI del PR #19 en rojo (RNF-12). | Medición con métricas de Arial y DejaVu antes de corregir; el texto de Cuaderno cede antes. Lección: los anchos ajustados a una fuente del sistema necesitan margen o medirse con las fuentes de la CI. |
| 67 | v2 · Servicio | El límite de tasa y la cuota anónima se escribieron contando con la IP del socket, mientras la guía de despliegue del mismo agente ponía un proxy inverso delante: en producción todos los visitantes habrían compartido una cuota. El `/code-review` del pendiente 8 no lo vio porque esos commits quedaban fuera de su rango. | Revisión de seguridad del agente antes de fusionar el PR #18. | `TRUST_PROXY` con la última IP de `X-Forwarded-For`, prueba en rojo y en verde, compose y guía actualizados. |
| 68 | v2 · Datos PSI | Al documentar la ingesta, el agente escribió «2 694 filas de datos» sin calcularlo; el manifiesto suma 1 983. | Comprobación del agente contra `data/psi/manifest.json` antes del commit. | Cifra corregida; las cifras de la documentación se calculan del manifiesto. |
| 69 | v2 · Pyro | Al escribir con un heredoc de Python la expresión regular de «todas las corridas» en `pyroChat.logic.ts`, `\b` volvió a convertirse en un carácter de retroceso real; un `sed` posterior lo dejó como una «b» literal. | Prueba unitaria RF-43 de la presión en todas las corridas, en rojo. | Corregido con el editor. Es la misma lección del caso 58, repetida: las secuencias con barra invertida se editan con la herramienta de edición. |
| 70 | v2 · Pyro | El foco del chat se pedía en `Pyro.tsx` al abrirlo, pero `PyroChat` se carga en diferido y el campo aún no existía: el foco se perdía. | E2E RF-43 en rojo. | El foco pasa al efecto de montaje de `PyroChat`. |
| 71 | v2 · Pyro | La META de la tabla de PSI-69 decía «275 filas», cifra que cuenta la cabecera, mientras la tabla ingerida tiene 274 filas de datos: el chat habría dado dos cifras distintas sin explicarlas. | Respuesta del chat a «¿Cuántos ensayos tiene PSI-69?». | La META dice «275 filas, contando la cabecera (274 ensayos)» y cada tabla ingerida tiene su propia evidencia `TAB:` con filas de datos y columnas; una prueba lo fija. |


## 2026-12-07 · Codex · Experiencia NASA (RF-42)
Solicitud: retirar extras del reto y mejorar presentación usando el inicio previo, preservando la arquitectura. Rama feat/nasa-experience desde origin/main. Se agrupan herramientas en Investigaciones, Análisis SI y Simulador; se retiran entradas a jurado y se conservan contratos, servicios, datos y motor. Cuenta mantiene enlace profundo por compatibilidad. Se adapta paleta Glaciar y resumen SI prioritario. No se incorporan dependencias. Revisión manual del diff y pruebas de navegación. Las skills Emil/Taste/Impeccable no estaban disponibles en las rutas locales consultadas; no se afirma haberlas ejecutado. La ingesta adicional PSI y la validación científica no forman parte de esta modificación visual.

Verificación: lint y build correctos; 188/188 pruebas unitarias. Inicio y Centro SI: 14 E2E aprobadas. Laboratorio y preferencias: 17 aprobadas inicialmente; dos fallos por selector duplicado y expectativa de color resueltos y sus dos casos reejecutados correctamente. Se mantiene la advertencia de tamaño del fragmento Three.js. Arquitectura revisada por diff: sin cambios en servidor, motor, esquema, dependencias o infraestructura.

## 2026-12-07 · Claude Code · Documentación alineada con el retiro del modo jurado (RF-42, rama `docs/retirar-jurado`)

**Instrucción recibida.** Sebastián confirmó que retirar el modo jurado (PR #25, Codex) fue decisión del equipo para centrarse en lo que pide el reto, y pidió alinear con esa decisión AGENTS.md, el servidor, el ZIP y la documentación.

**Qué hizo el agente.**
- **AGENTS.md:** el Simulation Lab se describe sin predicción. El comando abre el inicio, con `#centro` para Análisis SI y `#simulacion` para el simulador.
- **`scripts/servir.mjs`:** el mensaje de arranque anuncia Análisis SI en lugar de `#jurado`.
- **`scripts/empaquetar.mjs`:** `LEEME.txt` describe el recorrido nuevo.
- **`scripts/grabar-demo.mjs`:** recorre Comparador, Cuaderno, Análisis SI, Simulador y AI Scientist, y graba `evidencias/demo-recorrido.webm`.
- **`scripts/capturas-inicio.mjs`:** las capturas del inicio se regeneraron contra el build de `main`. Él y `grabar-demo.mjs` aceptan `PYROS_URL`, porque el puerto 4173 estaba ocupado por el servidor de Codex.
- **README, DESIGN.md, `docs/defensa.md` y `docs/guia-para-sebastian.md`:** recorrido y capturas nuevos.
- **`docs/release-v2.md`:** nota «Después de v2.0», sin reescribir la tabla publicada.
- **`docs/registro-fuentes.md`:** indica que la foto GRC-1998-C-00485 ya no se muestra.
- **`spec/`:**
  - RF-03 queda marcado como retirado por RF-42; se conserva la comparación sincronizada.
  - RF-37 y RF-38 describen el hero y la ruta `#jurado` actuales.
  - La trazabilidad apunta a las pruebas que existen.
  - Los escenarios ya no nombran el modo jurado.

**Decisiones.**
- No se tocó `src/`: Codex trabaja en paralelo en la app.
- El historial (bitácora anterior, notas de v1.0, auditoría y retrospectiva) no se reescribe.
- Donde «jurado» significa las personas que evalúan («PYROS ante el jurado»), el texto se conserva.
- Las evidencias antiguas (`demo-jurado.webm`, `jurado.png`, `tablet-jurado.png`) se conservan como historial.

**Pendiente para el equipo (código).**
- El simulador dice «en la foto de la NASA se ve la llama entera», pero la foto solo se mostraba en el modo jurado.
- El código del jurado en `SimulationLab.tsx` y `useSimulation.ts` ya no se puede alcanzar.
- La tarjeta del inicio aún dice «Incluye la tabla experimental de PSI-69»; hay 18 tablas.

**Comprobaciones (ejecución automatizada).** Resultados reales en el PR:
- `npm run lint`
- `npm test`
- `npm run build`
- `grabar-demo.mjs` y `capturas-inicio.mjs` contra el build de esta rama

**Inspección del agente.** Revisó las capturas de Análisis SI, del simulador en pausa y del inicio.

**Errores detectados.**
- Al editar con Python en Windows, seis archivos quedaron con fin de línea CRLF; se devolvieron a LF antes del commit.
- Un servidor `vite preview` de la sesión anterior seguía ocupando el puerto 4174 tras detener su tarea. El agente lo identificó por su línea de comandos y lo cerró.

## 2026-12-07 · Claude Code · Chat de Pyro sobre los datos NASA (RF-43, rama `feat/pyro-chat`)

**Instrucción.** Sebastián pidió: «mejora la IA de Pyro: debe ser un chat bot que pueda responder cualquier cosa que le pregunte respecto a todos los datos de la NASA; por ahora no la reinterpretación y solo se limita a decir lo que pasó en las comparaciones». Después añadió que el agente lo hiciera completo porque Codex se había quedado sin tokens. El agente no encontró en disco ningún trabajo de Codex sobre el chat (ni en ramas ni sin guardar), así que partió de `main` (c413292).

**Herramientas.** Claude Code (Opus 5.5) con Bash, editor, Playwright y el navegador integrado; worktree temporal en el directorio de trabajo del agente.

**Decisiones.**

- **Modo evidencia en el cliente.** El chat responde en el navegador, sin servidor, sin modelo y sin llamadas de red nuevas. Reutiliza la base de conocimiento `Knowledge` y la recuperación léxica con abstención de `retrieve.ts`, más `compareRuns` para las comparaciones. No hay dependencias nuevas.
- **Sin reinterpretación.** Pyro dice qué cambió, qué quedó igual y qué se observó, con valor, unidad y fuente; nunca atribuye causas, predice ni valora riesgos. Ante una pregunta sin respaldo responde «no hay evidencia suficiente» y dice qué dato haría falta. Una prueba recorre las respuestas con una expresión regular de verbos de interpretación.
- **Alcance de los datos.** Las 6 corridas del catálogo, los 12 programas y 19 investigaciones del inventario PSI, y las tablas experimentales ingeridas con sus estadísticas. La comparación usa la pareja abierta en el comparador o las corridas que nombre la pregunta, y avisa cuando cambian varias condiciones a la vez. Las preguntas de seguimiento recuerdan las entidades de la respuesta anterior.
- **Carga diferida.** `PyroChat` es un fragmento propio (~25 KB) que solo se descarga al abrir el chat; el inventario y las tablas se comparten con Centro SI. La ayuda de cada pantalla pasa a ser el primer mensaje del chat; la burbuja automática se mantiene.
- **Corrección de datos.** La META de la tabla de PSI-69 explicita que las 275 filas de PSI cuentan la cabecera (274 ensayos), y cada tabla ingerida obtiene su propia evidencia `TAB:`.

**Comprobaciones (ejecución automatizada).**

- TDD: rojo guardado en `evidencias/tdd-pyro-chat-rojo.txt` y verde en `evidencias/tdd-pyro-chat-verde.txt` (15/15).
- `npm run lint` y `tsc --noEmit` limpios; `npm test` 207/207; `npm run build` correcto.
- E2E de inicio, laboratorio y responsive en escritorio y tableta: 58 pasadas y 2 omitidas a propósito. Se ejecutaron en el puerto 4175 con una configuración temporal no versionada, porque el 4173 seguía ocupado por un servidor anterior de Codex que el agente no tenía permiso para detener.

**Inspección del agente.** Chat probado en el navegador integrado a ancho de escritorio y emulado a 390 px: comparación del par, magnitud máxima, abstención, sugerencias en una fila desplazable y foco que vuelve al botón con Escape. No hubo prueba en dispositivo físico ni con lector de pantalla real.

**Revisión humana.** Pendiente: revisión cruzada de Paula o Sebastián.

## 2026-12-07 · Claude Code · Objetivos del reto: hábitats, datos para modelado y atmósfera lunar (RF-44 a RF-46, rama `feat/objetivos-reto`)

**Instrucción.** Sebastián pidió saber qué faltaba frente al reto de la NASA y, tras el análisis, «Sí, hazlos». Después dio permiso de administración al agente y le pidió hacer lo que antes no podía.

**Fuente.** El agente leyó la página oficial del reto en el navegador integrado: la herramienta de descarga falló por el certificado TLS y la URL larga del registro daba 404; la vigente es `/2026/challenges/flame-in-freefall/`.

**Decisiones.**

- **RF-44 · Atmósfera lunar.** La página oficial publica las cotas de la atmósfera prevista en la base lunar y los rovers: O₂ de 30 % o más y presión de 10,2 psi o menos. `LUNA-EXPLORACION` pasa de un SUPUESTO tomado de una referencia no verificada (34 % y 56,5 kPa, por debajo del mínimo de 60 kPa del motor) a esas cotas con fuente: 30 % y 70,3 kPa. Marte las reutiliza como SUPUESTO.
- **RF-45 · Datos para modelado.** «Datos PSI» descarga cada tabla ingerida en CSV y en JSON. El CSV conserva la cabecera original y neutraliza las celdas de texto que empiezan por `=`, `+`, `-` o `@`. El JSON lleva DOI, licencia, URL y SHA-256. Las tablas se cargan solo al pulsar, sin peso extra en la vista.
- **RF-46 · Relevancia por hábitat.** Análisis SI ordena las 19 investigaciones para nave y estación, base lunar y rover presurizado, y base marciana. Seis criterios con peso y origen declarados forman la puntuación. Los rangos de O₂ y presión salen solo de columnas numéricas revisadas a mano (`ATMOSPHERE_COLUMNS`). La gravedad parcial no puntúa porque PSI no tiene datos. Se etiqueta `RANKING`, no riesgo.
- **Simplificación.** La descarga de archivos vivía repetida en `ExplorerView` y `useScientistChat`; pasa a `src/frontend/download.ts`.
- **Rama por defecto.** Con el permiso de administración, `main` pasa a ser la rama por defecto del repositorio.

**Comprobaciones (ejecución automatizada).**

- TDD: rojo en `evidencias/tdd-luna-reto-rojo.txt` y `evidencias/tdd-objetivos-reto-rojo.txt`; verde en `evidencias/tdd-objetivos-reto-verde.txt` (19/19).
- `npm run lint` y `tsc --noEmit` limpios; `npm test` 219/219; `npm run build` correcto.
- E2E en escritorio y tableta: 73 pasadas y 3 omitidas a propósito, en el puerto 4175 con una configuración temporal no versionada.

**Errores detectados.** Un heredoc volvió a perder una barra invertida, esta vez en un script de demostración fuera del repositorio; se reescribió sin barras. El primer intento de cambiar la rama por defecto falló (404) porque la cuenta aún no tenía permiso de administración.

**Revisión humana.** Pendiente: revisión cruzada de Paula o Sebastián.

## 2026-12-07 · Claude Code · Retirada de los restos del modo jurado (RF-42, rama `refactor/retirar-restos-jurado`)

**Instrucción.** Sebastián respondió «Sí, límpialos» a la propuesta de quitar los tres restos del modo jurado anotados en el PR #26.

**Cambios.**

- **Código inalcanzable.** Se eliminan la hipótesis y «Revelar comparación» de `SimulationLab.tsx`, el estado de predicción de `useSimulation.ts`, el campo `jury` de las rutas (`inicio.logic.ts`, `App.tsx`), el contexto y el consejo `tip-jurado` de Pyro, y su CSS (36 selectores sin uso, comprobados regla a regla contra el original). Los enlaces antiguos `#jurado` y `?jurado` siguen abriendo el simulador.
- **Fotografía NASA.** La frase del simulador sobre «la foto de la NASA» quedaba sin foto. La fotografía GRC-1998-C-00485 vuelve junto a las cámaras 2D, con su enlace al original. Se actualizan la especificación, el escenario de RF-42, `registro-fuentes.md`, `defensa.md` y la guía.
- **Inicio.** El bloque de Análisis SI decía «Incluye la tabla experimental de PSI-69»; ahora habla de las tablas PSI ingeridas, sin una cifra que caduque.

**Comprobaciones (ejecución automatizada).** `tsc` y lint limpios; `npm test` 219/219; build correcto; E2E en escritorio y tableta en el puerto 4175 con una configuración temporal no versionada (resultado en el PR).

**Errores detectados.** El script que quitaba los selectores de CSS partía la lista por comas y rompió `.sim-diagram :is(b,i,em)`, dejando un fragmento `i,em){…}` suelto. El agente lo vio al revisar las líneas resultantes, borró el fragmento y comparó todas las reglas del CSS original con las nuevas: solo faltan las del jurado.

**Revisión humana.** Pendiente: revisión cruzada de Paula o Sebastián.

## 2026-12-07 · Claude Code · Controles de seguridad, aplicaciones en la Tierra e interpretación sin servidor (RF-47 a RF-49, rama `feat/reto-seguridad`)

**Instrucción.** Sebastián preguntó qué faltaba para que la app cumpliera todo el reto. El agente propuso tres puntos: interpretar sin servidor, mostrar qué investigación respalda cada control y equipo de seguridad, y añadir las aplicaciones en la Tierra. Sebastián respondió «Sí, hazlos».

**Fuente.** El agente volvió a leer la página oficial del reto en el navegador integrado el 2026-12-07. Los vínculos entre controles e investigaciones, el tipo de combustible por programa, las tres aplicaciones en la Tierra y la falta de datos de gravedad parcial salen de esa página. Cada uno lleva la sección como localizador.

**Decisiones.**

- **RF-47 · Investigación por control.** `src/data/safety.ts` guarda siete controles en los tres ejes del reto. Cada control enlaza solo las investigaciones que la página nombra: BASS, BASS-II y Saffire en materiales; ACME BRE en materiales en calma; CFI-G en oxígeno alto; SAME y SAME-R en humo; DAFT en polvo; FLEX en dilución. Las demás investigaciones con el mismo eje en el inventario aparecen aparte como «clasificación PYROS». El control de fuentes de ignición se muestra sin investigación, como vacío de evidencia. No se infiere ningún vínculo de los títulos.
- **RF-48 · Aplicaciones en la Tierra.** Extintores de niebla de agua fina, detección de humo y equipo de bomberos, con la página como fuente. El reto no las vincula a investigaciones PSI y PYROS tampoco; el eje indicado se etiqueta como clasificación PYROS.
- **RF-49 · Interpretación sin servidor.** `src/data/insights.ts` aplica reglas deterministas en el navegador, sin modelo, y lo declara. Una sola condición cambiada se describe como covariación entre ensayos; varias, como imposibles de separar; una condición sin dato, como imposible de descartar. En los hábitats dice qué tablas cubren el O₂ y señala que ninguna tabla de sólidos llega a 30 % (máximo 22,2 % en BASS-II, PSI-25). Se usa la etiqueta `INTERPRETACIÓN DE IA` que pidió el equipo, junto con el método, la advertencia y la base enlazada. Aparece en Análisis SI y en Pyro.
- **Pyro.** Responde «¿qué investigaciones sirven para la base lunar?», «¿qué investigación sirve para detectar humo?» y «¿qué aplicaciones hay en la Tierra?». Los riesgos, causas e hipótesis siguen abstenidos con la regla común (`scopeCheck`), también cuando la pregunta nombra la Luna o Marte.

**Comprobaciones (ejecución automatizada).**

- TDD: rojo en `evidencias/tdd-seguridad-interpretacion-rojo.txt` y `evidencias/tdd-pyro-reto-rojo.txt`; verde en `evidencias/tdd-seguridad-interpretacion-verde.txt` (30/30).
- `tsc -b` y lint limpios; `npm test` 234/234; build correcto.
- E2E nuevos en escritorio y tableta para RF-47, RF-49 y Pyro; resultado de la suite completa en el PR.

**Errores detectados.** La primera versión del E2E de RF-49 exigía que ninguna parte de Análisis SI contuviera «porque». Falló porque un texto anterior, ajeno a la interpretación, ya la usa. La comprobación se limitó a los bloques de interpretación, que es lo que garantiza el requisito.

**Revisión humana.** Pendiente: revisión cruzada de Paula o Sebastián.

## 2026-12-08 · Codex · RF-50 y RNF-15
- Instrucción: revisar Git actualizado, continuar el diseño sin cambiar arquitectura y reubicar la esfera negra.
- Base: origin/main 8cc82d2, con RF-43 a RF-49. Se guardó el avance anterior en la rama local feat/pyro-interaction (a2b3c8e); no se sobrescribió el nuevo chat ni los datos/exportaciones/hábitats.
- Inicio Glaciar centrado, dos acciones, controles laterales y gestos, pausa persistente en preferencias, fotografía NASA en la tarjeta del laboratorio con partículas explícitamente ilustrativas. Se mantienen temas y movimiento reducido. Sin dependencias ni cambios de arquitectura.
- Se corrigió el intervalo negativo del primer RAF 3D detectado durante el trabajo anterior; no se cambia el modelo físico ni se afirma validación científica.
- Error detectado durante verificación: el servidor de 4173 servía otra compilación. Se reinició con la ruta absoluta del proyecto. La primera prueba contra esa versión antigua se descartó. Una prueba RNF-12 encontró que observar el encabezado del carrusel cerraba Pyro antes de mostrar las tarjetas: se observa ahora su viewport.
- Verificación inicial: 234 pruebas unitarias pasaron; regresión del reloj y ocho casos del laboratorio pasaron. Lint y build sin errores. El build conserva avisos de tamaño del fragmento Three.js y comentarios de Zod. Verificación final y CI registradas en el PR.
- Herramientas: Git/gh, PowerShell/Python para ediciones, TypeScript/Vite, ESLint, Node test runner, Playwright y capturas inspeccionadas por el agente. Revisión manual de diff, arquitectura y fuentes; no se atribuye revisión humana. No se usaron skills Emil/Taste/Impeccable: no estaban disponibles en esta sesión.
- Resultado E2E final local: 27/28 inicialmente. El caso restante de tablet mezclaba pausa por teclado con el puntero estacionado sobre tarjetas tras un scroll; al apartar el puntero se comprueba cada causa por separado y el caso pasa (1/1). No se eliminó la pausa accesible. Capturas finales sin desbordamiento de 320 a 2560 px.

## 2026-12-08 · Claude Code · Pyro explica en español y molesta menos (RF-51 y RF-52, rama `fix/pyro-ia`)

**Instrucción.** Sebastián probó el chat y pegó una muestra. Con «explícame el FLEX-2», Pyro devolvía el objetivo en inglés como lista. Con «dame los datos sobre flex 2 y qué es eso», mezclaba FLEX (PSI-69) con FLEX-2 (PSI-68) y no mostraba datos de la tabla. Pidió además que Pyro no hable, que las burbujas desaparezcan a los 4 s sin los botones de ocultar, voz y animación, y que la animación esté activa por defecto.

**Decisiones.**

- **RF-51 · Explicación en español.** `src/data/psi/resumen-es.ts` guarda el nombre en español de los 12 programas y una traducción de PYROS del objetivo publicado en PSI para las 19 investigaciones. La respuesta lo marca como traducción, y el original en inglés sigue enlazado como fuente. El tipo de combustible sale de la clase que da la página del reto (`src/data/safety.ts`). Si se piden datos de una tabla de hasta 10 ensayos, Pyro muestra cada ensayo con sus unidades. Si la tabla es mayor, muestra sus columnas, tres filas y dónde descargarla completa. No se añade ningún dato nuevo.
- **RF-51 · Nombres contenidos.** `retrieve.ts` solo reconoce «flex» dentro de «flex 2» si también aparece por separado. «háblame de flex y de flex 2» sigue reconociendo los dos.
- **RF-52 · Sin voz y sin botones.**
  - Se retiraron `speechSynthesis`, `speakTip` y la casilla de voz.
  - La burbuja solo tiene texto, se cierra a los 4 s y se mantiene mientras el puntero está encima. La misma ayuda sigue disponible al abrir el chat.
  - «Mostrar a Pyro» y «Animación de Pyro» quedan solo en Preferencias.
  - Las preferencias pasan a la versión 2. Las guardadas antes vuelven a activar la animación, y `prefers-reduced-motion` la sigue deteniendo.
- **Numeración.** El primer borrador usaba RF-50 y RF-51. En `main`, RF-50 ya era el inicio Glaciar (PR #31), así que estos criterios pasan a RF-51 y RF-52.

**Comprobaciones (ejecución automatizada).**

- TDD: rojo en `evidencias/tdd-pyro-explica-rojo.txt` y verde en `evidencias/tdd-pyro-explica-verde.txt`.
- `tsc -b` y lint limpios; `npm test` 240/240; build correcto.
- E2E de RF-29/RF-52 (burbuja sin botones que se cierra sola y preferencias) y RF-51 (FLEX-2 en español sin PSI-69). La suite completa corrió en el puerto 4175 con una configuración temporal no versionada; el resultado está en el PR.

**Errores detectados.**

- Al editar con un heredoc de Python, `\b` se convirtió en el byte de retroceso dentro de la expresión `DATA_Q`. El agente lo detectó y lo eliminó, y desde entonces edita las expresiones regulares sin Python.
- Un recorte de la prueba de voz en `pendientes.spec.ts` se detuvo en el primer `});` y dejó líneas sueltas. Se rehízo el archivo y se comprobó con lint.

**Revisión humana.** Pendiente: revisión cruzada de Paula o Sebastián.

## 2026-12-08 · Claude Code · HUD del laboratorio 3D limpio (RNF-16, rama `fix/hud-simulacion`)

**Instrucción.** Sebastián: «codex cambió el HUD de las simulaciones y ya no se ven clean, mejora eso».

**Qué encontró el agente.**
- En `main`, los paneles del HUD 3D flotaban sobre la escena y tapaban buena parte de ella.
- El cambio de Codex no estaba integrado: seguía sin commit en otra carpeta y rama (`fix/carousel-hud`), y era la copia servida en el puerto 4173. Pasaba el HUD a una columna de 290 px, donde los selectores se cortaban, la consola quedaba más alta que la escena y se mezclaban tipografías.
- El agente no tocó esa carpeta.

**Decisiones.**
- **Un solo instrumento oscuro en ambos temas:**
  - arriba, una barra de vistas con la ayuda de giro y el reloj;
  - al centro, la escena sin paneles encima;
  - al lado, la consola de telemetría, misión y parámetros, separada por líneas finas.
- **Anchos.** Con 900 px de instrumento o más, la consola va al lado y se desplaza dentro de su columna si no cabe. Con menos, baja bajo la escena, en dos columnas desde 560 px. Se decide con *container queries*, de modo que funciona igual dentro de Análisis SI.
- **Parámetros.** El origen (DATO PUBLICADO o SUPUESTO) va junto al nombre, y el deslizador y el valor exacto comparten fila. Así, en 1440 px la consola cabe entera junto a la escena.
- **Sin cambios de comportamiento.** No cambia la lógica, los nombres accesibles de los grupos ni los atajos; la vista sin WebGL usa los mismos paneles en rejilla.
- RF-31 pasa a decir «HUD dentro del marco de la escena» y se registra RNF-16.

**Comprobaciones (ejecución automatizada).**
- TDD:
  - Rojo contra la compilación de `main`: «1440 px · Misión no tapa la escena», recibido `false` (`evidencias/tdd-hud-3d-rojo.txt`).
  - Verde en la rama (`evidencias/tdd-hud-3d-verde.txt`).
- Lint y `tsc -b` limpios. `scripts/auditar-contraste.mjs`: 86 pares, ninguno bajo su mínimo.
- Capturas de Playwright inspeccionadas por el agente a 1440, 1024, 768 y 390 px, en tema claro y oscuro.
- La suite E2E completa se ejecutó en el puerto 4176 con una configuración temporal no versionada; el resultado está en el PR.

**Errores detectados.** La primera versión del rojo buscaba `.scene3d-screen`, que la versión anterior no tiene. Falló por el selector, no por el solapamiento. Se cambió a `.scene3d-canvas`, que existe en ambas, y entonces el rojo mostró el defecto real.

**Ajuste de RF-31.** En la suite completa, la prueba RF-31 falló en escritorio y tableta: exigía que cada panel cupiera entero en el marco, y la consola ahora se desplaza dentro de su columna. La prueba comprueba ahora que la consola entera cabe en el marco y que cada panel empieza dentro de él. Resultado: 81 pasan, 3 omitidas y 2 fallos de RF-31; después del ajuste, RF-31, RNF-16 y el respaldo sin WebGL pasan en ambos proyectos (6/6).

**Revisión humana.** Pendiente: revisión cruzada de Paula o Sebastián, y probar el HUD en una tableta física.

## 2026-12-08 · Claude Code · Análisis SI fácil de leer, Pyro responde lo general y versión 2.1 (RF-53 y RF-54, rama `feat/analisis-amigable`)

**Instrucción.** Sebastián: «haz todo lo que falta para que el proyecto quede completo; mejora el aspecto de la comparación, el resumen y la interpretación de la IA, hazlo más fácil de usar, y mejora las respuestas de Pyro, que no responde muy bien a todo».

**Qué encontró el agente.**
- Análisis SI mostraba todo en una sola página: unos 12 000 px de alto en 1440 × 900, con un enlace por fuente en cada frase.
- La nota del laboratorio 3D decía que no había tablas PSI ingeridas, aunque las 20 tablas ya se graficaban en Análisis SI. RF-25 conservaba un PENDIENTE ya resuelto.
- Con una batería de 31 preguntas (harness local en el scratchpad, no versionado), Pyro:
  - se abstenía ante «¿qué es PYROS?», «¿qué es la microgravedad?», «¿qué es PSI?» o «¿de dónde salen los datos?»;
  - comparaba FLEX-005 y FLEX-006 cuando se preguntaba por la diferencia entre FLEX y FLEX-2;
  - no nombraba la corrida en «¿cuál ardió más tiempo?» ni en «la llama más larga en Saffire»;
  - trataba «¿qué investigaciones hay sobre humo?» como composición de gases;
  - respondía «gracias» con los datos de la pregunta anterior.

**Decisiones.**
- **RF-53.** Cinco pestañas ARIA con flechas, Inicio y Fin. «Lo esencial» son tres tarjetas calculadas con los mismos datos. La interpretación va en tarjetas con advertencia y base, y la evidencia se pliega por tipo. Varias fuentes de una frase se agrupan en «N fuentes». El ranking por hábitat muestra 5 investigaciones y se amplía a 19.
- **RF-54.** El chat sigue sin modelo generativo. Se añaden intenciones para:
  - ayuda y simulador;
  - origen de los datos, cada uno con su fuente;
  - un glosario de microgravedad, llama de difusión, PSI y ley d², marcado como «explicación general de PYROS, no un dato de un ensayo» y acompañado de los datos citados que lo respaldan (página FM2 y tabla planetaria de la NASA, objetivos PSI, ley d² con los valores publicados de FLEX);
  - superlativos;
  - materiales;
  - dos programas explicados por separado;
  - el mapa de seguridad del reto para humo y apagar incendios;
  - lo observado en cada corrida.
- La memoria de la respuesta anterior solo se usa en preguntas cortas o con pronombre.
- Ninguna dependencia, servicio ni llamada de red nueva. La versión pasa a 2.1.0; la CI sube `build/pyros-v2.1/`.
- La documentación de entrega apunta al repositorio GRUPOPYROS/PYROS, lista los PR #21 a #33 y añade las [notas v2.1](release-v2.1.md).

**Comprobaciones (ejecución automatizada).**
- TDD:
  - RF-53: rojo contra `main` y verde en la rama (`evidencias/tdd-analisis-rojo.txt`, `-verde.txt`).
  - RF-54: 8 pruebas en rojo, 24 en verde (`evidencias/tdd-pyro-respuestas-rojo.txt`). Después, 32/32 (`-verde.txt`).
- `npm test`: 248/248. `npm run lint` y `tsc` limpios. `npm run build` y `npm run demo:pack` crean `build/pyros-v2.1/`.
- `scripts/auditar-contraste.mjs`: 86 pares, ninguno bajo su mínimo.
- E2E completa en escritorio y tableta (puerto 4177, configuración temporal no versionada): 85 pasan, 3 omitidas, 0 fallos (`evidencias/v21-e2e.txt`).
- Pyro no arrastra Three.js: comparte con el 3D un fragmento de 7,7 KB.
- Capturas inspeccionadas por el agente: `evidencias/analisis-resumen-1440.png`, `analisis-resumen-390.png` y `pyro-chat-respuestas.png`.

**Errores detectados.**
- Las pestañas ocultas seguían visibles: `.centro-panel{display:grid}` anulaba `hidden`. Se añadió `[hidden]{display:none}`.
- «Lo esencial» contradecía la interpretación en Saffire: los grupos comparables no cuentan los rangos. Se calcula con todas las condiciones y la campaña.
- `retrieve` expande un programa a sus investigaciones y corridas, y Pyro las trataba como nombradas: «la llama más larga en Saffire» no llegaba al superlativo. Ahora cuenta como nombrado solo lo que no viene de esa expansión.
- La expresión `materiales?` exigía «materiale». Se corrigió a `material(es)?`.

**Revisión humana.** Pendiente: revisión cruzada de Paula o Sebastián, y probar Análisis SI y el chat en una tableta física.

**Integración y release (ejecución del agente, 2026-12-08).**
- **Instrucción.** Sebastián respondió «Sí, fusiona y publica» a la pregunta de fusionar el PR #34 y publicar v2.1 con la CI en verde.
- **CI.** El check `verificar` pasó sobre el último commit de la rama, `cc89c21` (run 48011392352).
- **Revisión.** El agente publicó su revisión como comentario propio en el PR #34, sin aprobar a nombre de Paula ni de Sebastián.
- **Merge.** El agente fusionó con `gh pr merge 34 --merge --delete-branch`; el commit de merge es `3e5ad4f`.
- **Paquete.** El agente actualizó `main` local con avance rápido, ejecutó `npm run build` y `npm run demo:pack`, y comprimió `build/pyros-v2.1/` en `pyros-v2.1.zip` (2,4 MB).
- **Release.** El agente publicó el release `v2.1` sobre `3e5ad4f` con ese ZIP.
  - El primer intento falló con HTTP 422 porque `--target` recibió un SHA abreviado. Se repitió con el SHA completo.
- **Limpieza.** El agente borró la rama local y remota, detuvo el servidor temporal del puerto 4177 y quitó el worktree temporal.
- **Autorización.** AGENTS.md, punto 6, del 7 de diciembre de 2026.

## 2026-12-08 · Codex · Cierre documental de la entrega

**Solicitud.** Paula pidió corregir la documentación de entrega, retirar archivos prescindibles y publicar los cambios. Indicó que ella y Sebastián ya revisaron el trabajo del otro y quedaron conformes. En la consulta de GitHub previa a este cambio figuraban 43 PRs con autorías de ambos integrantes y ninguna revisión formal registrada. La declaración del equipo quedó asentada en el [índice de entrega](entrega.md).

**Cambios.** Codex corrigió el repositorio de la propuesta, actualizó el modelo de datos y enlazó la implementación y las mediciones del Web Worker. Aclaró el alcance de la presentación individual de Paula frente al ZIP publicado y actualizó el índice de evidencias. Retiró los marcadores `.gitkeep` prescindibles y la copia PDF de la [continuidad de la sesión](continuidad-v2.html). La demo de la entrega sigue en el release `v2.1`.

**Comprobaciones.** En la auditoría previa, Codex descargó el ZIP de `v2.1` y comprobó en Chromium el guardado y la recuperación en IndexedDB, la ficha local de FLEX-005 y las dos cámaras, con la red externa bloqueada. También ejecutó el cliente MCP. Para este cierre reprodujo hasta el final los 31,64 segundos del video de respaldo en Chromium y comprobó el contenido del PowerPoint para identificar las funciones que pertenecen a los PRs de Paula.

**Corrección en Windows.** La prueba RF-18 falló localmente porque esta versión de Node interpretaba el byte `0x96` como un carácter de control. La columna de tiempo quedaba clasificada como texto. Se incorporó la [corrección del PR #37](https://github.com/GRUPOPYROS/PYROS/commit/bd304109f52b34655b1371dbdadc36f0ef724e2d) y las 13 pruebas de ingestión pasaron. El cambio afecta la importación de archivos PSI. La demo sigue leyendo el JSON ya generado.

**Integración.** Los cambios y la inspección de Codex se documentan en el [PR #44](https://github.com/GRUPOPYROS/PYROS/pull/44).

## 2026-12-08 · Codex · Evidencia de GitHub Pages (RNF-18)

**Solicitud.** Paula pidió completar la bitácora pendiente del [PR #43](https://github.com/GRUPOPYROS/PYROS/pull/43) para el cierre de la entrega.

**Trabajo registrado en el PR.** La descripción atribuye a Claude Code la preparación de la publicación y la configuración de GitHub Pages con autorización de Sebastián. El workflow compila la demo estática con `--base=/PYROS/`, publica `dist/` mediante las acciones oficiales de GitHub y ajusta los enlaces a las fichas locales de la NASA para que incluyan esa base. El workflow declara `contents: read`, `pages: write` e `id-token: write` y usa la identidad de la ejecución para publicar. La demo estática conserva el cuaderno local. Las funciones que requieren la API se ejecutan con el servidor de PYROS. [Cambios del PR #43](https://github.com/GRUPOPYROS/PYROS/pull/43/files)

**Verificación.** Codex comprobó que el control `verificar` terminó correctamente para el commit `9b1dec0`. El PR conserva las salidas de la prueba en rojo y en verde, y registra que la ficha de FLEX-005 respondió HTTP 200 en la vista previa local bajo `/PYROS/`. La aprobación de Paula aparece en GitHub desde su propia cuenta. [Ejecución de CI](https://github.com/GRUPOPYROS/PYROS/actions/runs/48127049326) · [Revisión de Paula](https://github.com/GRUPOPYROS/PYROS/pull/43#pullrequestreview-6252452412)

**Estado del despliegue.** Al registrar esta evidencia, el PR seguía abierto y la dirección de Pages respondía HTTP 404. La comprobación pública queda pendiente de la primera publicación. La demo de la entrega se puede ejecutar con el [ZIP de `v2.1`](https://github.com/GRUPOPYROS/PYROS/releases/download/v2.1/pyros-v2.1.zip) y el [video de respaldo](../evidencias/demo-recorrido.webm) está disponible en el repositorio.

## 2026-12-08 · Codex · Actualización del video de respaldo

**Solicitud.** Después de la defensa, Paula pidió sustituir la grabación anterior por un recorrido de la versión actual. Codex abrió el [ZIP publicado de `v2.1`](https://github.com/GRUPOPYROS/PYROS/releases/download/v2.1/pyros-v2.1.zip) y grabó la demo en Chromium con las conexiones externas bloqueadas.

**Verificación.** El recorrido muestra una comparación con cita, el guardado y la recuperación tras recargar, el resumen y la gráfica PSI-69 de Análisis SI, las cámaras sincronizadas, el laboratorio 3D y una respuesta de Pyro con fuente. Codex reprodujo el archivo final hasta el cierre e inspeccionó fotogramas de cada paso. [Video actualizado](../evidencias/demo-recorrido.webm)

## 2026-12-08 · Codex · Cuenta y cuaderno (RF-60)

Paula encargó verificar el acceso con Google y conectar la cuenta con el cuaderno de pares. Codex registró el criterio y el escenario antes de modificar la interfaz. La prueba en rojo esperaba un acceso a Cuenta en la cabecera. La interfaz muestra el nombre de la sesión y pide el consentimiento antes de enviar el par. La cuenta permite recuperar el orden A/B, y el cuaderno local sigue disponible después de cerrar sesión.

La primera prueba simulada de Google quedó bloqueada por la CSP del servidor estático. Se aisló la simulación en Playwright y se cubrió la política de referencia de localhost con una prueba separada del servidor. Se verificaron la ruta sin cliente y el acceso simulado, el consentimiento, el reintento de guardado, la recuperación y el cierre de sesión en escritorio y tablet. [Prueba en rojo](../evidencias/rf60-rojo.txt) · [extracto en verde](../evidencias/rf60-verde.txt).

Rama `feat/google-login-real`. Trabajo realizado por Codex a petición de Paula. Revisor sugerido Sebastián Rosero. La prueba real del proveedor queda pendiente hasta que exista un cliente OAuth web del equipo. La guía de despliegue incluye la comprobación con una cuenta de prueba.

## 2026-12-08 · Codex · Recorrido y revisión visual (RF-61)

Paula pidió una contribución adicional para la presentación. Codex añadió la ruta `#pitch`, el acceso en Inicio y cinco pasos con el catálogo FLEX, el motor 2D y el mismo Pyro que usa la aplicación. Se guardó el fallo por ausencia del acceso y después se probó la navegación con teclado, el foco, las fuentes y el reinicio en escritorio y tablet. La primera captura dejaba «Siguiente» bajo el borde de la tablet. Se redujo el alto de la vista de cámaras y se comprobó que el control cabe en 1180 × 820. [Prueba en rojo](../evidencias/rf61-rojo.txt) · [extracto en verde](../evidencias/rf61-verde.txt) · [captura de tablet](../evidencias/paula-pitch-tablet.png).

**Paleta.** `git diff v2.1 -- src/frontend/tokens.css` no muestra cambios. El cambio a Glaciar está en `1fd9616`: el fondo claro pasó de papel (`#f3f1eb`) a azul pálido (`#f4f8fa`), y el botón primario claro de cobre (`#b8481a`) a petróleo (`#176e7a`). `DESIGN.md` aún lista parte de los valores previos. Si el equipo quiere recuperar el aspecto de papel, la propuesta es probar primero `--page`, `--bar`, `--panel` y `--panel-alt` en claro, y conservar primarios y canales con los valores actuales. Antes de aplicar, repetir la auditoría de contraste y revisar con proyector. La revisión actual no cambia los tokens y su auditoría pasa los 86 pares definidos. [Informe de contraste](../evidencias/paula-contraste.txt).

La suite en Windows detectó que el decodificador de Node devolvía U+0096 al leer 0x96 en Windows-1252. Se normalizaron los controles C1 a los caracteres de la codificación y la prueba de PSI-69 volvió a pasar. Se registra como corrección de compatibilidad separada.

Rama `feat/pitch-y-pulido`, sobre `feat/google-login-real`. Trabajo realizado por Codex a petición de Paula. Revisor sugerido Sebastián Rosero. Capturas de Chromium a 1440 × 900 y 1180 × 820.

## 2026-12-08 · Codex · Demo estática y verificaciones de entrega

Codex preparó GitHub Pages sobre la rama del recorrido a petición de Paula. El navegador se compila con la ruta base que devuelve Pages y el workflow publica solo `dist/` tras la integración a `main`. Vite desactiva la carga del archivo de entorno y la exposición de variables de aplicación. Con un valor sintético se verificó que el entorno del cliente solo expone sus cuatro variables internas, y el artefacto quedó sin archivos de entorno. Se abrió la vista previa bajo `/PYROS/` en Chromium de escritorio y tablet, con Inicio, Pitch, fuente NASA local y el aviso de Cuenta sin servidor.

Se ejecutaron `npm run lint`, `npm test`, `npm run build` y `npm run test:e2e`. La suite completa registró 249 pruebas de Node en verde y 89 de navegador en verde con 3 omisiones definidas en la suite. Después del ajuste de foco y altura de las cámaras se repitieron los casos de Cuenta y Pitch en ambas resoluciones, con 6 de 6 en verde. Los hooks de Claude Code se comprobaron dentro de la suite de Node. Los resultados y capturas están en [evidencias](../evidencias/README.md).

Revisor sugerido Sebastián Rosero. La configuración de Pages en GitHub indica origen por workflow y la rama `main` está protegida con el check requerido `verificar`. La publicación definitiva queda a cargo del [PR #43](https://github.com/GRUPOPYROS/PYROS/pull/43). El PR #38 conserva la documentación y las evidencias de la vista previa del workflow inicial. [Cuenta #36](https://github.com/GRUPOPYROS/PYROS/pull/36) · [Pitch #37](https://github.com/GRUPOPYROS/PYROS/pull/37) · [Pages #38](https://github.com/GRUPOPYROS/PYROS/pull/38).

## 2026-12-08 · Claude Code · Orquestador y dos agentes, tendencias PSI, Pages y cierre (RNF-17, RF-55, RNF-18)

**Instrucción.** Sebastián pidió terminar todo lo que faltaba de la rúbrica. También pidió reemplazar AGENTS.md, que describía un único agente que hacía todo el programa, por dos agentes: uno para la simulación 3D y otro solo para el diseño. Indicó que el equipo había revisado los PR sin dejar comentarios. Después dio por cerrado el trabajo de los agentes («ya no es necesario lo de los dos agentes») y pidió hacer el resto en ese momento.

**Herramientas.** Claude Code (Opus 5.5) actuó como orquestador. Lanzó tres subagentes generales: dos con el texto de una definición y uno sin ella. Se usaron worktrees temporales con `node_modules` enlazado, Playwright, el navegador integrado de la app de escritorio y `gh`.

**Decisiones y trabajo del agente.**
- **RNF-17.**
  - AGENTS.md describe al orquestador y a los agentes `simulacion-3d` y `diseno`, con alcances que no se solapan.
  - Las definiciones están en `.claude/agents/`. `test/hooks/agentes.test.mjs` comprueba su formato y sus reglas: falla contra `main` y pasa en la rama.
  - [docs/multiagente.md](multiagente.md) recoge el flujo, el caso real y la comparación con un agente generalista sobre la misma auditoría.
- **Trazabilidad.** La tabla de `spec/spec.md` llega ahora hasta RNF-18; antes se detenía en RF-41 y RNF-12.
- **RF-55 ([PR #42](https://github.com/GRUPOPYROS/PYROS/pull/42)).**
  - Tendencia lineal sobre las tablas PSI, con intervalo t del 95 % y banda de confianza. Se calcula solo a petición y se etiqueta RESULTADO DEL MODELO.
  - En PSI-69: n = 258, pendiente 1,58 (IC 95 %: 1,29 a 1,88) y R² = 0,30. Avisa de que las filas mezclan combustibles y presiones.
  - Se validó contra Anscombe I y contra tablas t.
- **RNF-18 ([PR #43](https://github.com/GRUPOPYROS/PYROS/pull/43)).** Workflow de Pages con acciones oficiales y base `/PYROS/`. El agente activó Pages (`build_type=workflow`). La demo responde en https://grupopyros.github.io/PYROS/.
- **Protección de `main`** (`PUT /branches/main/protection`):
  - exige PR, el control `verificar` y conversaciones resueltas, también a administradores;
  - impide el force push y el borrado;
  - deja en 0 las aprobaciones obligatorias.
- **Caso real.**
  - `simulacion-3d` ([PR #47](https://github.com/GRUPOPYROS/PYROS/pull/47)): auditoría con 10 hallazgos y cinco capturas del HUD. Dos correcciones con TDD:
    - la llama 3D lleva la etiqueta RESULTADO DEL MODELO;
    - los rangos del HUD salen de `ENGINE_LIMITS`.
  - `diseno` ([PR #48](https://github.com/GRUPOPYROS/PYROS/pull/48)): capturas del inicio Glaciar, recorrido v2.1 en `scripts/grabar-demo.mjs` y presentación con su PDF.
  - Generalista de control: hizo la misma auditoría sin definición.
- **RF-56.** La segunda ronda se registró, pero se retiró sin implementar cuando Sebastián dio por cerrado el trabajo de los agentes. Sus puntos quedan como pendientes en `docs/multiagente.md`.
- **PR de Paula.**
  - [#36](https://github.com/GRUPOPYROS/PYROS/pull/36) tenía conflictos con `main` en el README, `evidencias/README.md`, la bitácora y la spec.
  - El agente integró `main` tres veces con un merge, sin force push y conservando el contenido de ambas ramas. Después pasaron el lint, `tsc` y 256 de 256 pruebas.
  - Dejó un comentario propio y no aprobó.
- **Merges del agente.**
  - Con la CI en verde y la aprobación de Paula, por la instrucción «Sí, fusiónalos»: #42 (`9956d1e`) y #43 (`a0518d9`).
  - Con la CI en verde y sin revisión humana todavía, por la instrucción «hazlo ahora todo»: #47 (`58784f0`) y #48 (`40dc8d5`).
  - #36 lo fusionó el equipo.

**Comprobaciones (ejecución automatizada).**
- `npm test` por rama: 251 en agentes, 253 en tendencias, 250 en Pages, 256 en la rama 3D tras integrar `main` y 255 en diseño.
- E2E: Análisis SI con 17 pruebas que pasan y 1 omitida; laboratorio con 36 que pasan.
- `scripts/auditar-contraste.mjs`: 86 pares y ninguno por debajo del mínimo.
- [Cobertura al cierre](../evidencias/cobertura-cierre.txt): 258 pruebas, 98,89 % de líneas y 89,06 % de ramas.
- [Estado de CI, protección y Pages](../evidencias/ci-cierre.txt).

**Errores detectados.**
- En Git Bash, `--base=/PYROS/` se convirtió en una ruta de Windows («/Program Files/Git/PYROS/»). Se repitió con `MSYS_NO_PATHCONV=1`. En la CI de Linux no ocurre.
- `git checkout --theirs` en la spec de la rama 3D descartó las filas nuevas de RF-11 y RNF-06. Se volvieron a aplicar en un commit aparte.
- Los subagentes se detuvieron por el límite de uso de 5 horas de la cuenta y se reanudaron después.
- Con la máquina cargada, el hook de PreToolUse que protege los archivos de entorno agotó su tiempo dos veces. El comando se repitió sin cambios.

**Revisión humana.** Paula aprobó #42 y #43. Pendiente:
- la aprobación de Sebastián en #36;
- las revisiones de #47, #48 y de este PR;
- una prueba en un dispositivo físico.
