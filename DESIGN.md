# DESIGN.md · Sistema visual de PYROS

Este documento describe lo que el código ya aplica. La fuente única de color y movimiento es `src/frontend/tokens.css`. Las hojas `src/frontend/console.css` y `src/sim-engine/simulation.css` solo usan `var(--…)`, y una prueba lo comprueba. El contraste se verifica con `node scripts/auditar-contraste.mjs`. En v2 se revisó con las skills Impeccable (piso de calidad) y emil (movimiento).

## Principios

1. **El origen del dato antes que la estética.** Todo bloque de contenido lleva su etiqueta de origen (`EvidenceTag`): `DATO PUBLICADO`, `RESULTADO DEL MODELO`, `RANKING`, `INTERPRETACIÓN DE IA` o `SUPUESTO`. La etiqueta es texto y el color solo la refuerza.
2. **Instrumento científico, no panel administrativo.** Paneles con borde fino, tipografía condensada para los títulos y pantallas oscuras para lo que se mide.
   - El tema oscuro (grafito) es la identidad de v1.
   - El claro es papel de laboratorio, útil con proyector en una sala iluminada.
3. **Las unidades siempre a la vista.** Cada valor muestra su unidad original. Los controles exponen la unidad también al lector de pantalla (`aria-valuetext`).
4. **Honestidad sobre el modelo.** Avisos permanentes:
   - «Modelo educativo simplificado; no predice incendios reales»;
   - el ranking es similitud, no riesgo;
   - el laboratorio 3D declara su modo.

## Temas (RF-28)

- **Cómo se resuelve el tema.** Cada token es `light-dark(claro, oscuro)`.
  - Sin preferencia guardada, manda `prefers-color-scheme`.
  - El panel **Preferencias** (botón de controles deslizantes en la barra, popover nativo) fija `data-theme` en `<html>` y lo guarda en `localStorage` (`pyros-tema`). El valor se valida al leerlo.
  - `main.tsx` aplica el tema guardado antes del primer render.
- **Pantallas de instrumento.** Las cámaras 2D, la escena 3D y la foto NASA del inicio son oscuras en ambos temas (`color-scheme: dark` local): muestran emisión de luz sobre negro, como el monitor de un ensayo. Dentro de ellas, los tokens resuelven su valor oscuro.
- **Superficies del navegador.** La selección, el cursor de texto, la barra de desplazamiento y `accent-color` de los controles nativos salen de los tokens.

## Tokens (`src/frontend/tokens.css`)

**Proporción 60-30-10.**

| Peso | Papel | Tokens principales | Oscuro | Claro |
|---|---|---|---|---|
| 60 | Neutros: página, paneles, líneas y texto | `--page`, `--panel`, `--panel-alt`, `--line`, `--ink`, `--sub` | `#101215`, `#191c20`, `#1f2227`, `#363a40`, `#f5f4ee`, `#b3b8be` | `#f3f1eb`, `#fbfaf6`, `#f0ede6`, `#cbc6bb`, `#16181b`, `#4f545b` |
| 30 | Secundarios fríos: canal B, enlaces, foco, estado correcto y etiquetas | `--b`, `--link`, `--focus`, `--green`, `--violet`, `--warn` | `#80cced`, `#a5e0f4`, `#80cced`, `#9bd8b5`, `#d7b8ff`, `#f0d27a` | `#18668c`, `#165d7e`, `#18668c`, `#216c47`, `#6a3fb0`, `#755600` |
| 10 | Acento cálido: marca, canal A, acción principal y atención | `--a`, `--accent`, `--accent-ink`, `--danger-ink` | `#ff9464`, `#ff834c`, `#ffb48f`, `#ffb3a3` | `#ad4018`, `#b8481a`, `#953811`, `#a02a19` |

