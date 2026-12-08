# PYROS v2.0 · Notas de la versión

PYROS v2.0 amplía la candidata v1.0 con un servicio propio opcional, el Centro de inteligencia SI, los datos PSI de los 12 programas del reto, el laboratorio 3D, Pyro, el tema claro y oscuro y una página de inicio nueva, «Órbita». Sin servidor sigue funcionando como demo estática: el comparador, el explorador, los escenarios, la simulación, el Centro SI, Datos PSI y la recuperación local del AI Scientist no necesitan red.

**Asset del release:** `pyros-v2.0.zip`, la carpeta que genera `npm run build` seguido de `npm run demo:pack` (`build/pyros-v2.0/`): `dist/`, el servidor estático con cabeceras de seguridad (`scripts/servir.mjs`), `ABRIR-PYROS.cmd`, `LEEME.txt`, `FUENTES.md` y la licencia.

> **Después de v2.0.** RF-42 (PR #25) retiró el modo jurado y reorganizó la navegación en Investigaciones, Análisis SI y Simulador. El enlace `#jurado` abre ahora el simulador normal. Esta tabla describe la v2.0 tal como se publicó.

## Qué hay de nuevo respecto a v1.0

| Área | Cambio | Requisitos |
|---|---|---|
| Inicio «Órbita» | Logotipo animado (quieto con movimiento reducido), Modo jurado como acción principal, «Explorar datos» y «Abrir simulador». Carrusel continuo de los 12 programas PSI con Pausar/Reanudar, Anterior/Siguiente, previsualización al pasar el puntero o enfocar, y detalle con acciones reales (Explorador filtrado, Centro SI, Datos PSI, PSI y DOI). | RF-37, RF-39, RF-40, RF-41 |
| Rutas | Cada módulo tiene su hash (`#explorar`, `#datos/FLEX`, `#laboratorio-3d`…); atrás y adelante funcionan y `#jurado` sigue abriendo el modo jurado. | RF-38 |
| Centro SI | Selección de corridas que coordina tabla, gráficas, comparables, clasificaciones, resumen, interpretación y escena 3D, incluida la vista de dos corridas lado a lado. Grafica la tabla experimental de PSI-69 sin servidor. | RF-32 a RF-36 |
| Datos PSI | Inventario de 12 programas y 19 investigaciones con la cobertura que calcula el manifiesto real. Una tabla ingerida: PSI-69 (FLEX), 275 filas. | RF-17, RF-18 |
| Servicio v2 (opcional) | API HTTP con cuentas de Google opcionales, cuota, AI Scientist con memoria y verificación, e informes. | RF-19 a RF-27 |
| Laboratorio 3D | Tierra, órbita, Luna y Marte con el modo de cada vista declarado y respaldo sin WebGL; Three.js se descarga solo al abrirlo. | RF-25, RF-31 |
| Interfaz | Tema claro y oscuro con tokens 60-30-10 y contraste AA, Pyro con voz opcional, y diseño responsive de 320 a 2560 px. | RF-28, RF-29, RNF-12 |

## Verificación

Las salidas completas están en `evidencias/`. Los resultados de esta versión se resumen en [la entrega](entrega.md) y en la [bitácora](bitacora_ia.md).

| Comprobación | Comando | Evidencia |
|---|---|---|
| Instalación reproducible | `npm ci` | `evidencias/final-npm-ci.txt` |
| Lint | `npm run lint` | `evidencias/final-lint.txt` |
| Pruebas y cobertura | `npm run test:coverage` | `evidencias/final-cobertura.txt` |
| TypeScript y build | `npm run build` | `evidencias/final-build.txt` |
| Navegador, escritorio y tableta | `npx playwright install chromium`, `npm run test:e2e` | `evidencias/orbita-e2e.txt` |
| Hook de calidad | `node scripts/verificar-hook.mjs` | `evidencias/final-hook.txt` |
| Cliente MCP | `npm run mcp:demo` | `evidencias/final-mcp-demo.txt` |
| Paquete de la demo | `npm run demo:pack` | `evidencias/final-demo-pack.txt` |
| Capturas del inicio | escritorio, tableta y móvil | `evidencias/orbita-*.png` |

## Límites conocidos

- **Datos PSI.** Están ingeridas las 20 tablas experimentales originales de PSI (18 investigaciones; PSI-23 no publica tabla). Los volúmenes completos siguen pendientes, así que cada programa figura como «parcial». PSI-159 declara 1016 filas y sus tablas tienen 333 registros: la diferencia son 861 filas vacías del CSV original ([inventario](inventario-datos.md)).
- **Google.** Sin `GOOGLE_CLIENT_ID` el servidor no ofrece inicio de sesión; Cuenta lo explica y todo PYROS funciona sin cuenta. Es configuración pendiente de producción.
- **Docker.** `docker compose build` no se pudo verificar en el equipo de la entrega (el daemon respondió con error 500 y la composición necesita variables de entorno).
- **Dispositivos.** Las pruebas de tableta y móvil son emulación de viewport en Chromium; no hubo prueba en un dispositivo físico ni con lector de pantalla real. La voz de Pyro se probó con `speechSynthesis` simulado.
- **Modelo.** El simulador es un modelo educativo: la flotación se prescribe en función de g y la forma entre entornos sale por construcción. El ranking mide similitud, no riesgo. [Auditoría del motor](auditoria-motor.md)
- **Verificación humana.** Ningún valor del catálogo se ha contrastado todavía a mano por el equipo frente a los PDF originales. [Registro de fuentes](registro-fuentes.md)
