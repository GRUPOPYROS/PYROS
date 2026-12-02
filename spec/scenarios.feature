# language: es
Característica: Laboratorio PYROS para demostración con evidencia
  Escenario: Comparar corridas
    Dado el catálogo NASA y dos corridas seleccionables
    Cuando elijo una como A y otra como B
    Entonces veo las condiciones y resultados con unidades, el localizador de fuente y los límites
    Y una medición ausente aparece como «no reportado»

  Escenario: Reabrir comparación
    Dado un par de corridas seleccionado
    Cuando guardo ese par, cambio la selección y recargo la página
    Entonces puedo abrirlo desde el historial y recuperar sus dos identificadores en orden

  Escenario: Predecir forma
    Dado el modo jurado abierto desde inicio
    Cuando elijo una hipótesis y revelo el resultado
    Entonces ambas cámaras muestran el mismo instante y escala bajo gravedades distintas
    Y al pausar o reiniciar cambian simultáneamente el reloj y las medidas de ambas

  Escenario: Variar gravedad
    Dado un mismo estado inicial y un mismo número de pasos
    Cuando repito la corrida con los mismos parámetros obtengo el mismo campo
    Y cuando cambio gravedad la geometría calculada responde

  Escenario: Extinguir por falta de oxígeno
    Dado el laboratorio de exploración con dos cámaras
    Cuando bajo el oxígeno a 0 %
    Entonces ninguna cámara emite luz y ambas indican «Sin llama»
    Y cuando restauro 21 % vuelve a mostrarse la relación alto/ancho

  Escenario: Ordenar altura por gravedad
    Dadas las mismas condiciones y el mismo instante
    Cuando calculo la llama en Luna, Marte y Tierra
    Entonces la altura medida desde la emisión crece en ese orden
    Y en microgravedad sin flujo lateral el campo es simétrico

  Escenario: Validar el catálogo versionado
    Dado el catálogo v2 con investigaciones, corridas, mediciones y fuentes
    Cuando se valida contra el esquema 2.0.0
    Entonces cada medición resuelve su fuente con organización, año y página
    Y cada valor normalizado se reproduce desde el original con su conversión registrada
    Y un catálogo con una fuente inexistente o un dato ausente normalizado se rechaza

  Escenario: Comparar varias corridas
    Dado el explorador con filtros por programa, combustible, presión, O₂ y flujo
    Cuando selecciono tres corridas de investigaciones distintas
    Entonces veo qué variables coinciden, cuáles difieren y cuáles faltan, con sus unidades originales
    Y un aviso explica por qué no forman un experimento controlado

  Escenario: Definir un escenario
    Dada una plantilla de escenario ISS con fuente para presión y O₂
    Cuando edito el flujo y no tengo una fuente para ese valor
    Entonces el parámetro queda marcado como «SUPUESTO DE ESCENARIO»
    Y el escenario no se presenta como recomendación de diseño

  Escenario: Distinguir el origen de la información
    Dada una pantalla con datos del catálogo, una simulación, un ranking y una respuesta del asistente
    Cuando la recorro con teclado o lector de pantalla
    Entonces cada bloque anuncia su etiqueta: DATO PUBLICADO, RESULTADO DEL MODELO, RANKING, INTERPRETACIÓN DE IA o SUPUESTO

  Escenario: Ordenar por similitud
    Dado un escenario y pesos por variable
    Cuando calculo el ranking dos veces con la misma entrada
    Entonces obtengo el mismo orden y el mismo desglose
    Y una corrida sin flujo reportado muestra esa variable como ausente, sin valor imputado
    Y el resultado se rotula como similitud de condiciones, no como riesgo

  Escenario: Guardar una sesión de investigación
    Dados filtros, un escenario editado, una nota y dos citas seleccionadas
    Cuando guardo, recargo y exporto
    Entonces recupero todo y el JSON exportado contiene las citas con su fuente

  Escenario: Preguntar con y sin evidencia
    Dado un registro con una medición respaldada y otra ausente
    Cuando pregunto por cada medición
    Entonces obtengo la cita local pertinente o una explicación de la evidencia faltante

  Escenario: Consultar registro
    Dado un cliente conectado por stdio
    Cuando descubre herramientas y solicita una corrida publicada
    Entonces recibe los valores del catálogo con procedencia y solo dispone de lecturas

  Escenario: Presentar en tablet
    Dado un viewport horizontal de iPad y WebGL no disponible
    Cuando comparo y pauso la experiencia
    Entonces puedo leer los resultados y consultar la fuente con la representación 2D

  Escenario: Usar el laboratorio con teclado y lector de pantalla
    Dado el sistema configurado para reducir movimiento
    Cuando abro la simulación
    Entonces arranca en pausa y los atajos Espacio y R están anunciados
    Y cada deslizador expone su valor con unidad y ningún texto visible mide menos de 11 px

  Escenario: Desconectar red externa
    Dado el proyecto instalado y el servidor local en ejecución
    Cuando se bloquea el acceso a dominios externos
    Entonces puedo usar el catálogo, su evidencia local y el modo jurado

  Escenario: Rechazar defecto
    Dado el control de calidad instalado
    Cuando se introduce un fallo de sintaxis en una prueba controlada
    Entonces el control termina con error y al corregirlo termina correctamente

  Escenario: Medir motor
    Dado el mismo motor y configuración
    Cuando se mide su ejecución directa y en worker
    Entonces ambas mediciones identifican muestras, unidades y límites
