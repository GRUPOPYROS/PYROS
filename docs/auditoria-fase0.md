# Auditoría Fase 0 · PYROS frente al prompt maestro de producto (2026-12-01)

Hecha por Claude Code (Claude Opus 5.5) en `C:\Users\USER\Desktop\PYROS-oficial`, rama `docs/auditoria-fase0`. Esta rama parte de `ci/seguridad-docs`, la última de la cadena C2–C6.

## 1. Repositorio y ramas

- Remoto: `https://github.com/paugallardo-collab/PYROS.git`. Es **público**: la API sin autenticación responde 200.
- El checkout `C:\Users\USER\Desktop\PYROS` es otro repositorio (`SebastianRKN/PYROS`) y no se modificó.
- Identidad local de Git: `Sebastián Rosero <psroserob@estud.usfq.edu.ec>`, la confirmada por el usuario. `gh` no tiene sesión iniciada.
- `origin/main` = `5f4f76e`, el merge del PR #1 de `SebastianRKN/docs/initial-specification`.

| PR (API pública, 2026-12-01) | Base ← rama | Estado |
|---|---|---|
| #1 Base de trabajo del equipo | `main` ← `chore/repo-governance` | abierto |
| #2 Seis corridas NASA y MCP | `chore/repo-governance` ← `feat/catalogo-evidencia` | abierto |
| #3 Laboratorio, cuaderno y reto | `feat/catalogo-evidencia` ← `feat/laboratorio-jurado` | abierto |
| #4 Entrega para revisar en clase | `feat/laboratorio-jurado` ← `ci/entrega-hackaton` | abierto |

Ramas subidas sin PR, encadenadas sobre `ci/entrega-hackaton`:
1. `feat/motor-oxigeno`
2. `refactor/viewmodels`
3. `feat/ux-laboratorio`
4. `chore/hooks-agente`
5. `ci/seguridad-docs`

**Nada se ha unido a `main` salvo el PR #1 original.**

## 2. Verificaciones ejecutadas ahora (no son evidencias antiguas)

Node v26.13.1 y npm 11.20.0, en Windows.

| Comando | Resultado |
|---|---|
| `npm ci` | `added 204 packages, and audited 205 packages in 35s` · `found 0 vulnerabilities` |
| `npm run lint` | sin incidencias, código 0 |
| `npx tsc --noEmit` | código 0 |
| `npm run test:coverage` | `# tests 32` · `# pass 32` · `# fail 0` · líneas 97,35 %, ramas 89,61 %, funciones 88,89 % |
| `npm run build` | `✓ built in 1.18s` |
| `npm run test:e2e` | `12 passed (19.7s)` (escritorio y tablet emulados) |
| `npm audit` | `found 0 vulnerabilities` |
| Navegador integrado, 1280 × 800 | Comparador y simulación cargan; sin errores de consola |

**Advertencia sobre la cobertura.** El informe solo incluye los archivos que importan las pruebas de Node: `ollama.ts`, `research.ts`, `*.logic.ts`, `server.mjs` y `model.ts`. Quedan fuera `App.tsx`, `notebook.ts`, los hooks de ViewModel, `FlameViewport.tsx`, `SimulationLab.tsx` y el worker, que solo se ejercitan por E2E. El 97 % no representa la cobertura del proyecto completo.

## 3. Skills

| Pedida | Estado | Equivalente aplicado |
|---|---|---|
| `impeccable:*` (auditoría, finish reviewer, documenter) | **no instalada**; no aparece en el catálogo de plugins | Checklist manual (sección 5) |
| `emil:*` (interacción y animaciones) | no instalada; el plugin `audit-suite` (no habilitado) incluye `emil-design-engineering` | Checklist manual de movimiento |
| `taste-skill:design-taste-frontend` | no encontrada | — (la portada pública no está autorizada) |
| `frontend-design` | existe en el catálogo, **no habilitada** | Se ofreció su instalación al usuario |
| `dataviz`, `/code-review`, `/simplify`, `/security-review`, `run`, `update-config`, `skill-creator` | disponibles | Se usarán en sus fases |

## 4. Matriz por módulo

Estados: **C** = confirmado, **P** = parcial, **A** = ausente, **NC** = no comprobado.

