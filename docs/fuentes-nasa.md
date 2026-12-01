# Evidencia científica de PYROS

La ficha 11 de *Space Apps 2026 · Datos y enlaces de descarga* (p. 30 del PDF de la consigna) remite a los experimentos de combustión en microgravedad y al portal Physical Sciences Informatics. Para permitir que el jurado reconstruya cada cifra, PYROS usa dos informes de los equipos experimentales depositados en el NASA Technical Reports Server. La selección contiene seis corridas y una imagen de referencia independiente.

## Dos gotas en la Estación Espacial Internacional

Dietrich et al. (2015), NASA/TP-2015-216046, apéndice A, tabla IX. Las definiciones están en la página 19 impresa. Las filas se encuentran en la página 20 impresa, página 26 del PDF. Ambas corresponden al 31 de marzo de 2009. En cada una, la cámara experimental contenía metanol como combustible y una atmósfera con fracciones molares de 0.21 de O₂ y 0.79 de N₂, a 760 mmHg. La app presenta el oxígeno como 21 % molar. [Registro bibliográfico NASA](https://ntrs.nasa.gov/citations/20150023456) · [Tabla IX](https://ntrs.nasa.gov/api/citations/20150023456/downloads/20150023456.pdf#page=26)

| Corrida e ID de ingeniería | Diámetro inicial de gota (mm) | Diámetro de gota a la extinción visible (mm) | Constante de combustión (mm²/s) | Tiempo de combustión (s) |
| --- | ---: | ---: | ---: | ---: |
| FLEX-005 · 30CAL03 | 1.92 | 0.81 | 0.48 | 6.34 |
| FLEX-006 · 40CAL01 | 2.54 | 1.53 | 0.51 | 9.6 |

La diferencia observada de tiempo es 3.26 s. La tabla permite comparar gotas de distintos diámetros iniciales bajo la misma composición y presión nominal. Para establecer un efecto causal harían falta más corridas y un análisis de otras condiciones. El diámetro de extinción mide el líquido al desaparecer la llama visible. El registro conserva la velocidad de aire como dato ausente porque la tabla carece de ese campo. [Transcripción para consulta local](../public/evidence/flex.html)

El PDF local reproduce las páginas impresas 19 y 20 del informe original. La primera define los términos de la tabla y la segunda conserva sus encabezados y las dos filas elegidas. NTRS permite el uso público del informe. [Páginas originales para consulta sin conexión](../public/evidence/flex-tabla-ix.pdf)

## Cuatro ensayos Saffire en Cygnus

Urban et al. (2021), ICES-2021-266, tabla 2, p. 8 del PDF. Las columnas I-1, III-1, IV-1 y V-2 resumen pruebas sobre tejidos en los vehículos Cygnus. El identificador de PYROS añade el prefijo SAFFIRE a la columna original. SIBAL es un tejido de algodón y fibra de vidrio. [Registro bibliográfico NASA](https://ntrs.nasa.gov/citations/20210011521) · [Tabla 2](https://ntrs.nasa.gov/api/citations/20210011521/downloads/ICES%202021-266%200503-2021%20final.pdf#page=8)

| Columna | Material | Flujo (cm/s) | O₂ (%) | Presión (kPa) | Longitud estable de llama (cm) | Longitud máxima de llama (cm) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| I-1 | SIBAL | 20 | 21 | 100 | 4 | 6.2 |
| III-1 | SIBAL | 25 | 21 | 100 | 5 | 8.2 |
| IV-1 | SIBAL | 20 | 22 | 100 | 8.5 | 11.0 |
| V-2 | Algodón de punto | 20 | 26.2 | 70.7 | 10.0 | 14.0 |

I-1 y III-1 comparten material, presión, oxígeno y geometría tabulados. Entre IV-1 y V-2 cambian material, presión y oxígeno. La sección III.C discute la influencia de las paredes del conducto. Comparar longitudes con tiempos o con el diámetro de las gotas FLEX mezclaría magnitudes diferentes. [Transcripción para consulta local](../public/evidence/saffire.html)

## La observación de gravedad

La fotografía GRC-1998-C-00485 de NASA Glenn Research Center presenta una vela en gravedad terrestre a la izquierda y otra en microgravedad a la derecha. La menor convección por flotabilidad permite que la llama sea más redondeada en microgravedad. El jurado puede contrastar esa tendencia cualitativa con la predicción del simulador. La imagen carece de escala para convertir píxeles en centímetros y pertenece a un experimento distinto de las seis corridas. [Imagen y crédito NASA](https://science.nasa.gov/image-detail/amf-grc-1998-c-00485/) · [Descripción de NASA](https://www.nasa.gov/image-article/candle-flame-1g-vs-microgravity/) · [Guía PSI, fig. 6](https://www.nasa.gov/wp-content/uploads/2020/05/psi_researchers_guide-tagged.pdf#page=13)

El archivo local `public/media/candle-gravity.jpg` conserva la fotografía original, en formato JPEG de 1920 × 1536 px. Crédito en la aplicación y en los materiales derivados: NASA Glenn Research Center. SHA-256 de la copia original: `b383d784e99e5316cff04286ab3f8bbba0ff4bde5799ea33e02fa1033961d18f`. [Archivo fotográfico original](https://images-assets.nasa.gov/image/GRC-1998-C-00485/GRC-1998-C-00485~large.jpg)

## Reproducir la selección

En `src/data/catalog.json`, cada valor enlaza la fuente de su corrida mediante `sourceId`. El localizador incluye tabla y fila o columna. `url` dirige a la página exacta del PDF original y `localUrl` abre una transcripción de PYROS que funciona sin red. Se conservaron las cifras decimales publicadas, las unidades originales de presión y las celdas ausentes. Los textos explicativos en español son paráfrasis del equipo PYROS.
