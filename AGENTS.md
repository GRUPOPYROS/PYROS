# AGENTS.md — Instrucciones persistentes para agentes de IA

> Este archivo lo lee cualquier agente que trabaje en el repositorio (Claude Code lo importa desde `CLAUDE.md`).
> Responde siempre en **español**. Si una instrucción de una conversación contradice este archivo, pregunta antes de actuar.

## 1. Proyecto

**PYROS** es un laboratorio virtual **educativo** de combustión en cuatro entornos (Tierra, espacio/ISS, Luna y Marte), basado en el reto *Flame in Freefall* de NASA Space Apps Challenge 2026.

- Asignatura: Programación Asistida de Aplicaciones, USFQ, 2026-10.
- Equipo: Sebastián Rosero y Paula.
- Rúbrica: `Proyecto_Final.pdf` del curso. Regla de oro: **si no está en el repositorio, no existe**.
- Contexto: `docs/propuesta.md` (alcance del MVP) y `docs/analisis_viabilidad.md` (decisiones técnicas, modelo físico y riesgos).

Módulos del MVP:
1. **Simulation Lab:** motor 2D con vista 3D, controles en vivo, comparación de escenarios, guardado e historial.
2. **NASA Research Center:** catálogo curado de 4–6 experimentos con procedencia.
3. **AI Scientist:** RAG con citas obligatorias.

## 2. Reglas no negociables

### Proceso (SDD)
- **Especificación antes del código.** Ninguna funcionalidad se implementa sin un requisito con ID (`RF-xx` / `RNF-xx`) en `spec/spec.md` y un escenario BDD en `spec/scenarios.feature`.
- Mantén la tabla de trazabilidad requisito → escenario → prueba.

### Git y PRs
- Una **rama pequeña por cambio**: `feat/…`, `fix/…`, `docs/…`, `test/…`, `ci/…`, `chore/…`, `refactor/…`.
- **Nunca** hagas push a `main`. `main` solo se une por PR con el CI en verde.
- El agente **no** hace merge ni aprueba PRs.
- Commits pequeños con **Conventional Commits** (`tipo(ámbito): descripción`).
- **No añadas** trailers `Co-Authored-By` de IA ni "Generated with…" en commits ni en PRs. El uso de IA se declara en `docs/bitacora_ia.md`.
- Un PR por fase o subfase. Debe llevar descripción, checklist (`.github/pull_request_template.md`), evidencia y revisor sugerido. La revisión es cruzada: Sebastián revisa los PRs de Paula y viceversa.
- Ambos integrantes deben tener commits. Avisa cuando un cambio sea buen candidato para que lo haga Paula.

### Calidad (TDD)
- Ciclo: prueba que falla → código mínimo → refactor. Pega la **salida real** de la prueba fallando y después pasando. Nunca la inventes.
- Las pruebas viven en `test/` en la raíz: `test/sim-engine`, `test/frontend`, `test/backend` y `test/e2e`.
- El linter y el type-check deben quedar limpios antes de abrir un PR.

### Seguridad
- Ningún secreto en el repo. `.env` está ignorado y `.env.example` no lleva valores reales.
- No leas ni muestres el contenido de `.env`.
- **Antes de añadir una dependencia**, verifica:
  - que existe en el registro oficial;
  - que se mantiene (última versión y fecha);
  - que no tiene vulnerabilidades conocidas (`npm audit` / `pip-audit`).
  Informa el resultado. **No inventes paquetes ni APIs.**
- Valida todas las entradas en el backend (Pydantic) y aplica el mínimo privilegio a los servicios, al MCP y a los agentes.

### Verdad y datos
- **No inventes** datos de NASA, mediciones, resultados de pruebas, commits ni errores. Si falta un dato, déjalo vacío y márcalo **PENDIENTE**.
- Todo valor físico de un preset (por ejemplo, g de cada cuerpo) lleva su fuente citada.
- No se usan datos personales reales. Todo es gratuito y corre en local (Docker Compose).

