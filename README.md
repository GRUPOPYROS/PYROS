# PYROS · Fuego en microgravedad

¿Cómo cambia la forma de una llama cuando solo cambia la gravedad? PYROS reúne los datos publicados de la NASA, resume qué pasó en cada comparación con su fuente y muestra dos cámaras sincronizadas de un modelo educativo que solo cambia la gravedad. También permite recorrer los 12 programas de combustión de la NASA del inventario PSI, investigar seis corridas publicadas, compararlas, ordenarlas por similitud con un escenario de misión y guardar sesiones de investigación con sus citas.

PYROS está inspirado en el reto *Flame in Freefall* de NASA Space Apps Challenge 2026. No es software de certificación ni predice incendios reales: el simulador es un **modelo educativo** y el ranking mide **similitud de condiciones, no riesgo**.

Proyecto final de **Programación Asistida de Aplicaciones, USFQ**, de Paula Gallardo y Sebastián Rosero. [Guía para Sebastián: instalar, probar y colaborar](docs/guia-para-sebastian.md) · [Guion de defensa](docs/defensa.md) · [Demo grabada](evidencias/demo-recorrido.webm) · [Notas de la versión v2.1](docs/release-v2.1.md) · [Entrega y rúbrica](docs/entrega.md)

![Página de inicio en escritorio: marca PYROS, Explorar investigaciones, Abrir simulador, las cifras del catálogo (6 ensayos, 12 programas, 19 investigaciones PSI), los tres pasos y el carrusel de programas NASA.](evidencias/inicio-escritorio.png)

**Página de inicio.** El logotipo de llama se anima (quieto con movimiento reducido). **Analizar evidencia** es la acción principal; **Explorar investigaciones** y **Abrir simulador** la acompañan, y tres pasos explican el recorrido: explora, compara, interpreta. El carrusel recorre los 12 programas del inventario PSI y cada tarjeta dice si sus corridas ya están en PYROS o si los datos aún no se han ingerido. Al pasar el puntero o enfocar una tarjeta aparece una previsualización; al pulsarla se abre un detalle con acciones reales: el Explorador filtrado, Análisis SI, Datos PSI y los enlaces a PSI y DOI. **Pausar**, **Anterior** y **Siguiente** controlan el carrusel, que también se detiene con el puntero, el foco o la pestaña oculta.

| Tableta | Móvil | Detalle de un programa |
| --- | --- | --- |
| ![Inicio en tableta horizontal](evidencias/inicio-tablet.png) | ![Inicio en un teléfono de 390 px](evidencias/inicio-movil.png) | ![Detalle de FLEX abierto debajo del carrusel](evidencias/inicio-detalle.png) |

## Abrir la demo

