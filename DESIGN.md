# DESIGN.md · Sistema visual de PYROS

Este documento recoge lo que el código ya aplica (`src/frontend/console.css`, `src/sim-engine/simulation.css`). Lo redactó el agente a mano porque las skills Impeccable no están instaladas. Cada valor sale de las hojas de estilo, y el contraste se comprueba con `node scripts/auditar-contraste.mjs`.

## Principios

1. **El origen del dato antes que la estética.** Todo bloque de contenido lleva su etiqueta de origen (`EvidenceTag`): `DATO PUBLICADO`, `RESULTADO DEL MODELO`, `RANKING`, `INTERPRETACIÓN DE IA` o `SUPUESTO`. La etiqueta es texto y el color solo la refuerza.
2. **Laboratorio oscuro, no panel administrativo.** Fondo casi negro, paneles con borde fino y tipografía condensada para los títulos.
3. **Las unidades siempre a la vista.** Cada valor muestra su unidad original. Los controles exponen la unidad también al lector de pantalla (`aria-valuetext`).
4. **Honestidad sobre el modelo.** Avisos permanentes: «Modelo educativo simplificado; no predice incendios reales»; el ranking es similitud, no riesgo; el corte 2D explica por qué se ve un anillo.

## Tokens (`:root` en `console.css`)

| Token | Valor | Uso |
|---|---|---|
| `--page` | `#101215` | Fondo de página |
| `--panel` / `--panel-alt` | `#191c20` / `#1f2227` | Paneles y filas |
| `--line` | `#363a40` | Bordes y separadores |
| `--ink` | `#f5f4ee` | Texto principal (17,0:1 sobre `--page`) |
| `--sub` | `#b3b8be` | Texto secundario (≥ 8,5:1) |
| `--a` / `--accent` | `#ff9464` / `#ff834c` | Canal A, acento y barras del ranking |
| `--b` | `#80cced` | Canal B y foco (`:focus-visible` de 3 px) |
| `--green` | `#9bd8b5` | Estado correcto y etiqueta DATO PUBLICADO |
| `--display` | Barlow Semi Condensed 600 (OFL, `public/fonts/`) | Marca y titulares |
| `--body` | Inter, con Segoe UI o Arial como respaldo | Texto |
| `--mono` | IBM Plex Mono, con Consolas como respaldo | Valores, ID y etiquetas |
| `--gutter` | `clamp(18px, 4.6vw, 82px)` | Margen lateral |

**Colores de las etiquetas de origen** (sobre `#191c20`, todos ≥ 9,5:1):
- `DATO PUBLICADO` `#9bd8b5`
- `RESULTADO DEL MODELO` `#ffb48f`
- `RANKING` `#80cced`
- `INTERPRETACIÓN DE IA` `#d7b8ff`
- `SUPUESTO` `#f0d27a`

**Radios:** 6 px en paneles y filas, 4–5 px en botones y etiquetas, 2 px en marcas pequeñas.

## Tipografía y tamaños

- Ningún texto visible baja de **11 px**; un E2E lo comprueba en el laboratorio.
- Valores numéricos en `--mono` con `tabular-nums`.
- Titulares con `clamp()` para escalar entre tablet y escritorio.

## Componentes

| Componente | Archivo | Notas |
|---|---|---|
| Barra de navegación (5 módulos) | `App.tsx` | `aria-current="page"`, subrayado de acento |
| `EvidenceTag` | `EvidenceTag.tsx` | Texto en mayúsculas mono, borde `currentColor`, atributo `data-evidence` |
| Tabla comparativa A/B | `App.tsx` (`Results`) | Columna «Comparación» con relación textual (Igual, Cambió, Sin par, Unidades distintas) |
| Tabla de varias corridas | `ExplorerView.tsx` | Celda «no reportado» en cursiva, enlace «fuente ↗» con el localizador en `title`, avisos de comparabilidad en `#f0d27a` |
| Fila de ranking | `RankingView.tsx` | Barra fina de 8 px con su valor directo (una sola serie, sin leyenda, según `dataviz`), cobertura con «faltan datos» y desglose en tabla |
| Cámaras de simulación | `SimulationLab.tsx`, `FlameViewport.tsx` | Mismo reloj y escala, canal A naranja y B azul, telemetría alto/ancho o «Sin llama» |
| Diálogos | `App.tsx` (`Modal`) | `<dialog>` nativo, se cierran con `Escape` y clic fuera |

## Movimiento

- La única animación continua es la simulación.
- Con `prefers-reduced-motion: reduce`, la exploración arranca en pausa (se reanuda con el botón o con Espacio).
- No hay movimiento decorativo.

## Accesibilidad (verificada)

- Contraste AA en 17 pares (`scripts/auditar-contraste.mjs`).
- Enlace «Saltar al contenido», foco visible y atajos anunciados (`aria-keyshortcuts`).
- Grupos con rol, tablas con `<caption>` y `scope`.
- E2E en escritorio (1440 × 900) y tablet emulada (1180 × 820, táctil).

**Pendiente:** probar con un lector de pantalla real y en un iPad físico.
