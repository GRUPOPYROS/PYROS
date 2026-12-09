# Entrega de PYROS v2.1

PYROS v2.1 se entrega en la rama `main` del [repositorio público](https://github.com/GRUPOPYROS/PYROS). Para la demo están disponibles el [ZIP de v2.1](https://github.com/GRUPOPYROS/PYROS/releases/download/v2.1/pyros-v2.1.zip), el [guion de defensa](defensa.md) y el [video de respaldo](../evidencias/demo-recorrido.webm). El [release `v1.0`](https://github.com/GRUPOPYROS/PYROS/releases/tag/v1.0) que pide la consigna también incluye su propio ZIP. [Notas de v2.1](release-v2.1.md) · [Notas de v2.0](release-v2.md)

## Estado en GitHub

El repositorio es público y vive en la organización del equipo, GRUPOPYROS (antes estaba en la cuenta de Paula; GitHub redirige los enlaces antiguos). La integración la hizo el agente (Claude Code) con la autorización que el equipo registró en [AGENTS.md](../AGENTS.md) el 7 de diciembre de 2026: revisar los PR, fusionarlos en `main` con la CI en verde, reapuntar los PR apilados, cambiar la rama por defecto, borrar las ramas ya fusionadas y publicar el release. Cada revisión del agente está publicada como comentario propio en su PR y registrada en la [bitácora](bitacora_ia.md); ninguna figura como aprobación de Paula ni de Sebastián.

`main` es la rama predeterminada y está protegida. GitHub exige el control `verificar`. La ejecución de `main` comprobada durante el cierre incluye el build de la demo y el informe de cobertura. [Ejecución y artefactos](https://github.com/GRUPOPYROS/PYROS/actions/runs/48105892208)

**Revisión cruzada.** Paula informó el 8 de diciembre de 2026 que ella y Sebastián revisaron el trabajo del otro y quedaron conformes. Al cierre de esta revisión documental, GitHub mostraba commits y PRs de ambos integrantes y ninguna revisión formal registrada. [Historial de PRs](https://github.com/GRUPOPYROS/PYROS/pulls?q=is%3Apr) · [Registro en la bitácora](bitacora_ia.md#2026-12-08--codex--cierre-documental-de-la-entrega)

Los PR #36 a #43 siguen en ramas de trabajo al cierre documental. Sus cambios se pueden consultar desde cada PR. La demo que acompaña la entrega corresponde al ZIP publicado. [PRs abiertos](https://github.com/GRUPOPYROS/PYROS/pulls)

Orden de integración de la v2.0, cada PR comparado con el anterior:

1. [Producto v2: servicio, IA, datos PSI, laboratorio 3D, tema y Pyro](https://github.com/GRUPOPYROS/PYROS/pull/18) (`feat/producto-v2`).
2. [Centro de inteligencia SI y cierre de pendientes](https://github.com/GRUPOPYROS/PYROS/pull/19) (`feat/centro-si`).
3. [Inicio «Órbita», rutas por hash y cierre de la v2.0](https://github.com/GRUPOPYROS/PYROS/pull/20) (`feat/home-orbita`).

Después de v2.0, cada PR contra `main`:

| PR | Qué cambió | Requisitos |
| --- | --- | --- |
| [#21](https://github.com/GRUPOPYROS/PYROS/pull/21) | Release v2.0 y verificación desde un clon limpio | — |
| [#22](https://github.com/GRUPOPYROS/PYROS/pull/22), [#23](https://github.com/GRUPOPYROS/PYROS/pull/23) | Ingesta de las 20 tablas experimentales originales de PSI | RF-17, RF-18, RF-39 |
| [#25](https://github.com/GRUPOPYROS/PYROS/pull/25) | Experiencia NASA y diseño Glaciar | RNF-12 |
| [#26](https://github.com/GRUPOPYROS/PYROS/pull/26), [#29](https://github.com/GRUPOPYROS/PYROS/pull/29) | Retiro del modo jurado | RF-42 |
| [#27](https://github.com/GRUPOPYROS/PYROS/pull/27) | Chat de Pyro sobre los datos NASA | RF-43 |
| [#28](https://github.com/GRUPOPYROS/PYROS/pull/28) | Objetivos del reto: relevancia por hábitat, datos para modelado y atmósfera lunar | RF-44 a RF-46 |
| [#30](https://github.com/GRUPOPYROS/PYROS/pull/30) | Controles de seguridad, aplicaciones en la Tierra e interpretación sin servidor | RF-47 a RF-49 |
| [#31](https://github.com/GRUPOPYROS/PYROS/pull/31) | Inicio Glaciar con esfera contextual y carrusel con gestos | RF-50 |
| [#32](https://github.com/GRUPOPYROS/PYROS/pull/32) | Pyro explica en español, sin voz y con burbujas de 4 s | RF-51, RF-52 |
| [#33](https://github.com/GRUPOPYROS/PYROS/pull/33) | HUD del laboratorio 3D que no tapa la escena | RNF-16 |
| [#34](https://github.com/GRUPOPYROS/PYROS/pull/34) | Análisis SI en pestañas con «Lo esencial», Pyro responde lo general y versión 2.1 | RF-53, RF-54 |

La historia de la v1.0 (gobernanza, catálogo y MCP, laboratorio y jurado, integración) se conserva en los PR #1 a #4 y en las [notas de la candidata v1.0](release-v1.0.md).

## Rúbrica y evidencia

| Rubro | Peso | Dónde se comprueba |
|---|---:|---|
| Proceso | 20 | [Requisitos RF-01 a RF-54 y RNF-01 a RNF-16](../spec/spec.md) con su tabla de trazabilidad, [escenarios BDD](../spec/scenarios.feature) escritos antes del código, commits por fase con Conventional Commits, PR con plantilla y la [bitácora de IA](bitacora_ia.md) con errores detectados. TDD con salida real del caso rojo y del verde: por ejemplo [inicio rojo](../evidencias/tdd-inicio-rojo.txt) y [verde](../evidencias/tdd-inicio-verde.txt), [Pyro en el inicio rojo](../evidencias/tdd-pyro-inicio-rojo.txt) y [verde](../evidencias/tdd-pyro-inicio-verde.txt), [mutación de la voz de Pyro](../evidencias/tdd-voz-pyro-mutacion.txt), [Análisis SI en pestañas rojo](../evidencias/tdd-analisis-rojo.txt) y [verde](../evidencias/tdd-analisis-verde.txt), [respuestas de Pyro rojo](../evidencias/tdd-pyro-respuestas-rojo.txt) y [verde](../evidencias/tdd-pyro-respuestas-verde.txt), [HUD 3D rojo](../evidencias/tdd-hud-3d-rojo.txt) y [verde](../evidencias/tdd-hud-3d-verde.txt). |
| Producto y arquitectura | 20 | [Arquitectura](arquitectura.md), [contratos](api.md), [modelo de datos](modelo-datos.md), [ADR](adr/), [sistema visual](../DESIGN.md). Capturas del inicio: [escritorio](../evidencias/orbita-escritorio.png), [tableta](../evidencias/orbita-tablet.png), [móvil](../evidencias/orbita-movil.png), [detalle de un programa](../evidencias/orbita-detalle.png) y [tema oscuro](../evidencias/orbita-oscuro.png). Análisis SI en pestañas: [Resumen en escritorio](../evidencias/analisis-resumen-1440.png) y [en móvil](../evidencias/analisis-resumen-390.png). Pyro: [respuestas citadas](../evidencias/pyro-chat-respuestas.png). Laboratorio 3D: [HUD en escritorio](../evidencias/hud-3d-escritorio.png). |
| Calidad y automatización | 15 | [CI en verde con cobertura y paquete de la demo](https://github.com/GRUPOPYROS/PYROS/actions/runs/48105892208), [E2E de v2.1 en escritorio y tableta](../evidencias/v21-e2e.txt) y [workflow de CI](../.github/workflows/ci.yml). |
| Agentes y MCP | 15 | [Servidor MCP y cliente](mcp.md), [salida del cliente](../evidencias/final-mcp-demo.txt), [traza](../evidencias/consulta-mcp.json), [hook de Git](../evidencias/final-hook.txt) y [hooks del agente](../evidencias/hooks-agente.txt). |
| Seguridad | 10 | [Fronteras, permisos y datos](seguridad.md), [auditoría de dependencias](../evidencias/auditoria-npm.json). Sin `GOOGLE_CLIENT_ID`, Cuenta lo explica y no carga Google (prueba E2E «RF-26»). |
| Investigación | 10 | [Pregunta, protocolo y resultados](investigacion.md), [datos brutos](../evidencias/medicion-motor.json), [inventario PSI y límites](inventario-datos.md), [evaluación de la IA](../evidencias/evaluacion-ia-llama3.2-3b.json). |
| Documentación y defensa | 10 | [README](../README.md), [guion de defensa](defensa.md), [video de respaldo](../evidencias/demo-recorrido.webm), [retrospectiva](retrospectiva.md) y [notas de v2.1](release-v2.1.md). |

## Límites de la verificación

- **Docker.** `docker compose build` no se pudo ejecutar en el equipo de la entrega: el daemon respondió con error 500 y la composición exige variables de entorno ([salida](../evidencias/final-docker.txt)).
- **Dispositivos reales.** Tableta y móvil se probaron con emulación de viewport en Chromium; no hubo prueba en un dispositivo físico ni con lector de pantalla.
- **Catálogo.** Queda pendiente un contraste manual completo de los valores frente a los PDF originales.
- **Umbral de extinción del simulador.** El corte en 16 % de O₂ sigue siendo un umbral educativo con fuente PENDIENTE para una mecha ([auditoría del motor](auditoria-motor.md)); no se presenta como dato de la NASA.
- **Respuestas de Pyro.** Se comprobaron con las pruebas RF-43 a RF-54 y con una batería de 31 preguntas que ejecutó el agente; no hubo una prueba con usuarios ni con el jurado.