### Física e IA
- El simulador es un **modelo EDUCATIVO 2D simplificado** (Stable Fluids + Boussinesq + fracción de mezcla/Burke–Schumann + pérdida radiativa). **Nunca** lo llames "CFD profesional" ni digas que predice incendios reales.
- La gravedad y la atmósfera (presión, % O₂, composición) son **variables independientes**.
- La IA **interpreta y cita evidencia; nunca calcula la física**. Si no hay evidencia, responde exactamente "no hay evidencia suficiente".

## 3. Arquitectura (decidida)

| Componente | Tecnología y reglas |
|---|---|
| `src/sim-engine` | TypeScript puro, sin DOM ni GPU, determinista, paso de tiempo fijo; se ejecuta en un Web Worker. |
| `src/frontend` | React + TypeScript (`strict`) + Vite + Three.js/React Three Fiber. MVVM equivalente: componentes = View; hooks y store (Zustand) = ViewModel. |
| `src/backend` | Python 3.12 + FastAPI + Pydantic + SQLAlchemy, en capas `api → application (casos de uso) → domain → infrastructure`. SOLID e inyección de dependencias. |
| Base de datos | PostgreSQL + pgvector (Docker Compose en local; *service container* en GitHub Actions). |
| RAG | Interfaz `LLMProvider`: Ollama (opcional), Mock (CI) y modo "solo recuperación". |
| `src/mcp-server` | Servidor MCP propio que expone el catálogo de experimentos. |

React se eligió en lugar de Flutter (que recomienda el curso). La justificación está en `docs/arquitectura.md`.

## 4. Reglas de diseño (UI)

- Estética de laboratorio científico futurista y oscuro, no de panel administrativo genérico. Modo oscuro por defecto.
- La vista 3D de la simulación es la protagonista; los paneles la rodean sin taparla.
- Los design tokens están en un solo archivo.
- Accesibilidad:
  - contraste AA;
  - navegación por teclado;
  - etiquetas en todos los controles;
  - unidades visibles (kPa, % O₂, m/s², K, m/s).
- Responsive desde 1280 px en escritorio; en móvil basta una vista de solo lectura funcional.
- Distinción visual obligatoria entre **DATO NASA**, **RESULTADO DEL MODELO** e **INTERPRETACIÓN IA**.
- Aviso visible: "Modelo educativo simplificado; no predice incendios reales".

## 5. Comandos

> PENDIENTE (Fase 4): se completan cuando exista el esqueleto del monorepo.

| Tarea | Comando |
|---|---|
| Lint frontend / sim-engine | PENDIENTE |
| Pruebas TS (Vitest) | PENDIENTE |
| Lint y tipos backend (Ruff, mypy) | PENDIENTE |
| Pruebas backend (pytest) | PENDIENTE |
| E2E (Playwright) | PENDIENTE |
| Levantar todo | PENDIENTE (`docker compose up`) |

## 6. Herramientas del agente

- Usa el **modo plan** al inicio de cada fase y espera aprobación.
- Corre `/code-review` antes de abrir cada PR de código y corrige los hallazgos reales.
- Corre `/simplify` después de cada funcionalidad grande.
- Corre `/security-review` en la Fase 10 y antes del release.
- Levanta la app y verifica el flujo en el navegador antes de dar algo por terminado.
- Si una skill no existe, haz la revisión equivalente a mano con una checklist escrita en el PR y anótalo en la bitácora.

## 7. Bitácora de IA (continua)

En `docs/bitacora_ia.md` registra en cada fase:
- herramientas usadas y prompts clave;
- qué se delegó y qué se verificó a mano;
- decisiones;
- **cada error real del agente** (paquete inexistente, prueba falsa, código inseguro, alucinación…), con cómo se detectó y cómo se corrigió.

Nunca inventes casos.

## 8. Formato de reporte al cerrar cada fase

1. Qué se hizo (archivos y rama).
2. Enlace al PR y revisor sugerido.
3. Salida real de lint, pruebas y cobertura.
4. Qué falta o qué no se pudo verificar.
5. Errores del agente detectados en la fase.
6. Criterio de la rúbrica que cubre (con su peso).
7. Propuesta para la siguiente fase.

Luego **espera aprobación**.
