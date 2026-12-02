# PYROS ante el jurado

## Presentación de tres minutos

**0:00–0:40 · Paula Gallardo.** «¿Quién cree que una vela conservaría su punta dentro de una estación espacial? Levanten la mano. En la Tierra casi siempre vemos el fuego desde el mismo laboratorio, bajo la misma gravedad. Es fácil confundir esa experiencia cotidiana con una propiedad universal. PYROS permite que una clase haga algo difícil de conseguir en un aula: cambiar la gravedad, comprometerse con una predicción y contrastarla con una fotografía de la NASA. Les propongo hacer el experimento ahora mismo».

**0:40–1:25 · Sebastián Rosero.** «Elijamos lo que votó el público. Las dos cámaras comparten mecha, aire, presión y temperatura. Sus relojes avanzan juntos. En A mantenemos gravedad terrestre; en B representamos la caída libre. Revelamos y pausamos. Miren dónde termina la punta en A y sigan el contorno de B. Bajo gravedad terrestre, el gas caliente asciende y contribuye a estirar la llama. Cuando disminuye la flotación, la difusión adquiere mayor importancia. Abajo está la fotografía de NASA Glenn, con la Tierra a la izquierda. Respalda la diferencia de forma. Las cifras de alto y ancho las calcula nuestro motor».

**1:25–2:10 · Paula Gallardo.** «Ahora cambiemos la pregunta. ¿Qué ocurrió en dos experimentos reales? En FLEX-005 y FLEX-006 se observaron gotas de metanol en microgravedad. Comparten presión y fracción de oxígeno. La primera gota empezó con 1,92 milímetros y ardió 6,34 segundos. La segunda empezó con 2,54 milímetros y ardió 9,60 segundos. Abran una cifra y llegamos a la tabla IX del informe. Podemos cotejar la fila y sus unidades aquí mismo. Dos corridas permiten describir lo sucedido. Atribuir toda la diferencia al diámetro exigiría más observaciones y control de las demás condiciones».

**2:10–3:00 · Sebastián Rosero.** «Preguntemos al asistente qué presión se registró. Devuelve la respuesta con el fragmento que la sostiene. Si pedimos la temperatura máxima de esas llamas, reconoce que falta evidencia. Durante la demo, el navegador mantiene los datos y las fuentes locales a mano. Un proceso de cálculo separado permite seguir usando los controles mientras se evalúan los dos campos. Para cerrar, vuelvan a la mano que levantaron al inicio. ¿Qué les hizo mantener o cambiar su respuesta: una silueta generada, una fotografía, o un dato medido? Saber distinguir lo que aporta cada uno es el aprendizaje que queremos llevar al aula».

## Recorrido de 90 segundos

Partir de la portada del comparador. Si se presenta en una pantalla compartida, usar zoom normal y dejar a la vista ambos registros. Tener abierto el [vídeo de respaldo](../evidencias/demo-jurado.webm) en otra pestaña.

| Tiempo | Acción en pantalla | Qué señalar |
|---|---|---|
| 0–10 s | Pulsar **Modo jurado / Predice y comprueba**. | Leer la pregunta y pedir una predicción a una persona. |
| 10–20 s | Marcar su respuesta entre **Más alargada**, **Más redondeada** y **La misma forma**. Pulsar **Revelar comparación**. | La respuesta del público queda visible con la evidencia. |
| 20–35 s | Dejar avanzar unos cinco segundos de simulación y pulsar **Pausar**. Desplegar **Condiciones de ambas cámaras**. | Comparar siluetas con la misma escala y reloj. Solo cambia la aceleración efectiva. |
| 35–45 s | Desplazarse a **La llama pierde su punta.** y señalar primero la mitad izquierda y luego la derecha de la foto. | NASA Glenn documenta la tendencia de forma para velas. Los cocientes son resultados del simulador. |
| 45–62 s | Pulsar **Volver al catálogo**. En **Registro A** elegir **FLEX-005** y en **Registro B**, **FLEX-006**. Pulsar **Fuente** de A y **Ver página local**. | Identificar en la tabla IX la fila FLEX-005, 760 mmHg y 6,34 s. |
| 62–72 s | Regresar a la pestaña PYROS y pulsar **Cerrar**. Pulsar **Guardar comparación**. | El par se puede recuperar en **Cuaderno**. |
| 72–90 s | Abrir **AI Scientist**, pulsar **¿Qué presión se registró?** y después **FLEX-005 · Fragmento**. | Leer la presión y señalar el localizador. Terminar preguntando qué evidencia convenció al jurado. |

**Plan B.** Si la proyección se interrumpe, reproducir el [vídeo local de la demo](../evidencias/demo-jurado.webm). Pedir la predicción antes de mostrar las cámaras y retomar la explicación en la fotografía. La [captura del comparador](../evidencias/escritorio.png) y la [captura del reto](../evidencias/jurado-escritorio.png) permiten continuar con imágenes fijas.

## Preguntas probables

- **¿En órbita desaparece la gravedad?** La nave y su contenido caen juntos. Para esta comparación representamos la aceleración efectiva respecto a la cámara con el valor ideal cero.
- **¿Qué significa 2,75 en la cámara terrestre a los cinco segundos?** El contorno de emisión por encima del umbral ocupa 88 celdas de alto y 32 de ancho. El cociente es adimensional. Con iguales ajustes, la cámara de microgravedad ocupa 39 por 38 celdas, un cociente de 1,03. La imagen de NASA Glenn sirve para cotejar cualitativamente las formas. [Cálculo y umbral](investigacion.md)
- **¿Dónde se comprobarían los segundos reales?** En la tabla IX del apéndice A de NASA/TP-2015-216046, página impresa 20 y página 26 del PDF. Las filas FLEX-005 y FLEX-006 describen gotas de metanol. La fotografía de las velas pertenece a otra investigación. [Catálogo de fuentes](fuentes-nasa.md)
- **¿Cómo evitar que el asistente complete un dato ausente?** Cada respuesta local se construye con campos del par seleccionado y sus localizadores. Probar «¿Cuál fue la temperatura máxima?» en FLEX-005/FLEX-006 para mostrar la respuesta de evidencia insuficiente. [Arquitectura](arquitectura.md)
- **¿El worker aceleró el cálculo?** En el portátil medido, la mediana de espera de un temporizador en el hilo principal bajó de 78,4 a 0,1 ms. El lote completo tardó 125,7 ms con worker y 78,1 ms en el hilo principal. Elegimos el worker para que los controles sigan disponibles durante el cálculo. [Resultados y protocolo](investigacion.md)
- **¿Qué puede hacer otro cliente con los datos?** Puede listar los registros y consultar uno por identificador mediante MCP local. La respuesta incluye condiciones, observaciones y procedencia. La llamada real a FLEX-005 se conserva en la [traza de la consulta](../evidencias/consulta-mcp.json).
