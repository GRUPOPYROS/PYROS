# PYROS v1.0 · Notas de la versión

**Versión publicada desde `main`** (2026-12-02), tras unir los PR #1–#16 con la CI en verde. [Inicio rápido](../README.md) · [Vídeo del recorrido](../evidencias/demo-jurado.webm) · [Defensa](defensa.md) · [Auditoría Fase 0](auditoria-fase0.md)

PYROS es un laboratorio educativo inspirado en el reto *Flame in Freefall* de NASA Space Apps Challenge 2026. No certifica materiales, no predice incendios reales y el ranking mide similitud de condiciones, no riesgo.

## Qué incluye

| Módulo | Contenido | Pruebas |
| --- | --- | --- |
| Comparador | Dos corridas con condiciones, observaciones, unidades originales, límites y cita por valor. Cuaderno A/B en IndexedDB. | catálogo, adaptador v2, E2E de persistencia |
| Explorador | Filtros por texto, investigación, combustible, tipo, eje de seguridad y rangos normalizados; comparación de 2 a 6 corridas con avisos de comparabilidad; sesiones con nota y citas, y exportación JSON. | `explore`, `sessions`, E2E |
| Escenarios | Cinco plantillas (ISS, Luna con aire, Luna de exploración, Marte, Tierra), con gravedad de la NASA Planetary Fact Sheet y el resto como SUPUESTO; ranking determinista con pesos, desglose y cobertura. | `ranking`, E2E |
| Simulación | Modelo educativo en un Web Worker, contrato `ENGINE_LIMITS`, extinción por O₂ (umbral educativo de 16 %), WebGL 2 con Canvas 2D de respaldo y modo jurado. | `model`, `contract` (768 combinaciones), E2E sin WebGL |
| AI Scientist | Recuperación local con citas o abstención; Ollama opcional solo reordena citas. | `research`, `evaluation` (18/18), `ollama` |
| MCP | Cuatro herramientas de solo lectura: listar y consultar corridas, listar escenarios y calcular el ranking. | `catalog-mcp`, `mcp-ranking` |

## Verificación en el commit de la versión

- 72 pruebas unitarias y de integración. Cobertura: 99,78 % de líneas, 93,07 % de ramas y 98,89 % de funciones, con umbrales mínimos de 90/80/85 que hacen fallar la CI.
- 20 E2E de Playwright (escritorio 1440 × 900 y tablet emulada 1180 × 820) con la CSP del servidor activa.
- `npm audit`: 0 vulnerabilidades. Contraste AA en 17 pares.
- Evidencias en `evidencias/`; decisiones en `docs/adr/0001`–`0006`.

## Artefacto

`pyros-v1.0.zip`, adjunto al release, contiene `dist/`, el servidor local con cabeceras de seguridad (`scripts/servir.mjs`), `ABRIR-PYROS.cmd`, instrucciones, créditos científicos y la licencia. Requiere Node.js 22.17 o posterior. Para reproducirlo desde un clon:

```sh
npm ci
npm run build
npm run demo:pack
```

Extrae el ZIP completo y ejecuta `ABRIR-PYROS.cmd` en Windows, o `node scripts/servir.mjs` desde la carpeta extraída. Después abre http://127.0.0.1:4173/ (modo jurado: `/#jurado`).

## Límites conocidos (no resueltos en v1.0)

- **Datos:** ningún integrante ha verificado todavía a mano los 42 valores del catálogo contra los PDF citados. Faltan hardware, sensores, método e incertidumbre (`null`, PENDIENTE). Las cifras de atmósfera lunar de exploración son SUPUESTO hasta poder abrir NTRS.
- **Modelo:**
  - la flotación está prescrita en función de g;
  - el flujo lateral casi no deforma la llama;
  - la extinción es un corte brusco;
  - ninguna persona experta lo ha revisado ([auditoría del motor](auditoria-motor.md)).
- **Plataforma:** no se ha probado con un lector de pantalla real, en un iPad físico, con una GPU física ni con un modelo Ollama real. Una sesión de escenario se guarda y se exporta, pero aún no se restaura en la vista Escenarios.
- **Proceso:** los PR se unieron sin aprobación registrada y la rama `main` no tiene protección activa. Queda pendiente la revisión cruzada y activar el *ruleset* ([flujo de trabajo](flujo_trabajo.md)).
