# PYROS ante el jurado

## Guion v2.1: recorrido de tres minutos

Abrir **http://127.0.0.1:4173/** (página de inicio), zoom normal y tema según la sala (claro con proyector en una sala iluminada). Tener abierto en otra pestaña el [vídeo de respaldo](../evidencias/demo-recorrido.webm).

| Tiempo | Quién | Acción en pantalla | Qué señalar |
|---|---|---|---|
| 0:00–0:30 | Paula | Dejar el inicio a la vista. El carrusel recorre los 12 programas de combustión de la NASA. Pasar el puntero sobre **FLEX** y esperar la previsualización. | Cada tarjeta dice la verdad sobre los datos: FLEX y Saffire tienen corridas en PYROS; los demás están inventariados y sus datos aún no se han ingerido. El carrusel se detiene al pasar el puntero, con el foco o con **Pausar**. |
| 0:30–0:50 | Paula | Pulsar la tarjeta **FLEX**. Se abre el detalle debajo. Señalar **PSI-69 en PSI** y el DOI. | Datos reales del inventario PSI: investigación, plataforma, fechas, objetivo y enlaces. Las acciones abren el Explorador filtrado, Análisis SI o Datos PSI. |
| 0:50–1:40 | Sebastián | Subir y pulsar **Analizar evidencia**. En la pestaña **Resumen**, leer las tres tarjetas de «Lo esencial» y una tarjeta de la interpretación de la IA. Después pulsar **Simulador** y **Pausar** a los cinco segundos. | «Lo esencial» dice qué se está viendo, qué cambió entre ensayos comparables y qué no se puede concluir; la interpretación lleva su advertencia y su base. La evidencia completa está plegada debajo, cada línea con la corrida que la publica. Las dos cámaras comparten mecha, aire, presión, temperatura, escala y reloj; solo cambia la gravedad. Las cifras alto/ancho son del modelo educativo, no una medición. |
| 1:40–2:15 | Sebastián | Volver al inicio con el logotipo y pulsar **Abrir el laboratorio 3D**. Cambiar entre Tierra y Luna. | El modo de cada vista está declarado; editar un parámetro lo marca SUPUESTO. Three.js solo se descarga al abrir esta vista. |
| 2:15–3:00 | Paula | Abrir el chat de **Pyro** y preguntar «¿Cuál ardió más tiempo?»; abrir su **Fuente**. Después preguntar «¿Por qué la llama es redonda en el espacio?». | Pyro nombra FLEX-006 (9,6 s) con el documento que lo publica. Ante una causa dice «no hay evidencia suficiente» y qué faltaría. (Alternativa: **AI Scientist** con **¿Qué presión se registró?** y «¿Cuál fue la temperatura máxima?».) Cerrar con la pregunta: ¿qué los convenció, la silueta simulada, la fotografía o el dato medido? |

**Si sobra tiempo.** Abrir **Análisis SI → Datos y gráficas** desde el detalle de FLEX y mostrar la gráfica de la tabla experimental de PSI-69: fracción molar de O₂ frente a la velocidad de combustión, sin servidor.

## Plan B: recorrido de 90 segundos sin el inicio

Si el inicio o el carrusel fallan, abrir directamente **http://127.0.0.1:4173/#comparador**. Si la proyección se interrumpe, reproducir el [vídeo local](../evidencias/demo-recorrido.webm) y continuar con imágenes fijas: [inicio en escritorio](../evidencias/orbita-escritorio.png), [comparador](../evidencias/escritorio.png), [Análisis SI](../evidencias/analisis.png) y [simulador](../evidencias/simulador.png).

| Tiempo | Acción en pantalla | Qué señalar |
|---|---|---|
| 0–25 s | Pulsar **Simulador**, dejar avanzar unos cinco segundos y pulsar **Pausar**. Desplegar **Condiciones compartidas**. | Misma escala y reloj; solo cambia la aceleración efectiva. Los cocientes son resultados del modelo educativo. |
| 25–45 s | Pulsar **Análisis SI** y leer «Lo esencial» en la pestaña **Resumen**. | Tres frases llanas con los mismos datos; la evidencia completa, plegada debajo, da cada dato con la corrida que lo publica. |
| 45–62 s | Abrir **Investigaciones → Comparador**. Elegir **FLEX-005** en A y **FLEX-006** en B. Pulsar **Fuente** de A y **Ver página local**. | En la tabla IX, la fila FLEX-005: 760 mmHg y 6,34 s. |
| 62–72 s | Cerrar y pulsar **Guardar comparación**. | El par se recupera en **Cuaderno**. |
| 72–90 s | Abrir **AI Scientist**, pulsar **¿Qué presión se registró?** y **FLEX-005 · Fragmento**. | Leer la presión y señalar el localizador. |

## Qué ensayar antes de presentar