**Otros tokens.**
- **Neutros de apoyo:** `--bar`, `--sunken` (campos), `--raised` (botón discreto), `--hover`, `--thead`, `--line-soft`, `--line-strong` (borde de campo, ≥ 3:1), `--ink-2` (prosa), `--muted` e `--ink-warm` (énfasis del titular).
- **Fijos en ambos temas:** `--screen`, `--screen-3d`, `--screen-ink`, `--screen-sub`, `--screen-grid`, `--gravity` (vector g de la escena 3D), `--flow` (vector de flujo), `--screen-panel` (paneles del HUD del laboratorio 3D, RF-31), `--logo` y los colores de Pyro.
- **Movimiento:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` para entradas y `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` para movimiento en pantalla.

**Etiquetas de origen:**

| Etiqueta | Token |
|---|---|
| `DATO PUBLICADO` | `--green` |
| `RESULTADO DEL MODELO` | `--accent-ink` |
| `RANKING` | `--b` |
| `INTERPRETACIÓN DE IA` | `--violet` |
| `SUPUESTO` | `--warn` |

**Tipografía:**

| Token | Familia | Uso |
|---|---|---|
| `--display` | Barlow Semi Condensed 600 (OFL, `public/fonts/`) | Titulares |
| `--body` | Inter, con Segoe UI o Arial como respaldo | Texto |
| `--mono` | IBM Plex Mono | Valores, ID y etiquetas |

**Radios:** 6 px en paneles y filas, 4–5 px en botones y etiquetas, 2 px en marcas pequeñas.

## Tipografía y tamaños

- Ningún texto visible baja de **11 px**; un E2E lo comprueba en el laboratorio.
- Valores numéricos en `--mono` con `tabular-nums`.
- Titulares con `clamp()` para escalar entre tablet y escritorio.

## Componentes

| Componente | Archivo | Notas |
|---|---|---|
| Barra de navegación (8 módulos) | `App.tsx` | El logotipo lleva al inicio. `aria-current="page"`, subrayado de acento. Se desplaza en horizontal si no cabe; nunca desborda a 1024 px. Cada módulo tiene su hash (`#explorar`, `#datos/FLEX`…). |
| Inicio «Órbita» | `InicioView.tsx`, `useCarousel.ts`, `inicio.logic.ts` | Logotipo grande animado, **Analizar evidencia** como acción principal (desde RF-42; antes, Modo jurado), carrusel de los 12 programas PSI con previsualización y detalle, y tres bloques de módulo. Ver abajo. |
| Preferencias | `Preferences.tsx` | Popover nativo con `role="dialog"`. Tema (sistema, claro, oscuro) y Pyro (mostrar, voz, sin animación). |
| Pyro | `Pyro.tsx` | Llama astronauta plana (SVG propio): traje blanco, casco de vidrio frío y llama con los colores de la marca. Ver abajo. |
| `EvidenceTag` | `EvidenceTag.tsx` | Texto en mayúsculas mono, borde `currentColor`, atributo `data-evidence` |
| Tabla comparativa A/B | `App.tsx` (`Results`) | Columna «Comparación» con relación textual |
| Tabla de varias corridas | `ExplorerView.tsx` | Celda «no reportado» en cursiva, enlace «fuente ↗», avisos en `--warn` |
| Fila de ranking | `RankingView.tsx` | Barra de 8 px con su valor directo, cobertura y desglose en tabla |
| Cámaras de simulación | `SimulationLab.tsx`, `FlameViewport.tsx` | Mismo reloj y escala, canal A cálido y B frío, pantalla oscura en ambos temas |
| Laboratorio 3D | `Scene3D.tsx` | Modo declarado, vectores con unidades y respaldo en tabla sin WebGL |
| Diálogos | `App.tsx` (`Modal`) | `<dialog>` nativo, se cierran con `Escape` y clic fuera |

**Pyro (RF-29).**
- **Ayuda.** Ofrece la burbuja de cada pantalla una sola vez (`pyro.logic.ts`). Al pulsarlo se vuelve a ver la de la pantalla actual. Cada texto describe una función que ya existe; no aporta datos.
- **Voz.** Apagada por defecto. «Leer en voz alta» usa `speechSynthesis` con `lang="es"` y «Silenciar» la corta.
- **Ocultar.** «Ocultar a Pyro» lo retira; se recupera en Preferencias.
- **Lectores de pantalla.** La región viva es un párrafo oculto y persistente, para que cada burbuja se anuncie sin competir con los `role="status"` de cada pantalla.
- **Nunca bloquea.** Es un `aside` fijo sin captura de foco. Solo sus hijos reciben clics, y la página reserva 88 px abajo para que nunca tape el final del contenido.

**Inicio «Órbita» (RF-37 a RF-41).**
- **Referencia.** Boceto del equipo en `docs/diseno/orbita-referencia.png`: navegación, logotipo PYROS animado, carrusel de los programas de la NASA y bloques de módulo debajo.
- **Hero.** Logotipo grande (la misma ruta `brand-mark`, sin cambiar la marca), una frase de producto, **Analizar evidencia** como botón principal y «Explorar investigaciones» y «Abrir simulador» como botones discretos (RF-42; en v2.0 el principal era **Modo jurado**, de 52 px). Tres cifras reales: corridas del catálogo, programas e investigaciones del inventario. La foto NASA va dentro de una pantalla circular oscura rodeada de órbitas estáticas.
- **Tarjeta de programa.** Sigla en `--display`, nombre (dos líneas como máximo), subárea en `--mono` y estado real: «N corridas en PYROS» en `--accent-ink` o «Inventariado · datos aún no ingeridos» en `--sub`. Un punto relleno marca los programas con corridas. Sin logotipos que imiten a la NASA.
- **Carrusel.** Pista con `transform` movida por `requestAnimationFrame` a 24 px/s; los clones del bucle son `aria-hidden` e `inert` (un clic sobre un clon selecciona el original). Se detiene con el puntero encima, con foco de teclado, al tocar o pulsar Anterior/Siguiente (4 s), con la pestaña oculta, con el detalle abierto y con «Pausar» (WCAG 2.2.2). Bordes con máscara de 18–28 px para indicar continuidad.
- **Previsualización.** Panel anclado bajo la tarjeta tras 200 ms de hover o al recibir foco de teclado; solo campos del inventario, «no reportado» en cursiva, enlaces a PSI y DOI. Se cierra con Escape y al salir. En táctil no hay hover: el toque abre el detalle.
- **Detalle.** Panel debajo del carrusel; el carrusel se detiene y baja 6 px y las demás tarjetas quedan al 60 % de opacidad. Acciones reales: Explorador filtrado, Centro SI, Datos PSI y enlaces a PSI y DOI de cada investigación. El foco pasa al panel y vuelve a la tarjeta al cerrar.
- **Bloques de módulo.** Laboratorio de simulación (abre el 3D real), AI Scientist (anillos con un punto por corrida del catálogo) y Centro SI (barras de investigaciones PSI por programa, en `--logo` los dos programas con corridas). Cada uno lleva su etiqueta de origen.
- **Pyro en el inicio.** Su ayuda no se abre sola (`auto: false`): la burbuja fija abajo a la derecha taparía tarjetas o controles en pantallas pequeñas. Se abre al pulsarlo y se cierra cuando el carrusel entra en pantalla o se usa.

