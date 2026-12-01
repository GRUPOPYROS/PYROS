# Análisis de viabilidad técnica y científica — PYROS

> **Estado:** borrador para revisión del equipo. Documento previo a la especificación SDD (`spec/spec.md`).
> **Fecha:** 2026-12-01
> **Elaborado con:** asistente de IA (Claude Code), pendiente de verificación manual por el equipo. Registrar su revisión en `docs/bitacora_ia.md`.
> **Fuentes base:** `Proyecto_Final.pdf` (USFQ, 2026-10), `SpaceApps2026_Datos_y_Enlaces_de_Descarga.pdf` (pp. 30–31) y las fuentes web citadas al final.

---

## 0. Conclusión

PYROS es viable como proyecto académico y de portafolio con tres condiciones:

1. El simulador es un **modelo educativo 2D bien definido**, renderizado en una escena 3D. No es CFD 3D.
2. El **calendario** se trata como el riesgo principal y el MVP se fija desde ya.
3. La validación científica se basa en **tendencias cualitativas y semicuantitativas**, no en predicciones numéricas.

Estado del repositorio al redactar este documento: solo el commit inicial (`README.md`, `LICENSE`). No hay implementación ni datos descargados.

## 1. Calendario y condiciones del curso

Hitos de `Proyecto_Final.pdf`:

| Semana | Hito |
|---|---|
| 10–11 | `docs/propuesta.md` y enlace al repositorio |
| 12 | Aprobación del tema y del MVP |
| 13 | `spec/`, `docs/arquitectura.md`, `AGENTS.md` |
| 14 | Esqueleto funcionando con CI y primera integración MCP |
| 15 | Revisión de avance |
| 16 | Defensa, release `v1.0`, demo en vivo |

**Pendiente:** confirmar en el aula virtual la semana actual. El proyecto se hace en pareja y ambos integrantes necesitan commits, PRs y revisiones propias.

## 2. Pila tecnológica

| Decisión | Veredicto |
|---|---|
| React + TypeScript + Vite | Adecuado: web, testeable (Vitest/Playwright), build web como artefacto de CI. |
| Three.js + React Three Fiber | Adecuado para el laboratorio 3D, cámara orbital y renderizado volumétrico. |
| WebGL 2 + GLSL | Suficiente para el renderizado. |
| WebGPU | Fuera del MVP por compatibilidad y complejidad. Posible mejora futura. |
| Flutter | No se usa; se justifica en `docs/arquitectura.md` (el PDF lo permite). |

### Decisión clave: motor físico separado del renderizado

- `sim-engine`: paquete TypeScript puro, sin DOM ni GPU, ejecutado en un **Web Worker** con paso de tiempo fijo y **determinista**.
- Three.js solo visualiza los campos que calcula el motor.
- Beneficios: TDD real en CI (sin GPU), código explicable en la defensa y separación explícita entre representación gráfica y modelo físico.
- La física **no** va en el backend Python, porque la interactividad en vivo exige latencia mínima. Python se encarga de los datos, la persistencia, la API y el RAG.

## 3. Modelo de combustión y fluidos

| Opción | Evaluación |
|---|---|
| Partículas/sprites con shaders | Solo apariencia; no es física. Se admite como capa visual. |
| **Stable Fluids (Stam, 1999), malla euleriana semilagrangiana** | **Recomendado.** Estable con cualquier paso de tiempo, documentado y explicable. |
| Lattice Boltzmann | Válido, pero más difícil de acoplar y explicar. |
| SPH | Inadecuado para gases de llama. |
| NIST FDS / OpenFOAM | CFD real pero offline; solo como referencia. |

### Modelo propuesto para el MVP (malla 2D de ~128×256)

1. **Velocidad:** advección, proyección de presión (incompresible, baja Mach) y flotación de Boussinesq `f_b ∝ g·β·(T − T∞)`. Con g → 0 la flotación desaparece y la llama pasa a ser difusiva y casi esférica.
2. **Química:** fracción de mezcla Z con química infinitamente rápida (Burke–Schumann). La concentración de O₂ define la Z estequiométrica.
3. **Temperatura:** liberación de calor en la zona de reacción, difusión y **pérdida radiativa** (clave para la extinción en microgravedad).
4. **Hollín/humo:** escalar pasivo advectado con fuente empírica, **declarado como cualitativo**.
5. **Flujo forzado:** condición de entrada configurable, que permite observar la "sombra de oxígeno".

