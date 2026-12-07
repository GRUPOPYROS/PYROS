# PYROS ante el jurado

## Guion v2.0: recorrido de tres minutos

Abrir **http://127.0.0.1:4173/** (inicio «Órbita»), zoom normal y tema según la sala (claro con proyector en una sala iluminada). Tener abierto en otra pestaña el [vídeo de respaldo](../evidencias/demo-jurado.webm).

| Tiempo | Quién | Acción en pantalla | Qué señalar |
|---|---|---|---|
| 0:00–0:30 | Paula | Dejar el inicio a la vista. El carrusel recorre los 12 programas de combustión de la NASA. Pasar el puntero sobre **FLEX** y esperar la previsualización. | Cada tarjeta dice la verdad sobre los datos: FLEX y Saffire tienen corridas en PYROS; los demás están inventariados y sus datos aún no se han ingerido. El carrusel se detiene al pasar el puntero, con el foco o con **Pausar**. |
| 0:30–0:50 | Paula | Pulsar la tarjeta **FLEX**. Se abre el detalle debajo. Señalar **PSI-69 en PSI** y el DOI. | Datos reales del inventario PSI: investigación, plataforma, fechas, objetivo y enlaces. Las acciones abren el Explorador filtrado, el Centro SI o Datos PSI. |
| 0:50–1:40 | Sebastián | Subir y pulsar **Modo jurado / Predice y comprueba**. Pedir una predicción al público, marcarla, **Revelar comparación** y **Pausar** a los cinco segundos. | Las dos cámaras comparten mecha, aire, presión, temperatura, escala y reloj; solo cambia la gravedad. Contrastar con la fotografía de NASA Glenn: la tendencia de forma es dato; las cifras alto/ancho son del modelo educativo. |
| 1:40–2:15 | Sebastián | Volver al inicio con el logotipo y pulsar **Abrir el laboratorio 3D**. Cambiar entre Tierra y Luna. | El modo de cada vista está declarado; editar un parámetro lo marca SUPUESTO. Three.js solo se descarga al abrir esta vista. |
| 2:15–3:00 | Paula | Abrir **AI Scientist** y pulsar **¿Qué presión se registró?**; abrir el fragmento. Después preguntar «¿Cuál fue la temperatura máxima?». | La respuesta cita el fragmento que la sostiene (760 mmHg). Si no hay dato, dice «no hay evidencia suficiente» y qué falta. Cerrar con la pregunta: ¿qué los convenció, la silueta simulada, la fotografía o el dato medido? |

**Si sobra tiempo.** Abrir **Centro SI** desde el detalle de FLEX (**Comparar sus corridas en el Centro SI**) y mostrar la gráfica de la tabla experimental de PSI-69: fracción molar de O₂ frente a la velocidad de combustión, sin servidor.

## Plan B: recorrido v1.0 de 90 segundos

Si el inicio o el carrusel fallan, abrir directamente **http://127.0.0.1:4173/#comparador** y seguir el recorrido de la candidata v1.0. Si la proyección se interrumpe, reproducir el [vídeo local](../evidencias/demo-jurado.webm) y continuar con imágenes fijas: [inicio en escritorio](../evidencias/orbita-escritorio.png), [comparador](../evidencias/escritorio.png) y [reto](../evidencias/jurado-escritorio.png).

| Tiempo | Acción en pantalla | Qué señalar |
|---|---|---|
| 0–10 s | Pulsar **Modo jurado / Predice y comprueba**. | Leer la pregunta y pedir una predicción a una persona. |
| 10–20 s | Marcar **Más alargada**, **Más redondeada** o **La misma forma**. Pulsar **Revelar comparación**. | La respuesta del público queda visible con la evidencia. |
| 20–35 s | Dejar avanzar unos cinco segundos y pulsar **Pausar**. Desplegar **Condiciones de ambas cámaras**. | Misma escala y reloj; solo cambia la aceleración efectiva. |
| 35–45 s | Desplazarse a **La llama pierde su punta.** | NASA Glenn documenta la tendencia de forma para velas. Los cocientes son resultados del simulador. |
| 45–62 s | Pulsar **Volver al catálogo**. Elegir **FLEX-005** en A y **FLEX-006** en B. Pulsar **Fuente** de A y **Ver página local**. | En la tabla IX, la fila FLEX-005: 760 mmHg y 6,34 s. |
| 62–72 s | Cerrar y pulsar **Guardar comparación**. | El par se recupera en **Cuaderno**. |
| 72–90 s | Abrir **AI Scientist**, pulsar **¿Qué presión se registró?** y **FLEX-005 · Fragmento**. | Leer la presión y señalar el localizador. |

