# Arquitectura de PYROS v1.0

Una sola aplicación sirve la experiencia completa desde un portátil. En la defensa, un corte de internet permite seguir comparando las tablas, recuperar el cuaderno y ejecutar la simulación. El origen HTTP debe permanecer estable para recuperar la base del navegador.

```mermaid
flowchart LR
  V[Vistas React: App, Explorador, Escenarios, SimulationLab] --> VM[ViewModels: useComparison, useCatalog, useExplorer, useRanking, useScientist, useSimulation]
  VM --> D[src/data: schema · adapter · explore · ranking · sessions]
  D --> C2[(catalog.v2.json · scenarios.json)]
  VM --> L[Lógica pura *.logic.ts]
  VM --> R[Comparación y recuperación local]
  R --> C[(Catálogo NASA versionado)]
  VM --> DB[(IndexedDB)]
  VM --> W[Web Worker con reloj común]
  W --> M[Motor numérico TypeScript]
  M --> F[Campos de emisión y medidas]
  F --> G[WebGL o Canvas 2D]
  K[Cliente MCP] --> S[Servidor MCP stdio]
  S --> C
  R -. Orden opcional de citas .-> O[Ollama en localhost]
```

| Responsabilidad | Implementación | Decisión y consecuencia |
|---|---|---|
| Presentación (View) | Componentes React en `src/frontend/App.tsx` y `src/sim-engine/SimulationLab.tsx` | Solo pintan estado y llaman acciones. No guardan reglas de negocio. |
| Estado y acciones (ViewModel) | Hooks en `src/frontend/viewmodels/` | Patrón MVVM equivalente. `useComparison` gestiona el par A/B, el cuaderno y los avisos. `useCatalog` gestiona filtros y resultados. `useScientist` gestiona la pregunta, la respuesta y el orden opcional con Ollama. `useSimulation` gestiona la hipótesis, el reloj, las cámaras, las condiciones y la sesión. Las reglas están en funciones puras `*.logic.ts` probadas sin React (`test/frontend/viewmodels.test.ts`). Los cálculos de comparación y recuperación siguen en `research.ts`. |
| Acceso a datos | JSON curado + IndexedDB en `notebook.ts` | El JSON conserva identificadores estables por campo y por fuente. IndexedDB guarda los pares del estudiante en transacciones. El cuaderno pertenece a ese dispositivo, navegador y origen. |
| Motor y representación | `src/sim-engine` | La propuesta inicial planteaba un solucionador completo de fluidos. La v1 usa un modelo reducido de advección y difusión con flotación y pérdidas. Ambas cámaras comparten reloj, dominio y condiciones iniciales. El renderizador usa el campo calculado con WebGL y dispone de una proyección Canvas. |
| Interpretación | Recuperación por intención y variable en el par activo | Presenta evidencia acotada, con citas navegables y una respuesta de insuficiencia. El modo opcional pide al modelo local ordenar identificadores conocidos. El cliente conserva los fragmentos originales. |
| Interoperabilidad | SDK MCP sobre stdio en `src/mcp-server` | Dos operaciones consultan el mismo catálogo de la app mediante el protocolo. Se comprueban con cliente y servidor en procesos separados. |

**Elección de la pila.** React, TypeScript y Vite conservan la base propuesta y permiten distribuir un artefacto web. Para esta versión de un solo usuario, IndexedDB y búsqueda local reemplazan el servicio FastAPI/PostgreSQL/pgvector previsto. Esto elimina la configuración de Docker y de un servidor de inferencia para dar clase. El costo es la falta de sincronización entre alumnos y una recuperación limitada a los datos curados. El servidor web de la distribución sirve archivos estáticos sobre loopback. El uso de WebGL directo evita añadir una biblioteca de escena para dos vistas fijas.

**Decisión científica.** El cociente alto/ancho depende de la malla y del umbral de emisión. Un ensayo de difusión de una gota y la fotografía de dos velas aportan observaciones distintas. La comparación NASA y las dos simulaciones tienen etiquetas, métricas y fuentes propias. Ver [investigación y método](investigacion.md).
