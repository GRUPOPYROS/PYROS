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

  # RF-03 · La predicción del modo jurado se retiró en RF-42; se conserva la comparación sincronizada.
  Escenario: Comparar forma con cámaras sincronizadas
    Dado el simulador abierto desde la navegación
    Cuando dejo avanzar las dos cámaras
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
    Entonces puedo usar el catálogo, su evidencia local y el simulador

  Escenario: Rechazar defecto
    Dado el control de calidad instalado
    Cuando se introduce un fallo de sintaxis en una prueba controlada
    Entonces el control termina con error y al corregirlo termina correctamente

  Escenario: Medir motor
    Dado el mismo motor y configuración
    Cuando se mide su ejecución directa y en worker
    Entonces ambas mediciones identifican muestras, unidades y límites

  # --- Versión 2 · plataforma científica (RF-17 a RF-29, RNF-08 a RNF-10) ---

  Escenario: Consultar la cobertura de datos
    Dado el inventario de los 12 programas del reto con sus investigaciones PSI
    Cuando abro la vista de datos PSI
    Entonces cada programa muestra sus investigaciones, DOI, licencia, tamaño declarado y estado de cada archivo
    Y un programa con archivos pendientes no aparece como «integrado» sino con su fracción de cobertura

  Escenario: Ingerir una tabla PSI
    Dado un archivo CSV de tabla experimental en la carpeta local de datos crudos
    Cuando ejecuto la ingesta
    Entonces el manifiesto registra SHA-256, tamaño, formato, licencia y versión del procesador
    Y cada columna conserva su nombre y su unidad original
    Y una celda vacía queda como dato ausente, nunca como cero

  Escenario: Ingerir las tablas originales de PSI
    Dadas las tablas experimentales originales descargadas de PSI, alguna en Windows-1252
    Cuando ejecuto la ingesta
    Entonces el texto conserva sus caracteres y el guion largo «–» queda como dato ausente
    Y las filas que solo tienen separadores se omiten y se cuentan
    Y el número de filas declarado por PSI se compara contando la cabecera

  Escenario: Calcular una tendencia reproducible
    Dados los ensayos ingeridos con una variable de entrada y una de salida en la misma unidad
    Cuando pido la tendencia
    Entonces obtengo pendiente, intercepto, R² y n con las filas usadas
    Y con menos de 3 puntos o unidades mezcladas el motor se niega y explica por qué

  Escenario: Conversar con memoria y citas
    Dada una conversación abierta en AI Scientist
    Cuando pregunto por un experimento y después pregunto «¿y su presión?»
    Entonces la segunda respuesta usa el experimento de la pregunta anterior
    Y cada afirmación muestra sus fuentes y su etiqueta de origen
    Y «¿Cuánto duró FLEX-005?» o una paráfrasis cita primero el tiempo de combustión medido, no el resumen, aunque llegue codificada en Latin-1

  Escenario: Verificar una respuesta
    Dada una respuesta generada que cita un valor que no coincide con la fuente
    Cuando la verificación automática la revisa
    Entonces la respuesta se retiene y se muestra «no hay evidencia suficiente», el motivo y el dato que falta
    Y la opinión del verificador separado aparece solo como señal adicional

  Escenario: Separar similitud y riesgo
    Dado un escenario de misión y el ranking de ensayos por similitud
    Cuando consulto el riesgo
    Entonces veo «Estimación de riesgo no disponible» y la lista de datos que faltan
    Y la similitud se rotula como similitud de condiciones

  Escenario: Habilitar o retener una recomendación
    Dados umbrales configurados de cobertura, similitud, verificación y número de ensayos
    Cuando la evidencia los supera
    Entonces aparece una RECOMENDACIÓN con fuentes, supuestos, aplicabilidad e incertidumbre
    Y cuando no los supera PYROS se abstiene y dice qué dato falta

  Escenario: Descargar un informe
    Dada una conversación con respuestas verificadas
    Cuando descargo el informe
    Entonces obtengo un archivo Markdown o HTML con preguntas, respuestas, citas, cálculos, verificación, versiones y límites

  Escenario: Explorar la escena 3D
    Dado el laboratorio 3D
    Cuando cambio de Tierra a órbita, Luna y Marte y edito el oxígeno
    Entonces la escena actualiza el vector de gravedad, los sensores y la escala con unidades
    Y la vista indica si es visualización de datos, escenario exploratorio o simulación validada no disponible

  Escenario: Ver la llama en volumen
    Dado el laboratorio 3D con FLEX-005 en órbita
    Cuando observo la cámara de combustión
    Entonces veo un laboratorio completo con la gota a escala real y una llama en volumen que cambia con el tiempo
    Y la gota se consume según la ley d² con la tasa publicada hasta el diámetro de extinción publicado
    Y la vista declara qué es dato publicado, qué es SUPUESTO y que la simulación validada no está disponible

  Escenario: Manejar el laboratorio desde el HUD
    Dado el laboratorio 3D con FLEX-005
    Cuando cambio el oxígeno, el entorno y la corrida desde la consola del instrumento
    Entonces la llama cambia sin salir del laboratorio y la telemetría muestra gravedad, flujo, tiempo y diámetro
    Y al pulsar «Cámara de vídeo» veo la gota desde el objetivo de la cámara, a través de la ventana

  Escenario: Guardar entre dispositivos y borrar mis datos
    Dado que uso PYROS sin cuenta
    Cuando exploro, comparo y consulto la IA
    Entonces todo funciona sin iniciar sesión
    Y cuando inicio sesión con Google y acepto el aviso puedo guardar, exportar en JSON y borrar mi cuenta con todos sus datos

  Escenario: Agotar la cuota de IA
    Dada una cuota diaria configurada por el administrador
    Cuando la supero
    Entonces veo un estado de cuota agotada con la hora de reinicio
    Y un usuario sin rol de administrador no puede cambiar la cuota

  Escenario: Cambiar el tema
    Dado un sistema operativo en modo claro
    Cuando abro PYROS
    Entonces se muestra el tema claro y puedo cambiar al oscuro con un control accesible
    Y ambos temas cumplen contraste AA

  Escenario: Recibir ayuda de Pyro
    Dada la mascota Pyro en la esquina inferior derecha
    Cuando visito una sección por primera vez
    Entonces Pyro ofrece un consejo contextual que desaparece solo y no se repite
    Y puedo detener su animación u ocultarlo desde Preferencias

  Escenario: Rechazar entradas inválidas
    Dado el servicio de PYROS
    Cuando envío un cuerpo demasiado grande, JSON inválido o una solicitud sin encabezado CSRF
    Entonces recibo un error genérico sin trazas y no se guarda nada

  Escenario: Contar la cuota de cada visitante detrás del proxy
    Dado el servicio desplegado detrás de un proxy inverso de confianza
    Cuando dos visitantes anónimos preguntan al AI Scientist
    Entonces cada uno gasta su propia cuota diaria y su propio límite de tasa
    Y una IP escrita por el visitante en X-Forwarded-For no cambia su cuota si el servicio no confía en un proxy

  Escenario: Consultar la salud del servicio
    Dado el servicio en marcha
    Cuando consulto /api/health
    Entonces veo el estado de la base de datos y del proveedor de IA sin datos personales

  Escenario: Revisar costes
    Dado el despliegue descrito con PostgreSQL, API y Ollama en un servidor
    Cuando reviso docs/costes.md
    Entonces cada precio cita su página oficial y la fecha de lectura
    Y el total mensual estimado no supera unos USD 30, con los puntos sin confirmar marcados como PENDIENTE

  Escenario: Desplegar de forma reproducible
    Dado el Dockerfile y el docker-compose.yml del repositorio
    Cuando reviso imágenes, instalación, usuario, red y variables
    Entonces cada imagen tiene versión exacta, la instalación usa el lockfile y el servicio corre sin privilegios
    Y solo la API publica un puerto, en loopback, y compose se detiene si falta un secreto obligatorio

  Escenario: Explorar evidencia en el Centro SI
    Dado el Centro de inteligencia SI abierto
    Cuando filtro por un programa o un combustible y selecciono varias corridas
    Entonces la tabla, las gráficas, los ensayos comparables, las clasificaciones y el resumen muestran la misma selección
    Y cada valor tiene unidad y fuente, y los programas PSI muestran su estado de cobertura real

  Escenario: Graficar evidencia sin inventar series
    Dado una selección con gotas FLEX y una investigación PSI sin tabla ingerida
    Cuando abro las gráficas
    Entonces veo la ley d² calculada junto al diámetro de extinción publicado y la diferencia entre ambos
    Y la investigación PSI muestra «sin tabla ingerida» con su enlace a PSI, sin puntos de ejemplo

  Escenario: Clasificar sin confundir similitud y riesgo
    Dado la selección y un escenario de referencia
    Cuando reviso las clasificaciones
    Entonces similitud, cobertura de la evidencia y riesgo aparecen separados con su criterio y desglose
    Y el riesgo se declara no disponible con los datos que faltan

  Escenario: Interpretar la selección con evidencia
    Dado una selección de corridas
    Cuando pido la interpretación SI
    Entonces cada cifra del resumen enlaza su fuente o su cálculo
    Y si falta evidencia o no hay servidor, PYROS lo dice en lugar de inventar

  Escenario: Comparar dos ensayos en 3D lado a lado
    Dado dos corridas seleccionadas
    Cuando activo la vista 3D lado a lado
    Entonces veo dos escenas con la misma escala y sus parámetros, rotuladas como no validadas

  Escenario: Abrir PYROS en la página de inicio
    Dado que abro PYROS sin ruta
    Cuando se carga la página de inicio
    Entonces veo «Analizar evidencia», «Explorar investigaciones» y «Abrir simulador»
    Y los bloques del laboratorio de simulación, AI Scientist y Análisis SI abren su módulo real
    Y con movimiento reducido el logo y el carrusel quedan quietos

  Escenario: Compartir un enlace a un módulo
    Dado un enlace «#explorar/FLEX»
    Cuando lo abro
    Entonces veo el Explorador filtrado por las corridas de FLEX
    Y el botón atrás del navegador vuelve a la pantalla anterior

  Escenario: Recorrer los programas en el carrusel
    Dado el inventario de 12 programas
    Cuando el carrusel avanza solo
    Entonces cada tarjeta dice cuántas corridas hay en PYROS, si su tabla PSI está integrada o que los datos aún no están ingeridos
    Y se detiene al pasar el puntero, al enfocar una tarjeta, al pulsar «Pausar» o al ocultar la pestaña

  Escenario: Previsualizar un programa
    Dado el carrusel de programas
    Cuando paso el puntero sobre una tarjeta o la enfoco con el teclado
    Entonces veo su nombre, investigaciones, plataforma, fechas, objetivo, estado y enlaces
    Y lo que falta aparece como «no reportado»

  Escenario: Ver el detalle de un programa
    Dado el carrusel de programas
    Cuando pulso Enter sobre la tarjeta de FLEX
    Entonces el carrusel se detiene y el foco pasa a un panel de detalle con acciones reales
    Y al cerrarlo el foco vuelve a la tarjeta y el carrusel se reanuda

  Escenario: Usar PYROS en cualquier pantalla
    Dado un teléfono de 320 px, una tableta, un portátil de 1440 px o un monitor de 2560 px
    Cuando recorro el inicio, el comparador, el explorador, los escenarios, la simulación y el laboratorio 3D
    Entonces la página nunca se desplaza en horizontal y los controles de la cabecera no se solapan
    Y con pantalla táctil cada control mide al menos 44 × 44 px y los campos no fuerzan el zoom

  Escenario: Usar PYROS sin servidor
    Dado el build estático servido sin la API de PYROS
    Cuando abro AI Scientist, Datos PSI y Cuenta
    Entonces el comparador, el laboratorio y la recuperación local de v1 siguen funcionando
    Y las funciones que requieren el servidor dicen que no están disponibles en lugar de fallar

  Escenario: RF-42 Recorrido de investigación sin modo jurado
    Dado que abro PYROS
    Cuando elijo Análisis SI
    Entonces puedo consultar evidencia, clasificaciones e interpretación
    Y el enlace antiguo de jurado abre el simulador sin predicción obligatoria
    Y junto a las cámaras 2D veo la fotografía NASA de la vela en gravedad terrestre y en microgravedad

  Escenario: RF-43 Preguntar a Pyro por los datos de la NASA
    Dado que abro el chat de Pyro sin servidor de PYROS
    Cuando pregunto «¿Qué pasó en la comparación?»
    Entonces Pyro enumera lo que cambió y lo que se observó en la pareja del comparador, con valores, unidades y fuentes
    Y no añade causas, predicciones ni riesgos

  Escenario: RF-43 Pyro se abstiene sin evidencia
    Dado el chat de Pyro abierto
    Cuando pregunto por qué se apagó una llama o qué pasaría en Marte
    Entonces responde «no hay evidencia suficiente» y dice qué dato faltaría

  Escenario: RF-44 Atmósfera lunar con cifras del reto oficial
    Dado el escenario «Base lunar y rover presurizado»
    Cuando consulto su oxígeno y su presión
    Entonces veo 30 % de O₂ y 70,3 kPa (10,2 psi) con la página oficial del reto como fuente
    Y Marte sigue marcado como SUPUESTO porque no hay cifra publicada

  Escenario: RF-45 Descargar una tabla PSI para modelado
    Dado que abro Datos PSI
    Cuando descargo la tabla de PSI-69 en CSV o en JSON
    Entonces obtengo sus 274 filas con la cabecera original y, en JSON, su DOI, licencia y SHA-256

  Escenario: RF-46 Ver las investigaciones más relevantes para un hábitat
    Dado que abro Análisis SI
    Cuando elijo «Base lunar y rover presurizado»
    Entonces las 19 investigaciones aparecen ordenadas con su puntuación y su desglose por criterio
    Y el panel dice que la gravedad parcial no tiene datos en PSI y que el orden no es un riesgo

  Escenario: RF-47 Ver qué investigación respalda cada control de seguridad
    Dado que abro Análisis SI
    Cuando consulto «Investigación por control y equipo de seguridad»
    Entonces veo prevención, detección y supresión con las investigaciones que vincula la página del reto y su sección
    Y las demás investigaciones con ese eje aparecen aparte como clasificación PYROS
    Y el control de fuentes de ignición aparece sin investigación vinculada

  Escenario: RF-48 Consultar las aplicaciones en la Tierra
    Dado que abro Análisis SI
    Cuando consulto las aplicaciones en la Tierra
    Entonces veo extintores de niebla de agua fina, detección de humo y equipo de bomberos con la página del reto como fuente
    Y una advertencia de que no se vinculan a investigaciones PSI concretas

  Escenario: RF-49 Interpretación prudente sin servidor
    Dado que abro Análisis SI sin servidor de PYROS
    Cuando elijo dos corridas o un hábitat
    Entonces leo una interpretación etiquetada como INTERPRETACIÓN DE IA, hecha con reglas en el navegador y con sus corridas o investigaciones
    Y ninguna frase atribuye causas, predice ni valora la seguridad

  @RF-50
  Escenario: Inicio limpio con visualización contextual y gestos
    Dado que abro el inicio de PYROS
    Entonces el encabezado muestra la marca y las acciones sin fotografía circular
    Y la fotografía NASA aparece dentro del laboratorio debajo del carrusel
    Cuando arrastro las tarjetas o uso la rueda del ratón
    Entonces el carrusel se desplaza sin abrir un detalle accidental
    Y puedo abrir los detalles con clic o teclado
    Y con movimiento reducido las partículas quedan quietas

  @RNF-15
  Escenario: Primer fotograma anterior a la inicialización de WebGL
    Dado que la marca temporal del fotograma precede al reloj inicial
    Cuando calculo el avance del laboratorio 3D
    Entonces el intervalo es cero y la animación no recibe tiempo negativo

  Escenario: RF-51 Pyro explica una investigación en español
    Dado el chat de Pyro abierto
    Cuando pregunto «explícame el FLEX-2» o «dame los datos sobre flex 2»
    Entonces Pyro explica en español qué es FLEX-2, dónde y cuándo se hizo, qué quemó y qué buscaba
    Y muestra los 8 ensayos de su tabla con la fuente, sin mezclarlo con FLEX

  Escenario: RF-52 Burbujas que no estorban
    Dado que entro en una pantalla nueva
    Cuando Pyro muestra su consejo
    Entonces la burbuja no tiene botones, no se lee en voz alta y desaparece a los 4 segundos
    Y Pyro se anima salvo que lo desactive en Preferencias o el sistema pida reducir el movimiento

  @RNF-16
  Escenario: RNF-16 El HUD 3D no tapa la escena
    Dado el laboratorio 3D en escritorio
    Cuando miro la escena
    Entonces la barra de vistas queda encima, la consola de telemetría, misión y parámetros queda al lado y ningún panel tapa la escena
    Y en un móvil la consola baja bajo la escena sin desplazamiento horizontal

  @RF-53
  Escenario: RF-53 Análisis SI se entiende de un vistazo
    Dado Análisis SI con las 6 corridas
    Cuando abro la pestaña Resumen
    Entonces leo qué estoy viendo, qué cambió y qué no se puede concluir en tres tarjetas
    Y la interpretación de la IA aparece en tarjetas con su advertencia
    Y las demás secciones están en pestañas que manejo con el teclado

  @RF-54
  Escenario: RF-54 Pyro responde preguntas generales y superlativos con datos citados
    Dado el chat de Pyro abierto
    Cuando pregunto «¿qué es la microgravedad?» o «¿cuál ardió más tiempo?»
    Entonces Pyro explica el concepto marcado como explicación de PYROS, con datos citados que lo respaldan
    Y nombra FLEX-006 con 9.6 s como la corrida que ardió más tiempo
    Y «gracias» recibe una respuesta corta sin datos de la pregunta anterior

  @RNF-17
  Escenario: RNF-17 El orquestador delega en dos agentes especializados
    Dado que el orquestador recibe una tarea de diseño y otra del laboratorio 3D
    Cuando delega cada una en su agente con archivos, criterio y comando de verificación
    Entonces el agente diseno solo edita estilos, marcado visual, capturas y presentación
    Y el agente simulacion-3d solo edita el motor, el laboratorio 3D y sus pruebas
    Y ninguno de los dos fusiona ni publica: el orquestador revisa e integra

  @RF-55
  Escenario: RF-55 Tendencia lineal con incertidumbre en una tabla PSI
    Dado que abro «Datos y gráficas» en Análisis SI con la tabla PSI-69 de FLEX
    Cuando marco «Mostrar tendencia lineal»
    Entonces veo la recta y su banda del 95 % etiquetadas RESULTADO DEL MODELO
    Y leo n, la pendiente con su intervalo del 95 %, r y R² con unidades
    Y leo qué otras condiciones varían en esas filas y que la tendencia no indica causa

  @RNF-18
  Escenario: RNF-18 Abrir la demo pública sin instalar nada
    Dado que se fusiona un cambio en main
    Cuando termina el flujo de GitHub Pages
    Entonces https://grupopyros.github.io/PYROS/ abre el inicio de PYROS
    Y «Ver página local» de una fuente abre su ficha dentro de /PYROS/evidence/

  @RF-60
  Escenario: RF-60 Guardar una comparación en mi cuenta
    Dado un par guardado en el cuaderno local
    Cuando inicio sesión con Google
    Entonces la cabecera muestra mi nombre y el cuaderno me pide aceptar el aviso antes de guardar en el servidor
    Cuando acepto el aviso y pulso «Guardar en mi cuenta»
    Entonces el par aparece en Cuenta y puedo recuperar A y B en el comparador
    Y al cerrar sesión el par sigue en el cuaderno local

  @RF-61
  Escenario: RF-61 Recorrer una demostración de PYROS con teclado
    Dado el inicio de PYROS y una copia estática sin servidor
    Cuando abro el recorrido de 90 segundos y avanzo con el teclado
    Entonces veo un dato NASA con su fuente, un par A/B y las dos cámaras del modelo
    Y puedo leer una respuesta de Pyro con su fuente y los límites del modelo
    Y puedo retroceder o empezar de nuevo sin esperar un temporizador
