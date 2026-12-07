# Inventario de datos y límites científicos de PYROS v2

Este documento resume qué datos usa PYROS, de dónde salen, cuáles faltan y qué **no** se puede concluir con ellos. El modelo de datos está en [modelo de datos](modelo-datos.md); la procedencia de las mediciones del catálogo, en [fuentes NASA](fuentes-nasa.md).

## 1. Fuentes que usa la aplicación

| Fuente | Contenido | Estado | Etiqueta en pantalla |
|---|---|---|---|
| `src/data/catalog.v2.json` | 6 corridas: FLEX-005 y FLEX-006 (Dietrich et al., 2015, tabla IX) y Saffire I-1, III-1, IV-1 y V-2 (Urban et al., 2021, tabla 2). Cada medición lleva valor, unidad original y `sourceId`. | Integrado | DATO PUBLICADO |
| `src/data/scenarios.json` | Plantillas ISS, Luna, Marte y Tierra. La gravedad viene de NASA Planetary Fact Sheet - Metric, con un decimal. | Integrado | DATO PUBLICADO o SUPUESTO por parámetro |
| `data/psi/inventario.json` | 12 programas del reto y 19 investigaciones PSI, leídas el 2026-12-02 en las páginas públicas | Integrado (metadatos) | — |
| `data/psi/tablas/` y `manifest.json` | Tablas experimentales PSI ingeridas | **1 de 18**: la tabla experimental de PSI-69 (FLEX), 275 filas y 15 columnas | Página pública de PSI-69, consultada el 2026-12-07 (ver abajo) |
| `public/evidence/` | Fichas locales y extracto PDF de la tabla IX de FLEX | Integrado | DATO PUBLICADO |

**Método del inventario.** Se leyeron en el navegador las páginas públicas del repositorio PSI y la página de cada investigación. No se descargaron archivos ni se usó la API interna `/geode-py/ws/`. PSI muestra los tamaños en base binaria (24 780 bytes aparecen como «24.2 KB»).

## 2. Las 19 investigaciones PSI

| PSI | Programa | Investigación | Plataforma (según PSI) | Licencia | Tamaño declarado | Filas de la tabla experimental | Ejes de seguridad (SUPUESTO) |
|---|---|---|---|---|---|---|---|
| PSI-10 | ACME | ACME / Flame Design | ISS | no mostrada | 1.98 TB | 208 | — |
| PSI-20 | ACME | ACME - Burning Rate Emulator | ISS | CC0-1.0 | 1.85 TB | 19 | prevención |
| PSI-21 | ACME | ACME / Coflow Laminar Diffusion Flame | ISS | CC0-1.0 | 1.82 TB | 33 | — |
| PSI-22 | ACME | ACME Electric-Field Effects | ISS | CC0-1.0 | 884.95 GB | 33 | — |
| PSI-23 | ACME | ACME - Structure and Response | ISS | CC0-1.0 | 728.45 GB | sin tabla | — |
| PSI-159 | ACME | ACME / Cool Flames Investigation | ISS | CC0-1.0 | 1.90 TB | 1016 | — |
| PSI-26 | BASS | Burning and Suppression of Solids | ISS | CC0-1.0 | 152.32 GB | 123 | prevención, supresión |
| PSI-25 | BASS-II | Burning and Suppression of Solids - II | ISS | CC0-1.0 | 255.77 GB | 130 | prevención, detección, supresión |
| PSI-69 | FLEX | Flame Extinguishment Experiment | ISS | CC0-1.0 | 860.39 GB | 275 | supresión |
| PSI-68 | FLEX-2 | Flame Extinguishment Experiment - 2 | ISS | CC0-1.0 | 1.11 TB | 9 | supresión |
| PSI-39 | CFI | Cool Flames Investigation | ISS | CC0-1.0 | 669.52 GB | 88 | — |
| PSI-107 | SPICE | Smoke Point In Co-flow Experiment | ISS | CC0-1.0 | 6.47 GB | 470 | detección |
| PSI-106 | SLICE | Structure and Liftoff In Combustion Experiment | ISS | CC0-1.0 | 67.91 GB | 13 | — |
| PSI-102 | SAME | Smoke and Aerosol Measurement Experiment | ISS | CC0-1.0 | 627.14 MB | 9 | detección |
| PSI-101 | SAME-R | Smoke Aerosol Measurement Experiment-Reflight | ISS | CC0-1.0 | 5.87 GB | 110 | detección |
| PSI-98 | SAFFIRE | Spacecraft Fire Safety Experiment-I | ISS | CC0-1.0 | 11.41 GB | 5 | prevención, detección |
| PSI-99 | SAFFIRE | Spacecraft Fire Experiment-II | Cygnus Spacecraft | CC0-1.0 | 15.77 GB | 16 | prevención, detección |
| PSI-100 | SAFFIRE | Spacecraft Fire Experiment-III | ISS | CC0-1.0 | 32.79 GB | 3 | prevención, detección |
| PSI-47 | DAFT | Dust and Aerosol Measurement Feasibility Test / DAFT-2 | ISS | CC0-1.0 | 39.83 MB | 3 | detección |

Los títulos están abreviados; el título completo está en `inventario.json`. Los **ejes de seguridad** son una clasificación de PYROS derivada del título, la subárea y los objetivos publicados. No son un campo de PSI y se muestran como SUPUESTO.

## 3. Huecos y discrepancias registradas

