# ADR 0003 · Etiquetas de origen como tipo en el código

- **Estado:** propuesto (2026-12-01).
- **Contexto:** la interfaz usa rótulos sueltos («Dato NASA», «Interpretación IA · recuperación local»). El prompt exige cinco etiquetas persistentes y que la distinción exista en el código, no solo en la vista.
- **Decisión:** `EVIDENCE_KINDS` en `src/data/schema.ts` es la única lista: `DATO PUBLICADO`, `RESULTADO DEL MODELO`, `RANKING`, `INTERPRETACIÓN DE IA` y `SUPUESTO`. Las mediciones del catálogo tienen `kind: 'DATO PUBLICADO'` validado. En la Fase 2, cada componente que muestre contenido recibirá un `kind` tipado y pintará la etiqueta de forma accesible (texto, no solo color). Se sustituye «Dato NASA» por «DATO PUBLICADO»: la atribución a la NASA va en la cita, sin sugerir aval institucional.
- **Consecuencia:** una prueba podrá recorrer la UI y exigir una etiqueta por bloque.
