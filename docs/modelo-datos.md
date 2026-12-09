# Modelo de datos científico (esquema 2.0.0)

La aplicación, la API y el servidor MCP usan [el catálogo v2](../src/data/catalog.v2.json). Su estructura se define en [el esquema Zod](../src/data/schema.ts) y se comprueba con [pruebas de esquema](../test/frontend/schema.test.ts). El [adaptador](../src/data/adapter.ts) transforma sus corridas para el comparador. El catálogo surgió de una [migración única](../scripts/migrar-catalogo-v2.mjs) desde la versión anterior, que se conserva como [dato de prueba](../test/fixtures/catalog-v1.json).

```mermaid
erDiagram
  INVESTIGACION ||--o{ CORRIDA : agrupa
  INVESTIGACION }o--o{ FUENTE : "se documenta en"
  CORRIDA ||--|{ MEDICION : registra
  MEDICION }o--|| FUENTE : "procede de"
  ESCENARIO ||--|{ PARAMETRO : define
  PARAMETRO }o--o| FUENTE : "procede de (o SUPUESTO)"

  INVESTIGACION { string id string name string program string objective "null = no reportado" string platform string hardware "null" enum[] fireSafetyAxes "prevencion|deteccion|supresion" }
  CORRIDA { string id string investigationId string fuel string geometry "null" string type string summary string limitation string[] sensors "null" string method "null" }
  MEDICION { string key enum role "condition|observation" enum design "controlled|varied|null" string value "original, null = no reportado" string unit "original" string uncertainty "null" string sourceId literal kind "DATO PUBLICADO" object normalized "value, unit, conversion | null" }
  FUENTE { string id string title string organization int year string documentId string locator "tabla, fila, página" url url "https" date accessed "null = PENDIENTE" string localUrl "null" string excerpt }
  ESCENARIO { string id string name int version string description }
  PARAMETRO { number value string unit string sourceId "null" bool assumption }
```

## Reglas que el esquema hace cumplir

| Regla | Dónde |
|---|---|
| ID únicos de investigación, corrida y fuente; mediciones únicas por `rol:clave` dentro de cada corrida | `catalogSchema.superRefine` |
| Toda `sourceId` (de medición o de investigación) existe; toda corrida apunta a una investigación existente | `superRefine` |
| `normalized` solo con un valor numérico; la conversión debe coincidir con la unidad original y reproducir el valor (tolerancia 1e-9) | `superRefine` + `CONVERSIONS` |
| Las URL de fuente son `https`; `accessed` es una fecha ISO o `null` | `sourceSchema` |
| `kind` de una medición del catálogo solo puede ser `DATO PUBLICADO` | `measurementSchema` |
| Un parámetro de escenario sin `sourceId` debe declarar `assumption: true` (SUPUESTO DE ESCENARIO) | `scenarioSchema` |

## Conversiones registradas

| ID | De → a | Fórmula |
|---|---|---|
| `mmHg->kPa` | mmHg → kPa | kPa = mmHg × 101.325 / 760 |
| `kPa->kPa` | kPa → kPa | identidad |
| `%mol->%` | % mol → % | fracción molar en porcentaje (identidad) |
| `cm/s->m/s` | cm/s → m/s | m/s = cm/s ÷ 100 |

Se normalizan presión, oxígeno y flujo porque las necesita el ranking (RF-12). Las longitudes, los tiempos y los diámetros conservan solo su unidad original: compararlos entre gotas y tejidos no tiene sentido físico.

## Lo que la migración dejó en `null` (PENDIENTE de verificar con la fuente)

- `hardware`, `geometry`, `sensors`, `method` y `uncertainty` de todas las corridas. Las tablas citadas no los incluyen en las filas usadas. Hay que leerlos en el cuerpo de cada documento y citar su página.
- `design` (controlada o variada) de cada medición. Las filas no dicen qué variable se fijó por diseño. Inferirlo sería una interpretación, no un dato publicado.
- `accessed` de las fuentes NTRS. La fecha de consulta original de Paula no está registrada. Solo la página del reto tiene fecha (2026-12-01).

## Componentes

```mermaid
flowchart LR
  JSON[(catalog.v2.json)] --> S[schema.ts · parseCatalog]
  S --> VM[ViewModels]
  S --> MCP[Servidor MCP de solo lectura]
  S --> RK[Ranking determinista · Fase 2]
  ESC[(escenarios versionados · Fase 2)] --> S2[parseScenario] --> RK
  RK --> VM
```
