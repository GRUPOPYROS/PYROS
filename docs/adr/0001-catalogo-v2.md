# ADR 0001 · Catálogo científico v2 con esquema versionado

- **Estado:** propuesto (2026-12-01). Lo aprueba el equipo en el PR.
- **Contexto:** el catálogo v1 mezcla programa y corrida en un registro plano. Guarda valores como texto sin normalización y no tiene esquema validado. El prompt de producto exige separar investigación, corrida y medición, conservar la unidad original, registrar la conversión y validar la procedencia. El ranking (RF-12) necesita presión, O₂ y flujo comparables.
- **Decisión:** esquema Zod `2.0.0` en `src/data/schema.ts`, con datos en `src/data/catalog.v2.json`. Zod ya era dependencia (lo usa el MCP), así que no se añade ninguna. La normalización es opcional y explícita, y se verifica con la tabla `CONVERSIONS`. La migración es un script único y reproducible que no inventa campos: lo no reportado queda en `null`.
- **Consecuencias:** durante la Fase 2 conviven v1 (lo usa la app) y v2 (validado). Al migrar la interfaz se elimina v1 y la prueba de no pérdida pasa a comparar contra la copia histórica en Git. Añadir una corrida exige completar la fuente con organización, año, documento y localizador.
- **Alternativas descartadas:** JSON Schema con Ajv (nueva dependencia sin ventaja frente a Zod); base de datos (sin caso multiusuario, ver ADR 0002).