## Movimiento

| Elemento | Frecuencia y propósito | Movimiento | Sin movimiento |
|---|---|---|---|
| Simulación | Contenido | Única animación continua | Con `prefers-reduced-motion: reduce`, la exploración arranca en pausa |
| Burbuja de Pyro | Ocasional; evita un cambio brusco | `@starting-style`: opacidad y `translateY(4px) scale(.97)` desde Pyro, 200 ms, `--ease-out` | «Sin animación» y movimiento reducido: solo opacidad |
| Llama de Pyro | Indica que Pyro habla | Ondula 3 ciclos (`scale(.97, 1.05)`, 0,8 s, `--ease-in-out`) | «Sin animación» o movimiento reducido: quieta |
| Preferencias | Ocasional | Opacidad y `translateY(-4px)`, 180 ms, origen arriba a la derecha | Solo opacidad |
| Logotipo del inicio | Identidad, solo en el inicio | La llama respira desde su base (`scale` ≤ 3,5 %) y el halo late en opacidad y escala; 3,2 s, continuo | Quieto |
| Carrusel de programas | Recorrido de contenido | `translate3d` continuo a 24 px/s; Anterior/Siguiente encajan en una tarjeta en 0,5 s con `--ease-in-out` | Sin avance automático; los botones saltan sin transición |
| Previsualización y detalle | Ocasional | `@starting-style`: opacidad y `translateY` de 4–8 px, 180–240 ms, `--ease-out` | Solo opacidad |

Una llama ondulando siempre sería decoración continua sobre algo que está siempre a la vista. Por eso la de Pyro no pasa la puerta de la skill emil y solo se mueve mientras Pyro habla. El logotipo animado del inicio es una petición expresa del equipo (boceto «Órbita»): se limita a la página de inicio, usa solo `transform` y `opacity` y queda quieto con movimiento reducido; en las pantallas de trabajo la marca no se mueve.

## Accesibilidad (verificada)

- **Contraste:** 80 pares AA en tema claro, oscuro y pantallas de instrumento (`scripts/auditar-contraste.mjs`, también en `test/frontend/tema-pyro.test.ts`). El texto exige 4,5:1; las marcas y el foco, 3:1.
- **Navegación:** enlace «Saltar al contenido», foco visible (`--focus`) y atajos anunciados (`aria-keyshortcuts`).
- **Estructura:** grupos con rol y tablas con `<caption>` y `scope`.
- **E2E:** escritorio (1440 × 900) y tablet emulada (1180 × 820, táctil), incluidos el cambio de tema, Pyro y el inicio (`test/e2e/inicio.spec.ts`: avance, pausas, movimiento reducido, previsualización, detalle y foco).

**Pendiente:**
- probar con un lector de pantalla real y en un iPad físico;
- escuchar la voz de Pyro en un navegador real (en el E2E, `speechSynthesis` está simulado).

## Revisión NASA · RF-42
La experiencia usa la propuesta Glaciar: neutros claros (60), superficies y enlaces fríos (30), acentos cálidos (10). El tema oscuro conserva sus tokens originales. Tipografía de sistema, tarjetas de 18 px y contenido con mayor separación. Navegación principal de tres secciones; las herramientas secundarias tienen navegación contextual. Inicio conserva logo animado, carrusel continuo, vista previa y detalle accesibles. Análisis SI presenta el resumen antes de tablas y gráficas. El modo jurado ya no se ofrece; sus enlaces antiguos abren el simulador normal. Cuenta conserva su ruta para no romper integraciones de persistencia pero sale de la navegación principal.