**Visualización:** escena y cámara 3D; campo físico 2D (axisimétrico o plano) presentado en volumen. Un solver 3D en GPU sería trabajo de la v2 y debe indicarse en la UI.

**Límites explícitos:** el modelo no predice temperaturas absolutas precisas, tasas de propagación por material, toxicidad ni incendios reales.

## 4. Física de los cuatro entornos

La gravedad y la atmósfera son **variables independientes**.

| Entorno | g (m/s²) | Atmósfera interior (preset) | Exterior |
|---|---|---|---|
| Tierra | 9,81 | 101,3 kPa, 21 % O₂ | — |
| Espacio (ISS) | ≈0 (residual 10⁻⁶–10⁻⁴ g) | 101,3 kPa, 21 % O₂ | Vacío |
| Luna | 1,62 | 101 kPa / 21 % O₂ y 56,5 kPa (8,2 psia) / 34 % O₂ | Vacío |
| Marte | 3,71 | Hipótesis: igual a la "atmósfera de exploración"; no hay estándar oficial | ~0,6 kPa, ~95 % CO₂ |

**Pendiente:** citar los valores de gravedad desde las NASA Planetary Fact Sheets antes de fijarlos como parámetros.

**Motivación científica:** el experimento **FM2 (Flammability of Materials on the Moon)** de NASA parte de que modelos y experimentos previos sugieren que algunos materiales pueden arder con **menos oxígeno en gravedad lunar** que en la Tierra. Sus condiciones planificadas son 21 % O₂ a 14,7 psia y 34 % O₂ a 8,2 psia. FM2 todavía no ha publicado datos, así que se cita como **motivación, no como validación**. Las fuentes de NASA no coinciden en el vehículo de lanzamiento.

## 5. Datos de NASA PSI

- PSI aparece en el **AWS Open Data Registry** (bucket `nasa-psi`, acceso `--no-sign-request`, sin restricciones de uso según el registro). Esto matiza la nota del PDF sobre un posible registro. **Pendiente de verificar el contenido.**
- **Prioridad para la validación:**
  1. **BASS / BASS-II:** propagación de llama sobre sólidos con flujo y O₂.
  2. **Saffire IV–VI:** O₂ entre 22 y 31 % y presión entre 54 y 100 kPa; efecto del flujo y "sombra de oxígeno"; resultados en NTRS.
  3. **ACME:** llamas gaseosas de difusión (forma de la llama).
- **Solo para el catálogo:** FLEX/FLEX-2 (gotas) y CFI (llamas frías), cuya física queda fuera del modelo.
- **Estrategia:** 2–3 **casos de validación por tendencias** (relación de aspecto de la llama entre 1 g y µg, dependencia de la propagación con el flujo y umbral de extinción frente al O₂). Cada caso se documenta como cumple / no cumple con su orden de magnitud.

## 6. Riesgos

| Riesgo | Tipo | Mitigación |
|---|---|---|
| Calendario | Proyecto | MVP recortado; el simulador primero. |
| Alcance excesivo | Proyecto | Ver sección 8. |
| Sobreafirmación científica | Científico | Avisos en la UI; separar dato NASA, resultado del modelo e interpretación de IA. |
| Datos PSI heterogéneos | Datos | Curar a mano 4–6 experimentos con procedencia. |
| Rendimiento en hardware modesto | Técnico | Malla adaptable; física en CPU/Worker. |
| WebGL difícil de probar en CI | Calidad | Pruebas sobre el motor puro y un smoke test E2E con Playwright. |
| Ollama no disponible en CI | Técnico/IA | Interfaz `LLMProvider` con mock y modo solo recuperación. |
| Prompt injection desde documentos | Seguridad | Contexto delimitado, LLM sin herramientas, citas obligatorias. |
| Licencias de medios NASA | Legal | Verificar cada recurso antes de incluirlo. |

## 7. Contradicciones y decisiones pendientes