1. Abrir la demo desde el ZIP `pyros-v2.1` en el equipo de la sala y comprobar que el carrusel se mueve, que **Pausar** lo detiene y que el detalle de FLEX se abre.
2. Hacer el recorrido completo con el proyector en tema claro; comprobar que la burbuja de Pyro no aparece sobre el carrusel (en el inicio solo se abre si se pulsa a Pyro).
3. Probar los enlaces directos `#centro` y `#simulacion` por si hay que saltar el inicio. (`#jurado` ya no abre el reto de predicción: desde RF-42 lleva al simulador.)
4. Practicar la respuesta a «¿por qué solo dos programas tienen corridas?» con [Datos PSI](inventario-datos.md).

## Preguntas probables

Para demostrar la trazabilidad del comparador, invierte FLEX-005 y FLEX-006, pulsa **Compartir comparación** y pega el enlace en una ventana privada. El orden A/B coincide. Pulsa **Descargar CSV** y busca la fila con 9,6 s, su unidad y el localizador de NASA. Para demostrar persistencia, edita la presión y un peso de un escenario, escribe una nota y guárdalo. Recarga la app, abre **Cuaderno de investigación → Abrir escenario** y verifica que regresan los valores, los pesos y la nota.

- **¿Qué se comparte?** El enlace lleva los dos identificadores públicos del catálogo. El CSV usa la misma comparación que ves en pantalla y deja vacías las mediciones ausentes. La nota personal queda en el cuaderno local.
- **¿De dónde sale el ranking recuperado?** Escenarios valida la sesión de IndexedDB y vuelve a calcular las puntuaciones con los valores y pesos guardados. Una condición editada se presenta como supuesto. El ranking describe similitud de condiciones.

- **¿Pyro inventa respuestas?** No usa un modelo generativo: responde en el navegador con los datos integrados y cita cada uno. Las definiciones del glosario (microgravedad, llama de difusión, PSI, ley d²) se marcan como explicación de PYROS, no como dato de un ensayo. Ante causas, riesgos o hipótesis responde «no hay evidencia suficiente».

- **¿Por qué solo FLEX y Saffire tienen corridas?** Son las seis corridas transcritas y verificables del catálogo, con su informe NTRS. Los otros diez programas tienen ingerida su tabla experimental original de PSI («Integrado · tabla PSI · N filas»), que Análisis SI grafica como dato publicado, pero no corridas con condiciones y observaciones comparables. [Inventario y límites](inventario-datos.md)
- **¿De dónde salen las tablas PSI?** Son los CSV originales de «Experimental table» de cada investigación en psi.nasa.gov (CC0-1.0), sin modificar y con su SHA-256 en el manifiesto. PSI-69 está en Windows-1252 y marca «sin dato» con «–»: la ingesta lo trata como dato ausente. [Cómo se ingirieron](inventario-datos.md)
- **¿El carrusel es accesible?** Tiene **Pausar/Reanudar** (WCAG 2.2.2), Anterior y Siguiente; se detiene con el puntero, con el foco de teclado y con la pestaña oculta; los clones del bucle son `aria-hidden` e `inert`, y con movimiento reducido no se mueve solo.
- **¿En órbita desaparece la gravedad?** La nave y su contenido caen juntos. Para esta comparación representamos la aceleración efectiva respecto a la cámara con el valor ideal cero.
- **¿Qué significa 2,75 en la cámara terrestre a los cinco segundos?** El contorno de emisión por encima del umbral ocupa 88 celdas de alto y 32 de ancho. Con iguales ajustes, la cámara de microgravedad ocupa 39 por 38 celdas, un cociente de 1,03. La fotografía de NASA Glenn GRC-1998-C-00485, junto a las cámaras 2D del simulador, sirve para cotejar cualitativamente las formas ([registro de fuentes](registro-fuentes.md)). [Cálculo y umbral](investigacion.md)
- **¿Dónde se comprobarían los segundos reales?** En la tabla IX del apéndice A de NASA/TP-2015-216046, página impresa 20 y página 26 del PDF. [Catálogo de fuentes](fuentes-nasa.md)
- **¿Cómo evitar que el asistente complete un dato ausente?** Cada respuesta se construye con campos de las corridas seleccionadas y sus localizadores; sin respaldo responde «no hay evidencia suficiente». [Arquitectura](arquitectura.md)
- **¿El worker aceleró el cálculo?** En el portátil medido, la mediana de espera en el hilo principal bajó de 78,4 a 0,1 ms; el lote completo tardó 125,7 ms con worker y 78,1 ms sin él. Elegimos el worker para que los controles sigan disponibles. [Resultados y protocolo](investigacion.md)
- **¿Qué puede hacer otro cliente con los datos?** Consultar el catálogo, los escenarios y el ranking por MCP local, con procedencia. [Traza de la consulta](../evidencias/consulta-mcp.json)