| Módulo del prompt | Estado | Evidencia | Brecha | Severidad | Depende de | Fase |
|---|---|---|---|---|---|---|
| 1. Catálogo de investigaciones y corridas | **P** | `src/data/catalog.json`: 6 corridas (FLEX-005/006, SAFFIRE-I-1/III-1/IV-1/V-2) y 42 mediciones, 2 nulas. Cada valor tiene `sourceId`, y el localizador indica tabla, fila y página (`docs/fuentes-nasa.md`, `public/evidence/`). La prueba `catalog.test.mjs` verifica que cada `sourceId` resuelve. | No hay entidad **investigación/programa** separada de corrida. Faltan objetivo, hardware, geometría, sensores, método, incertidumbre, variables controladas o independientes, organización, año y fecha de consulta. Los valores son *strings* sin unidad normalizada ni fórmula. No hay esquema versionado validado (JSON Schema/Zod). | Alta | — | 1–2 |
| 2. Explorador y comparador | **P** | Comparador A/B con relaciones igual, cambió, sin par e incompatible (`research.ts`, `buildRows`). Filtros por texto, combustible, tipo y O₂ (`catalog.logic.ts`). | Solo compara **dos** registros. No filtra por presión, flujo, gravedad, hardware ni eje prevención/detección/supresión. Los avisos de comparabilidad existen (`comparisonScope`) pero no se validan con más estudios. | Media | Esquema (1) | 2 |
| 3. Escenarios de misión | **A** | — | No hay plantillas ISS, hábitat o vehículo con fuente o etiqueta `SUPUESTO DE ESCENARIO`. | Alta | Esquema y fuentes de atmósferas | 1–2 |
| 4. Ranking explicable | **A** | — | No hay ranking determinista, pesos ni desglose por variable. | Alta | Escenarios (3), esquema numérico (1) | 2 |
| 5. Panel de evidencia e insights | **P** | Fichas con fragmento, localizador, límites y enlace al PDF (`SourceView`). El asistente responde «no hay evidencia suficiente». | Las etiquetas actuales («Dato NASA», «Interpretación IA · recuperación local») no son el conjunto persistente pedido (`DATO PUBLICADO`, `RESULTADO DEL MODELO`, `RANKING`, `INTERPRETACIÓN DE IA` y `SUPUESTO`), ni existen como tipo en el código. | Media | — | 2 |
| 6. Laboratorio de simulación educativa | **P/C** | Dos cámaras con reloj común, WebGL con fallback Canvas probado en E2E, worker, contrato `SampleRequest`/`FramePair` (`docs/api.md`), extinción por O₂ y pruebas de invariantes (`model.test.ts`). Hay aviso de modelo educativo. | El motor no es Stable Fluids: es una superposición prescrita de parcelas gaussianas (documentado en `investigacion.md`). La flotación está **prescrita** (`√(g/9.81)`), así que la monotonía con g está garantizada por construcción. Las pruebas de orden Luna < Marte < Tierra son de caracterización, no validación. En microgravedad la cámara se ve como un **anillo** (borde luminoso con interior oscuro), lo que puede confundir frente a la foto NASA de una llama sólida y azulada. Falta medir el coste del render por separado. | Media | — | 3 |
| 7. Cuaderno de investigación | **P** | IndexedDB con pares A/B ordenados; sesión de cámara en `localStorage`. Probado en E2E. | No guarda filtros, notas del estudiante ni citas seleccionadas. No hay exportación. | Media | — | 2 |
| 8. IA opcional y MCP | **P** | La app funciona sin IA (E2E con red externa bloqueada). Ollama solo reordena ID validados. El MCP es de solo lectura, con Zod y prueba stdio (`catalog-mcp.test.mjs`). | No hay conjunto de preguntas etiquetadas ni métricas de recuperación. No hay comparación léxica frente a embeddings. El MCP no expone el **ranking**. No hay pruebas de prompt injection dentro de las fuentes. | Media | Ranking (4) | 5 |
| Backend / PostgreSQL | **A (justificado)** | `docs/arquitectura.md` lo reemplaza por IndexedDB para uso local. | Solo tiene sentido si se confirma un requisito multiusuario. | Baja | Decisión del equipo | 4 |
| CI y calidad | **P/C** | `.github/workflows/ci.yml`: lint, cobertura, hook, build, paquete y E2E. Más `npm audit` y Dependabot en `ci/seguridad-docs`. | Prettier no está configurado. La CI de las ramas nuevas no se ha visto correr: no hay PR abierto. La protección de `main` no está verificada (no se puede consultar sin `gh`). | Media | Autorización para abrir PRs | 6 |
| Seguridad | **P** | STRIDE en `docs/seguridad.md`, hooks del agente, permisos `contents: read`. | No hay CSP en el servidor de demo. `/security-review` no se ha ejecutado desde una sesión en este repositorio. | Media | — | 6 |
| Accesibilidad y UI | **P** | Contraste AA en 11 pares, `prefers-reduced-motion`, atajos anunciados, mínimo de 11 px (`evidencias/auditoria-accesibilidad.md`). | No hay `DESIGN.md`. No se probó con un lector de pantalla real. No hay estados de datos largos ni pruebas de «romper la UI». | Media | — | 6 |
| Afirmaciones sobre el reto | **P** | `docs/fuentes-nasa.md` cita la ficha del curso. | Falta verificar contra la página oficial el título («SI-Powered») y que no se sugiera participación ni aval NASA. | Media | — | 1 |

## 5. Checklist UX manual (sustituye a Impeccable)

- ✔ La jerarquía de la portada deja claro que es un comparador, y el modo jurado está a un clic.
- ✔ La simulación muestra escala, unidades, condiciones y aviso de modelo educativo.
- ✘ En microgravedad la llama se ve como un anillo hueco. Se recomienda revisar la paleta o el umbral de dibujo, o explicarlo en pantalla.
- ✘ No hay distinción visual sistemática entre los cinco tipos de dato que exige el prompt.
- ✘ No hay estados de vacío ni de error para un catálogo con más registros o con nombres largos.

## 6. Decisiones que necesitan al equipo

1. **Base de trabajo.** Seguir sobre la cadena sin unir (#1–#4 más C2–C6) o esperar a que se unan. Encadenar más trabajo aumenta el riesgo de conflictos.
2. **Alcance frente a plazo.** Los módulos 3 y 4 (escenarios y ranking) y la reestructuración del esquema son trabajo nuevo y grande. Hay que priorizar qué entra antes de la defensa.
3. **Backend.** Mantenerlo fuera mientras no haya un caso multiusuario.