**Con el ZIP de la entrega.** Instala Node.js 22.17 o posterior, extrae todo el ZIP y abre `ABRIR-PYROS.cmd` en Windows. En otros sistemas, ejecuta `node scripts/servir.mjs` desde la carpeta extraída. Con el servidor en marcha, abre la dirección local. Los datos, imágenes, tipografía y páginas de evidencia vienen en el paquete. [Descargar PYROS v2.1](https://github.com/GRUPOPYROS/PYROS/releases/download/v2.1/pyros-v2.1.zip) · [Inicio](http://127.0.0.1:4173/) · [Análisis SI](http://127.0.0.1:4173/#centro) · [Comparador](http://127.0.0.1:4173/#comparador)

**Desde GitHub.** Con Node.js 22.17 o posterior, abre una terminal y ejecuta estos comandos. La rama `main` contiene la versión integrada. [Estado de publicación y revisión](docs/entrega.md)

```sh
git clone https://github.com/GRUPOPYROS/PYROS.git
cd PYROS
npm ci
npm run build
node scripts/servir.mjs
```

Abre **http://127.0.0.1:4173/**: verás el inicio con el carrusel de programas. Pulsa **Analizar evidencia** para consultar resúmenes, clasificaciones y fuentes. Cada módulo tiene su enlace (`#comparador`, `#explorar`, `#centro`, `#simulacion`, `#laboratorio-3d`, `#ia`, `#datos`, `#cuenta`), y un programa se puede indicar después de una barra: `#explorar/FLEX`. La primera instalación con `npm ci` necesita acceso al registro de paquetes. Una vez compilada la aplicación, el servidor solo requiere Node. Para editar con recarga automática, ejecuta `npm run dev` y abre la dirección que Vite imprima en la terminal.

## Presentación de 90 segundos

| Tiempo | En pantalla | Pregunta o resultado |
| --- | --- | --- |
| Antes | Deja el inicio a la vista y pulsa la tarjeta **FLEX** del carrusel. | El detalle muestra su investigación PSI-69, DOI, fechas y las acciones. [Guion completo](docs/defensa.md) |
| 0–25 s | Pulsa **Analizar evidencia**. Lee el resumen de la selección: cada línea es un dato publicado con su fuente. | ¿Qué cambió entre los ensayos? Oxígeno, presión, flujo y tiempo de combustión, con la corrida que lo publica. |
| 25–55 s | Pulsa **Simulador** y, a los cinco segundos, **Pausar**. | Lee la relación alto/ancho de ambos canales en el mismo instante. La presión, el O₂, la temperatura, la fuente y el flujo están igualados; solo cambia la gravedad. Es un modelo educativo, no una medición. |
| 55–90 s | Pulsa **Volver al catálogo**. Abre **Observaciones** para FLEX-005 y FLEX-006, luego la fuente de FLEX-005. | A igual presión y fracción de O₂, la tabla publica 6,34 s y 9,6 s de combustión. Los diámetros iniciales de gota también cambian. |

![Dos cámaras sincronizadas en la vista horizontal de tablet. Cada canal muestra la forma calculada y su relación alto/ancho.](evidencias/tablet-simulador.png)

## PYROS v2: servicio, cuentas e IA propia

La v2 añade un servicio HTTP propio sobre la misma app. Si no está en marcha, PYROS funciona como antes (demo estática). Con él:

- **AI Scientist** conversa con memoria y cita evidencia. Un modelo local opcional (Ollama) redacta y una verificación automática revisa citas, números y unidades. Si no hay respaldo, la respuesta es «no hay evidencia suficiente».
- **Análisis SI** (antes Centro SI) reúne en un panel la selección de evidencia, gráficas, ensayos comparables, clasificaciones, interpretación SI y la escena 3D.
- **Datos PSI** muestra la cobertura de los 12 programas y las 19 investigaciones del reto.
- **Cuenta** permite guardar en el servidor con Google, con consentimiento, exportar en JSON y borrar la cuenta. Explorar no exige cuenta.
- **Laboratorio 3D** dentro de **Simulación**: Tierra, órbita, Luna y Marte, con el modo de cada vista declarado.
- **Tema claro y oscuro** y **Pyro**, una llama astronauta que ayuda en cada pantalla una sola vez.

```sh
npm ci
npm run build
STATIC_DIR=dist npm run server   # http://127.0.0.1:8787 · memoria, IA en modo evidencia
```

- **Producción:** `docker compose up -d --build` con PostgreSQL y Ollama. Ver [despliegue](docs/despliegue.md), [operación](docs/operacion.md) y [costes](docs/costes.md) (≈ 11 € al mes + IVA en la opción recomendada).
- **Variables:** se documentan en `.env.example`, sin valores reales.
- **Datos:** [inventario y límites científicos](docs/inventario-datos.md).

## Inicio y los módulos

La navegación principal tiene tres secciones (RF-42): **Investigaciones** (Explorador, Datos PSI y Comparador), **Análisis SI** (Análisis SI, Escenarios y AI Scientist) y **Simulador**. Cada módulo conserva su enlace directo. La Cuenta se abre en `#cuenta`.

| Módulo | Qué permite | Requisitos |
| --- | --- | --- |
| **Inicio** | Entrada de PYROS: Analizar evidencia, accesos a investigaciones y simulador, los tres pasos del recorrido, carrusel de los 12 programas PSI con previsualización y detalle, y tres bloques que abren el laboratorio 3D, AI Scientist y Análisis SI. Rutas por hash. | RF-37, RF-38, RF-39, RF-40, RF-41 |
| **Comparador** | Contrastar dos corridas: condiciones, observaciones, unidades, límites y fuente de cada valor. | RF-01, RF-02 |
| **Análisis SI** (antes Centro SI) | Panel de inteligencia de evidencia en cinco pestañas que se recorren con el teclado: **Resumen** abre con «Lo esencial» (qué estás viendo, qué cambió entre ensayos comparables y qué no se puede concluir), la interpretación de la IA en tarjetas con su advertencia y la evidencia completa plegada por tipo; **Datos y gráficas** (valores publicados con fuente, dispersión, ley d² y tablas PSI); **Comparar y clasificar** (ensayos comparables y tres clasificaciones separadas); **Hábitats y seguridad** (las 5 investigaciones más relevantes por hábitat, ampliables a 19, y el mapa de controles del reto) y **Escena 3D** de una corrida o dos lado a lado. Los filtros quedan siempre a la vista. | RF-32 a RF-36, RF-44 a RF-49, RF-53 |
| **Explorador** | Filtrar por texto, investigación, combustible, tipo, eje de seguridad y rangos de O₂, presión y flujo; comparar de 2 a 6 corridas; guardar sesiones con nota y citas, y exportarlas en JSON. | RF-08, RF-09, RF-13 |
| **Escenarios** | Elegir una plantilla de misión (ISS, Luna, Marte, Tierra) cuyos parámetros tienen fuente o se marcan SUPUESTO, editarla y ordenar las corridas por similitud con pesos editables y desglose por variable. | RF-10, RF-11, RF-12 |
| **Simulador** | Dos cámaras sincronizadas con un modelo educativo en un Web Worker, con WebGL 2 (o Canvas 2D como respaldo), pausa y reinicio comunes. El enlace antiguo `#jurado` abre este simulador (el modo jurado se retiró en RF-42). **Laboratorio 3D** con modo declarado y respaldo sin WebGL. | RF-04, RF-07, RF-25, RF-42, RNF-06 |
| **AI Scientist** | Sin servidor: preguntas sobre el par activo con citas, o abstención con «no hay evidencia suficiente». Con el servidor v2: conversación con memoria, verificación y un informe descargable (Markdown y HTML). | RF-05, RF-14, RF-20, RF-21, RF-24 |
| **Datos PSI** | Cobertura de los 12 programas y las 19 investigaciones PSI del reto, con lo que falta por ingerir. | RF-17, RF-18 |
| **Pyro** | Llama astronauta abajo a la derecha. Sus burbujas de ayuda desaparecen a los 4 s y su chat responde en el navegador con los datos citados: corridas, programas, investigaciones y tablas PSI, comparaciones, superlativos («¿cuál ardió más tiempo?»), materiales, el mapa de seguridad del reto y un glosario (microgravedad, llama de difusión, PSI, ley d²) marcado como explicación de PYROS. Ante causas, riesgos o hipótesis responde «no hay evidencia suficiente» y dice qué falta. Se oculta o se detiene desde Preferencias. | RF-29, RF-43, RF-51, RF-52, RF-54 |
| **Cuenta** | Uso sin cuenta. Inicio de sesión con Google para guardar en el servidor, con consentimiento, exportación y borrado. Administración de cuotas. | RF-26, RF-27 |

## Investigar una comparación

1. En **Comparador**, conserva FLEX-005 y FLEX-006 o usa **Catálogo** para filtrar las seis corridas. Dos son gotas de metanol FLEX en la ISS. Cuatro son ensayos Saffire con tejidos a bordo de Cygnus.
2. Alterna **Condiciones** y **Observaciones**. Abre una fuente para localizar la fila y su unidad. Los valores ausentes aparecen como «no reportado». **Límites de esta comparación** explica cuándo cambian el material o el método.
3. Pulsa **Guardar comparación**, elige otro par y vuelve a guardar. Recarga la página y abre **Cuaderno → Recuperar** junto al primer par. Los canales A/B se restauran en su orden original mediante IndexedDB.
4. Con las dos corridas FLEX, abre **AI Scientist** y pregunta «¿Qué presión se registró?». Abre uno de los fragmentos que respaldan los 760 mmHg. Pregunta a continuación «¿Cuál fue la temperatura máxima?». El catálogo carece de esa medición y el asistente indica qué evidencia falta.
5. En **Simulación**, cambia entre Tierra, microgravedad, Luna y Marte, o modifica las condiciones compartidas. Luna y Marte representan cámaras de hábitat con una atmósfera de ensayo. Puedes guardar la sesión de cámaras y recuperarla en pausa.

### Cómo leer la evidencia

| En pantalla | Qué representa |
| --- | --- |
| **DATO PUBLICADO** | Mediciones transcritas de la tabla IX del informe FLEX y la tabla 2 del informe Saffire. Cada campo conserva la unidad de su documento. [Fuentes, páginas y selección](docs/fuentes-nasa.md) |
| **RESULTADO DEL MODELO** | El motor de transporte estima una distribución de emisión relativa en una malla. Calcula alto/ancho con las celdas que superan un umbral. Los colores identifican las cámaras. La comparación con las velas de NASA Glenn es cualitativa. [Método, coeficientes y límites](docs/investigacion.md) |
| **RANKING** / **SUPUESTO** | El ranking ordena por similitud de condiciones y muestra qué variables faltan; un parámetro de escenario sin fuente se etiqueta SUPUESTO. [ADR del ranking](docs/adr/0004-ranking-determinista.md) |
| **Interpretación IA** | Recuperación local de los fragmentos de los dos registros activos. La respuesta cita los fragmentos pertinentes o reconoce que falta evidencia. **Ordenar fuentes con Ollama** permite pedirle a `llama3.2:3b` en `127.0.0.1:11434` que ordene las citas disponibles. La consulta científica y sus fuentes siguen disponibles con Ollama apagado. [Controles del proveedor](docs/seguridad.md) |

## Reproducir la ingeniería

| Objetivo | Comando desde la raíz |
| --- | --- |
| Revisar el código y ejecutar pruebas unitarias y de integración | `npm run lint` y `npm run test:coverage` |
| Comprobar escritorio y tablet horizontal | `npm run build`, `npx playwright install chromium` y `npm run test:e2e` |
| Consultar el catálogo, los escenarios y el ranking con un cliente MCP real (4 herramientas de solo lectura) | `npm run mcp:demo` |
| Evaluar el asistente con 18 preguntas etiquetadas | `node --experimental-strip-types scripts/evaluar-recuperacion.ts` |
| Barrido del motor y coste de cálculo frente a render | `node --experimental-strip-types scripts/barrido-motor.ts` y `node scripts/medir-render.mjs` |
| Auditar el contraste de ambos temas (80 pares) | `node scripts/auditar-contraste.mjs` |
| Evaluar la IA v2 con Ollama local (20 preguntas etiquetadas) | `node --experimental-strip-types scripts/evaluar-ia.ts` |
| Probar el hook con un defecto controlado y su corrección | `node scripts/verificar-hook.mjs` |
| Repetir el ensayo de rendimiento del motor | `node scripts/medir-motor.mjs` con Chromium instalado |
| Generar la carpeta distribuible | Ejecuta `npm run build` y después `npm run demo:pack` para crear `build/pyros-v2.1/` (la versión sale de `package.json`) |

La investigación midió el tiempo de espera de una tarea de la interfaz durante un lote de 24 pares de fotogramas. En el portátil ensayado, la mediana de cinco rondas fue de 78,4 ms con cálculo en el hilo principal y 0,1 ms con el worker. El lote completo tardó 78,1 ms y 125,7 ms respectivamente. [Datos de las diez rondas](evidencias/medicion-motor.json) · [Protocolo y limitaciones](docs/investigacion.md)

### Si algo falla al presentar

| Síntoma | Qué hacer |
| --- | --- |
| Node informa que falta `dist/index.html` | Desde el clon, ejecuta `npm run build`. Si usas el ZIP, extrae la carpeta completa antes de abrir el lanzador. |
| El puerto 4173 está ocupado | Abre primero la dirección local indicada arriba. Si corresponde a otro servicio, cierra ese proceso y vuelve a ejecutar el lanzador. |
| Desapareció una comparación guardada | Usa el mismo dispositivo, perfil de navegador y dirección de origen con los que la guardaste. El cuaderno de desarrollo y el de la demo usan puertos diferentes. |
| El proyector muestra la etiqueta «Sección 2D» | Continúa con la demostración. La vista de respaldo dibuja el campo del mismo motor y conserva el reloj y la medida alto/ancho. |
| La red del aula impide abrir el original de NASA | En la cita, pulsa **Ver página local**. Puedes abrir también el extracto PDF original de FLEX desde su ficha local. [Tabla IX, páginas originales](public/evidence/flex-tabla-ix.pdf) |
| El equipo de la sala impide ejecutar el programa | Reproduce la grabación del recorrido completo. [Vídeo de respaldo, WebM](evidencias/demo-recorrido.webm) |

## Documentación y créditos

- **Límites conocidos.** El simulador prescribe la flotación en función de g, así que la forma entre entornos sale por construcción; el flujo lateral casi no deforma la llama; la extinción es un corte en 16 % O₂ con fuente pendiente. [Auditoría del motor](docs/auditoria-motor.md). Ningún valor del catálogo ha sido verificado todavía a mano por el equipo frente a los PDF. [Registro de fuentes](docs/registro-fuentes.md)
- **Privacidad e IA.** Sin el servidor v2, la app no usa cuentas ni envía datos a terceros. Con él, las cuentas son opcionales (Google), exigen consentimiento y se pueden exportar y borrar, y la IA corre en un servidor propio, sin API comercial obligatoria. El cuaderno vive en IndexedDB del navegador. Ollama, si se activa, corre en `127.0.0.1`. El servidor de la demo envía una CSP estricta. [Seguridad](docs/seguridad.md)
- **Diseño y proceso.** [Especificación con requisitos](spec/spec.md) · [Escenarios BDD](spec/scenarios.feature) · [Arquitectura](docs/arquitectura.md) · [Contratos de datos](docs/api.md) · [Modelo de datos](docs/modelo-datos.md) · [ADR](docs/adr/) · [Sistema visual](DESIGN.md) · [Bitácora de IA](docs/bitacora_ia.md) · [Retrospectiva](docs/retrospectiva.md).
- **Verificación.** [Configuración de CI](.github/workflows/ci.yml) · [Servidor MCP y cliente](docs/mcp.md) · [Consulta MCP registrada](evidencias/consulta-mcp.json) · [Salida del hook](evidencias/prueba-hook.txt).
- **Ciencia y materiales gráficos.** Mediciones de FLEX y Saffire, fotografía de dos velas de NASA Glenn y fotografía de portada del experimento Flame Design. [Procedencia científica](docs/fuentes-nasa.md) · [Imagen Flame Design de NASA](https://www.nasa.gov/image-article/studying-flames-microgravity/).
- **Límites de los datos PSI.** Están ingeridas las 20 tablas experimentales originales de las 18 investigaciones que publican una (CC0-1.0). Los volúmenes completos (vídeo, imágenes y datos crudos, de GB a TB) siguen pendientes, por eso cada programa figura como «parcial». Sin `GOOGLE_CLIENT_ID` no hay inicio de sesión con Google (configuración pendiente de producción); todo PYROS funciona sin cuenta. [Inventario](docs/inventario-datos.md)
- **Licencias.** [Código del proyecto](LICENSE) · [Tipografía Barlow Semi Condensed](public/fonts/OFL.txt).
