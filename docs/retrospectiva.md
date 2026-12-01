# Retrospectiva de PYROS

La decisión que más cambió la demostración fue pedir una predicción antes de revelar las dos cámaras. Esa pausa da al público una pregunta concreta con la que mirar la simulación. La fotografía de NASA Glenn permite después discutir qué parte del resultado se ha contrastado. Queda pendiente verificar con estudiantes si distinguen mejor una observación experimental de una salida del modelo después de usar PYROS. [Recorrido de defensa](defensa.md)

## Tres decisiones que podemos defender

| Decisión | Qué ocurrió | Qué aprendimos |
|---|---|---|
| Mostrar el dato junto a su fila y unidad | FLEX-005 y FLEX-006 permiten seguir los 6,34 y 9,60 s desde el comparador hasta la tabla IX. Los dos registros comparten presión y fracción de oxígeno, y difieren en diámetro inicial. | Una afirmación descriptiva concreta se puede comprobar en segundos. Para estudiar causalidad convendría ampliar la serie y controlar las variables disponibles. [Fuentes](fuentes-nasa.md) |
| Acotar el motor a un modelo reproducible | El campo de transporte prescrito permite calcular cualquier instante con los mismos parámetros. Una revisión detectó que la llama terrestre alcanzaba el borde superior de la malla. Se ajustó la escala y se probó que el contorno de emisión quedara dentro del dominio. | Antes de interpretar un cociente geométrico hay que verificar que la ventana contenga el contorno que mide. [Modelo y comprobación](investigacion.md) |
| Medir por separado capacidad de respuesta y duración total | En cinco rondas por configuración, el worker redujo la mediana de espera del temporizador a 0,1 ms. El lote tardó 125,7 ms frente a 78,1 ms en el hilo principal. | El coste de transferir fotogramas importa. El beneficio observado fue liberar el hilo que atiende los controles. Un temporizador permite repetir el ensayo; la interacción táctil merece su propia medición. [Datos brutos](../evidencias/medicion-motor.json) |

## Evidencia y preguntas abiertas

La foto de velas respalda la tendencia de forma entre gravedad terrestre y microgravedad. Las edades de combustión registradas en FLEX pertenecen a gotas de metanol. La interfaz presenta ambos materiales en contextos separados y permite consultar su procedencia. Faltan observaciones calibradas para atribuir precisión cuantitativa a las siluetas y comprobar su evolución temporal. [Fuentes NASA](fuentes-nasa.md) · [Alcance del motor](investigacion.md)

Las capturas de escritorio y tableta documentan tamaños de pantalla. Una evaluación con alumnado y docentes permitiría medir comprensibilidad y uso táctil real. La demostración tiene respaldo audiovisual preparado para la presentación. [Captura de tableta](../evidencias/tablet-jurado.png) · [Vídeo del modo jurado](../evidencias/demo-jurado.webm)

## Próxima iteración

1. **Contrastar la evolución del contorno.** Buscar una secuencia experimental con escala espacial, intervalo temporal y condiciones documentadas. Registrar el criterio de segmentación antes de superponer perfiles y publicar los errores junto con los fotogramas. Si únicamente hay fotografía, mantener la comparación cualitativa.
2. **Probar la lección en un aula.** Pedir una predicción individual, recoger la explicación posterior y evaluar con el mismo criterio si cada estudiante identifica el dato medido, la salida calculada y el límite de su conclusión. Conservar resultados agregados.
3. **Medir controles en equipos de clase.** Repetir el ensayo en tableta física con WebGL y vista plana, y cronometrar el intervalo entre el toque en **Pausar** y el último fotograma visible. Registrar dispositivo, navegador y dispersión de los tiempos.
4. **Ampliar FLEX con criterio de comparabilidad.** Incorporar filas adicionales del mismo informe y verificar con una segunda lectura unidades, identificadores y campos ausentes. Publicar el conjunto de selección para que otra clase pueda repetir la comparación.
