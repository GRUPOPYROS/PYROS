# ADR 0006 · Recuperación léxica local; embeddings no adoptados por ahora

- **Estado:** propuesto (2026-12-02).
- **Contexto:** el prompt de producto pide comparar la recuperación léxica con embeddings locales en calidad, latencia, RAM, almacenamiento y licencia, y elegir con evidencia, sin descargar modelos grandes en hardware limitado.
- **Evidencia medida:** `scripts/evaluar-recuperacion.ts` → `evidencias/evaluacion-recuperacion.json`. 18 preguntas etiquetadas a mano antes de ejecutar (9 que deben responderse y 9 que deben abstenerse):
  - 18/18 aciertos;
  - precisión y recall de citas = 1;
  - 9/9 abstenciones;
  - mediana de unos 0,3 ms por pregunta en Node.
  - La primera ejecución falló en 1 de 18 («¿Qué velocidad de flujo se usó?» se abstenía); se corrigió el vocabulario descriptivo ([rojo](../evidencias/evaluacion-recuperacion-rojo.txt)).
- **Embeddings: no medidos.** Usarlos requeriría una dependencia nueva (por ejemplo, un runtime ONNX en el navegador) y descargar un modelo de decenas de MB. Con un corpus de 6 corridas y 7 fuentes no hay margen de mejora medible frente a 18/18. La similitud semántica además podría responder a preguntas que deben abstenerse (riesgo, «¿es seguro…?»).
- **Decisión:** se mantiene la recuperación local por intención y variable. Ollama sigue siendo opcional y solo reordena identificadores ya recuperados.
- **Condición para revisarla:** un corpus con decenas de documentos o preguntas abiertas que el conjunto etiquetado no cubra. Entonces se compararían ambos métodos con el mismo conjunto (ampliado), midiendo calidad, latencia, RAM y tamaño, antes de adoptar nada.
