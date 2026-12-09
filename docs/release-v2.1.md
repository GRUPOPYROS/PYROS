# PYROS v2.1 · Notas de la versión

PYROS v2.1 reúne lo integrado después de v2.0: las 20 tablas experimentales originales de PSI, los objetivos del reto (hábitats, controles de seguridad y aplicaciones en la Tierra), el chat de Pyro, el inicio Glaciar, el HUD del laboratorio 3D y una lectura más sencilla de Análisis SI. Sigue funcionando como demo estática: nada de lo nuevo necesita servidor, red ni dependencias nuevas.

**Asset del release:** `pyros-v2.1.zip`, la carpeta que genera `npm run build` seguido de `npm run demo:pack` (`build/pyros-v2.1/`): `dist/`, el servidor estático con cabeceras de seguridad (`scripts/servir.mjs`), `ABRIR-PYROS.cmd`, `LEEME.txt`, `FUENTES.md` y la licencia.

## Qué hay de nuevo respecto a v2.0

| Área | Cambio | Requisitos | PR |
|---|---|---|---|
| Datos PSI | Ingesta de las 20 tablas experimentales originales de PSI (18 investigaciones), sin modificar y con su SHA-256. Análisis SI las grafica y Datos PSI las descarga en CSV o JSON. | RF-17, RF-18, RF-39 | #22, #23 |
| Navegación | Se retiró el modo jurado; la navegación queda en Investigaciones, Análisis SI y Simulador. `#jurado` abre el simulador. | RF-42 | #26, #29 |
| Objetivos del reto | Relevancia de las 19 investigaciones por hábitat (ISS, base lunar, Marte), datos para modelado, atmósfera lunar del reto, controles de prevención, detección y supresión, aplicaciones en la Tierra e interpretación sin servidor con su advertencia. | RF-44 a RF-49 | #28, #30 |
| Inicio | Inicio Glaciar con esfera contextual y carrusel con gestos. | RF-50 | #31 |
| Pyro | Chat en el navegador sobre todos los datos integrados, con fuente en cada dato (RF-43). Explica en español sin mezclar FLEX y FLEX-2, sin voz y con burbujas de 4 s (RF-51, RF-52). Ahora responde también qué es PYROS, cómo funciona el simulador, de dónde salen los datos, un glosario marcado como explicación de PYROS, superlativos («¿cuál ardió más tiempo?»), materiales y dos programas por separado (RF-54). | RF-43, RF-51, RF-52, RF-54 | #27, #32, #34 |
| Laboratorio 3D | HUD como un solo instrumento: barra de vistas arriba, escena libre y consola lateral que nunca tapa la escena. | RNF-16 | #33 |
| Análisis SI | Cinco pestañas con teclado (Resumen, Datos y gráficas, Comparar y clasificar, Hábitats y seguridad, Escena 3D). «Resumen» abre con «Lo esencial» en tres tarjetas, la interpretación de la IA en tarjetas y la evidencia completa plegada por tipo; varias fuentes de una frase se agrupan en «N fuentes». El ranking por hábitat muestra 5 investigaciones y se amplía a 19. En 1440 × 900 la pestaña Resumen pasó de unos 12 000 px a menos de 3 000 px. | RF-53 | #34 |

## Verificación

La verificación de esta versión está en el PR que la integra y en la [bitácora](bitacora_ia.md). TDD con salida real: [Análisis SI rojo](../evidencias/tdd-analisis-rojo.txt) y [verde](../evidencias/tdd-analisis-verde.txt); [respuestas de Pyro rojo](../evidencias/tdd-pyro-respuestas-rojo.txt) y [verde](../evidencias/tdd-pyro-respuestas-verde.txt).

| Comprobación | Comando |
|---|---|
| Instalación reproducible | `npm ci` |
| Lint | `npm run lint` |
| Pruebas | `npm test` |
| TypeScript y build | `npm run build` |
| Navegador, escritorio y tableta | `npx playwright install chromium`, `npm run test:e2e` |
| Paquete de la demo | `npm run demo:pack` |

## Límites conocidos

- **Pyro no es un modelo generativo.** Reconoce intenciones con reglas y responde con los datos integrados. Una pregunta que no reconoce recibe «no hay evidencia suficiente» y lo que faltaría; no inventa una respuesta.
- **Gravedad parcial.** No hay ensayos de combustión en gravedad lunar o marciana: Pyro y Análisis SI no extrapolan; el simulador lo muestra como modelo educativo.
- **Umbral de extinción.** El corte del simulador en 16 % de O₂ sigue con fuente PENDIENTE ([auditoría del motor](auditoria-motor.md)).
- **Pendiente de verificar.** Prueba en un dispositivo físico, `docker compose` real y `GOOGLE_CLIENT_ID` de producción. El estado de la revisión del equipo se registra en el [índice de entrega](entrega.md).