1. El reto pide como entregable principal un **dashboard con IA**; PYROS centra el simulador. Por eso el Módulo B (catálogo y comparación de experimentos reales) **no se recorta**.
2. **Investigación:** se propone como principal la simulación de fluidos (Stable Fluids en Web Worker) y el RAG como secundaria.
3. **MVVM en React:** el patrón equivalente son hooks o un store (p. ej. Zustand) como ViewModel y componentes como View. Se documenta en `arquitectura.md`.
4. **Bloque avanzado:** se propone usar **hooks de calidad y seguridad**; el Skill propio queda como opcional.
5. **"Live" frente a TDD:** se concilian con un motor determinista.
6. El título del reto dice "SI-Powered" en el PDF del curso. Verificar en la página oficial si debería ser "AI-Powered".

## 8. MVP propuesto (v1.0)

**Incluido:**
- **Simulation Lab:** motor 2D con vista 3D; 4 presets con g, P, O₂, T y flujo editables en vivo; 2–3 combustibles como parámetros documentados; iniciar, pausar, reiniciar y velocidad; comparación de dos escenarios lado a lado; guardado e historial.
- **Research Center:** catálogo curado de 4–6 experimentos con procedencia y unidades; filtros por combustible, O₂ y tipo de llama; enlaces a las fuentes originales.
- **AI Scientist mínimo:** RAG sobre 10–20 documentos públicos de NASA con citas; Ollama opcional y modo solo recuperación como respaldo.
- **Backend:** FastAPI + PostgreSQL/pgvector (Docker Compose; *service container* en GitHub Actions).
- **MCP:** servidor propio (p. ej. FastMCP) que expone el catálogo de experimentos.

**Fuera de v1.0:** solver 3D en GPU, química de Arrhenius, importación automática de PSI, análisis de video, autenticación de usuarios.

## 9. Arquitectura preliminar

```mermaid
flowchart LR
  subgraph Frontend[React + TS]
    UI[Vistas / R3F] --> VM[ViewModels: hooks/stores]
    VM --> W[Web Worker]
    W --> ENG[sim-engine TS puro]
  end
  VM -->|REST JSON| API[FastAPI]
  API --> APP[Casos de uso]
  APP --> DOM[Dominio: Experimento, Escenario, Entorno]
  APP --> REPO[Repositorios SQLAlchemy] --> DB[(PostgreSQL + pgvector)]
  APP --> RAG[Servicio RAG] --> LLM[LLMProvider: Ollama / Mock]
  MCP[Servidor MCP PYROS] --> APP
```

Estructura sugerida: `src/frontend`, `src/sim-engine`, `src/backend`, `src/mcp-server`, junto con la estructura documental del curso.

## 10. Investigación pendiente

1. Semana actual del curso e integrantes del equipo.
2. Contenido y formatos del bucket `nasa-psi` para BASS, Saffire y ACME.
3. Valores de gravedad y atmósfera con cita oficial; existencia de un estándar de atmósfera para hábitats marcianos.
4. Papers de Saffire en NTRS, para definir los casos de validación.
5. Modelo de embeddings local adecuado para textos científicos.
6. Estado de FM2 (vehículo, fecha y disponibilidad futura de datos).
7. Rendimiento del motor 2D en el hardware de ambos integrantes.

## Fuentes

- Stam, J. (1999). *Stable Fluids*. SIGGRAPH '99. (Pendiente de enlazar la versión oficial.)
- NASA — Flammability of Materials on the Moon (FM2): https://www.nasa.gov/glenn/glenn-expertise-space-exploration/physical-sciences-program/combustion-science/flammability-of-materials-on-the-moon-fm2/
- Ferkul et al., LPSC 2026 (NTRS): https://ntrs.nasa.gov/api/citations/20260001966/downloads/Ferkul-Lunar%20and%20Planetary%20Science%20Conf%202026%20v2.pdf
- NASA PSI en AWS Open Data Registry: https://registry.opendata.aws/nasa-psi
- Saffire, ICES 2021 (NTRS): https://ntrs.nasa.gov/citations/20210011521
- Saffire VI, ICES 2024 (NTRS): https://ntrs.nasa.gov/citations/20240002981
- Saffire, ICES 2026 (NTRS): https://ntrs.nasa.gov/api/citations/20260001992/downloads/ICES%20Saffire%202026%2005%2004%20b.pdf
- PSI — búsqueda de combustión: https://psi.nasa.gov/physci/repo/search?q=combustion
