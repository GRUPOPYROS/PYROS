# Entrega para revisión

La rama que contiene el producto, las pruebas y la defensa es **ci/entrega-hackaton**. Las tres ramas son acumulativas. Parten del trabajo de gobernanza ya publicado por el equipo en `chore/repo-governance`. La especificación y sus escenarios entraron en el commit `b1314d2`, antes de la implementación.

## Estado en GitHub

La cuenta conectada fue `paugallardo-collab`. GitHub devolvió `viewerPermission: READ` y rechazó el push a `SebastianRKN/PYROS` con HTTP 403. Las ramas y sus commits están en el clon local. Para publicarlas en el repositorio original hace falta acceso de escritura para esa cuenta y aceptar la invitación si GitHub la solicita. La aprobación cruzada, los merges, las protecciones de rama y la publicación de la versión corresponden al equipo. [Repositorio](https://github.com/SebastianRKN/PYROS)

## Cambios preparados para los PR

| Rama de origen → base propuesta | Qué revisar | Cómo probar en esa rama |
|---|---|---|
| `feat/catalogo-evidencia` → `chore/repo-governance` | Especificación, tabla FLEX, trazabilidad de seis registros y dos herramientas MCP con entrada validada | `npm ci`, `npm test`, `npm run mcp:demo`. Contrastar FLEX-005 en la tabla IX local. |
| `feat/laboratorio-jurado` → `feat/catalogo-evidencia` | Cuaderno, comparación de magnitudes, respuestas con citas, modelo y control de las dos cámaras | `npm ci`, `npm test`, `npm run build`, `npm run preview`. Guardar dos pares, recargar y recuperar. Pulsar «Modo jurado», votar, revelar y pausar. |
| `ci/entrega-hackaton` → `feat/laboratorio-jurado` | Verificación E2E, CI, distribución, investigación y defensa | `npm ci`, `npm run lint`, `npm run test:coverage`, `node scripts/verificar-hook.mjs`, `npm run build`, `npx playwright install chromium`, `npm run test:e2e` y `npm run demo:pack`. Abrir el artefacto. |

Con los cambios apilados, revisar cada diferencia antes de integrar. La rama de gobernanza también necesita su revisión para que el conjunto llegue a `main`. Los revisores humanos pueden probar las dos primeras ramas por separado y comprobar la experiencia completa desde la última. Conviene que Sebastián contraste la implementación con las tablas originales y que Paula repita el recorrido de presentación desde la distribución descomprimida. Registrar sus observaciones bajo su propia identidad.

## Rúbrica y evidencia

| Rubro | Peso | Dónde se comprueba |
|---|---:|---|
| Proceso | 20 | [Requisitos](../spec/spec.md), [escenarios previos](../spec/scenarios.feature), commits y [bitácora](bitacora_ia.md). La revisión cruzada requiere la participación real del equipo. |
| Producto y arquitectura | 20 | [Decisiones y diagrama](arquitectura.md), [contratos](api.md), [vídeo del laboratorio](../evidencias/demo-jurado.webm). |
| Calidad y automatización | 15 | [Cobertura](../evidencias/calidad-unidad.txt), [Playwright](../evidencias/navegador.txt), [workflow y artefacto](../.github/workflows/ci.yml). |
| Agentes y MCP | 15 | [Cliente en ejecución](mcp.md), [traza](../evidencias/consulta-mcp.json), [rechazo controlado del hook](../evidencias/prueba-hook.txt). Vite comprueba los cambios de código durante el desarrollo mediante `handleHotUpdate`; el hook de Git examina lo preparado en el índice. |
| Seguridad | 10 | [Fronteras, permisos y datos locales](seguridad.md), [auditoría](../evidencias/auditoria-npm.json). |
| Investigación | 10 | [Pregunta, protocolo, resultados y límites](investigacion.md), [datos brutos](../evidencias/medicion-motor.json). |
| Documentación y defensa | 10 | [Guion de dos presentadores y preguntas](defensa.md), [retrospectiva](retrospectiva.md), [notas de la candidata](release-v1.0.md). |

## Restaurar desde el respaldo Git

El archivo `PYROS-entrega.bundle` junto al ZIP de la demo contiene el historial de las tres ramas. Desde la carpeta que contiene el archivo:

```sh
git clone -b ci/entrega-hackaton PYROS-entrega.bundle PYROS-revision
cd PYROS-revision
git branch -r
```

El clon principal ya tiene configurado como `origin` el repositorio en GitHub. En el clon restaurado desde el respaldo, `origin` apunta al propio bundle.