## Qué ensayar antes de presentar

1. Abrir la demo desde el ZIP `pyros-v2.0` en el equipo de la sala y comprobar que el carrusel se mueve, que **Pausar** lo detiene y que el detalle de FLEX se abre.
2. Hacer el recorrido completo con el proyector en tema claro; comprobar que la burbuja de Pyro no aparece sobre el carrusel (en el inicio solo se abre si se pulsa a Pyro).
3. Probar el enlace directo `#jurado` por si hay que saltar el inicio.
4. Practicar la respuesta a «¿por qué solo dos programas tienen corridas?» con [Datos PSI](inventario-datos.md).

## Preguntas probables

- **¿Por qué solo FLEX y Saffire tienen corridas?** Son las seis corridas transcritas y verificables del catálogo, con su informe NTRS. Los otros diez programas tienen ingerida su tabla experimental original de PSI («Integrado · tabla PSI · N filas»), que el Centro SI grafica como dato publicado, pero no corridas con condiciones y observaciones comparables. [Inventario y límites](inventario-datos.md)
- **¿De dónde salen las tablas PSI?** Son los CSV originales de «Experimental table» de cada investigación en psi.nasa.gov (CC0-1.0), sin modificar y con su SHA-256 en el manifiesto. PSI-69 está en Windows-1252 y marca «sin dato» con «–»: la ingesta lo trata como dato ausente. [Cómo se ingirieron](inventario-datos.md)
- **¿El carrusel es accesible?** Tiene **Pausar/Reanudar** (WCAG 2.2.2), Anterior y Siguiente; se detiene con el puntero, con el foco de teclado y con la pestaña oculta; los clones del bucle son `aria-hidden` e `inert`, y con movimiento reducido no se mueve solo.
- **¿En órbita desaparece la gravedad?** La nave y su contenido caen juntos. Para esta comparación representamos la aceleración efectiva respecto a la cámara con el valor ideal cero.
- **¿Qué significa 2,75 en la cámara terrestre a los cinco segundos?** El contorno de emisión por encima del umbral ocupa 88 celdas de alto y 32 de ancho. Con iguales ajustes, la cámara de microgravedad ocupa 39 por 38 celdas, un cociente de 1,03. La imagen de NASA Glenn sirve para cotejar cualitativamente las formas. [Cálculo y umbral](investigacion.md)
- **¿Dónde se comprobarían los segundos reales?** En la tabla IX del apéndice A de NASA/TP-2015-216046, página impresa 20 y página 26 del PDF. [Catálogo de fuentes](fuentes-nasa.md)
- **¿Cómo evitar que el asistente complete un dato ausente?** Cada respuesta se construye con campos de las corridas seleccionadas y sus localizadores; sin respaldo responde «no hay evidencia suficiente». [Arquitectura](arquitectura.md)
- **¿El worker aceleró el cálculo?** En el portátil medido, la mediana de espera en el hilo principal bajó de 78,4 a 0,1 ms; el lote completo tardó 125,7 ms con worker y 78,1 ms sin él. Elegimos el worker para que los controles sigan disponibles. [Resultados y protocolo](investigacion.md)
- **¿Qué puede hacer otro cliente con los datos?** Consultar el catálogo, los escenarios y el ranking por MCP local, con procedencia. [Traza de la consulta](../evidencias/consulta-mcp.json)