| Caso | Qué pasa | Cómo se trata |
|---|---|---|
| **Tablas experimentales** | Solo está ingerida la de PSI-69 (FLEX). Las otras 17 investigaciones con tabla siguen pendientes. | **Datos PSI** muestra FLEX como «parcial» (tabla sí, datos completos no) y el resto como «pendiente». El Centro SI grafica PSI-69 solo cuando la selección incluye FLEX. |
| **Cómo se obtuvo PSI-69** | PSI permite consultar la tabla sin cuenta, pero la descarga del archivo pasa por la API interna de PSI, que el proyecto no usa. El agente leyó la tabla en la página pública (100 filas por página, 3 páginas) y la transcribió a CSV sin cambiar ningún valor. | El navegador calculó el SHA-256 de la transcripción (`55d9fed1…`) y coincide con el del archivo de `data/psi/raw/` (24 584 B). No es el CSV original de PSI: el inventario declara para el original `PSI-69_Experimental table_FLEX.csv` 24 776 B, 192 B más que la transcripción. La diferencia no se ha explicado (puede deberse a saltos de línea, comillas o a los caracteres «�»), así que los valores coinciden con la vista pública pero el archivo no es idéntico byte a byte. Si el equipo descarga el original, `npm run psi:ingest` lo sustituye y el manifiesto registra su propio sha256. |
| **Contenido de PSI-69 tal como se publica** | Varias celdas muestran «�» (un carácter que la página no decodifica) y dos tiempos son aproximados («~6», «~9»). La fila 114 (C11M201) tiene presión 0 mmHg y la última fila está vacía. Las cabeceras no muestran subíndices ni superíndices: «O», «N» y «CO» son las fracciones molares de O₂, N₂ y CO₂, y «Burning rate; mm» corresponde a la tasa en mm²/s del catálogo. | No se corrige nada. Las columnas de diámetro y tiempo de combustión quedan como texto y no se grafican. Se grafican las columnas numéricas: presión, fracciones molares y tasa de combustión. La fila 30CAL03 coincide con FLEX-005 del catálogo en K, D₀ y tiempo (`test/frontend/centro.test.ts`). |
| **Datos completos** | Vídeo, imágenes y datos crudos suman de MB a TB por investigación. | No caben en Git. Su descarga queda en manos del equipo. |
| **Saffire IV a VI** | No aparecen en PSI a la fecha de consulta (la búsqueda «saffire» devuelve solo I, II y III). | Las corridas IV-1 y V-2 del catálogo salen del informe de Urban et al. (2021), no de PSI. |
| **PSI-10** | No muestra licencia. | Se registra `null`, que se ve como «no mostrada». |
| **PSI-23** | No muestra tabla experimental paginada. | Se registra `null`, que se ve como «sin tabla». |
| **PSI-98** | Fechas de inicio y fin iguales a las de PSI-102 (2001-03-02 a 2008-02-28), anteriores al vuelo de Saffire-I. | Se transcriben tal cual y quedan marcadas para **verificación humana**. |
| **PSI-98 y PSI-100** | PSI indica ISS como plataforma, mientras que el informe de Urban et al. (2021) sitúa los ensayos Saffire en vehículos Cygnus. | Se transcribe lo que muestra PSI; queda para **verificación humana**. |

## 4. Límites científicos

Lo que PYROS **no** permite concluir:

1. **El simulador es un modelo educativo.**
   - Calcula una sección 2D de advección y difusión con la flotación prescrita a partir de g. Por eso la diferencia de forma entre entornos sale por construcción, no de una simulación de combustión.
   - La extinción es un corte en 16 % de O₂ cuya fuente está pendiente ([auditoría del motor](auditoria-motor.md)).
   - No predice incendios reales.
2. **El laboratorio 3D no es una simulación validada.**
   - Su modo «Simulación física validada» figura como **no disponible**.
   - La llama es el campo del motor educativo en t = 5 s, proyectado como textura.
   - La posición de los sensores es un esquema (SUPUESTO), porque las fuentes no la reportan.
3. **El ranking mide similitud de condiciones, no riesgo.** La estimación de riesgo solo se calcula con datos que lo permitan; si no, muestra «no disponible» y qué falta.
4. **Los ensayos no son intercambiables.**
   - Una gota de metanol (FLEX) y un tejido con flujo forzado (Saffire) miden magnitudes distintas con métodos distintos.
   - La interfaz avisa cuando se comparan tipos de muestra o unidades distintos.
   - Dos corridas que difieren en más de una condición no permiten atribuir el efecto a una sola. Por ejemplo, FLEX-005 y FLEX-006 difieren en el diámetro inicial de la gota.
5. **Lo que no se mide se declara así.**
   - Un campo conocido sin valor es `null` y aparece como «no reportado». FLEX, por ejemplo, no reporta flujo de aire.
   - Las preguntas sobre temperatura, hollín, radiación, gases, diámetro de llama o propagación, y las preguntas causales («¿por qué…?»), reciben «no hay evidencia suficiente» con el dato que haría falta.
6. **La IA interpreta, no aporta datos.**
   - Las respuestas citan fragmentos del catálogo o del inventario.
   - El generador local (`llama3.2:3b`) nunca es el único juez: una verificación automática comprueba citas, números y unidades.
   - Si el verificador usa el mismo modelo, no es independiente, y la interfaz lo dice.
7. **Las constantes físicas llevan fuente y su precisión.** La gravedad usa un decimal (1,6; 3,7; 9,8 m/s²), igual que NASA Planetary Fact Sheet - Metric. La gravedad y la atmósfera de cada escenario se editan por separado.
8. **Las recomendaciones no son operativas.** Solo se habilitan si superan umbrales de cobertura, similitud, verificación y n. No son recomendaciones de seguridad ni una certificación. PYROS no es un producto oficial de NASA.

## 5. Licencias

- **Textos y datos de NASA en PSI:** se publican con licencia CC0-1.0. PSI-10 no muestra licencia.
- **Imágenes NASA usadas en la interfaz:** su procedencia está en [fuentes NASA](fuentes-nasa.md).
- **Código del proyecto:** ver [LICENSE](../LICENSE).
