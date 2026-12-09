# Presentación de la defensa

`index.html` contiene 12 diapositivas 16:9 que siguen el [guion de defensa](../defensa.md). No usa CDN ni fuentes externas: la tipografía sale de `public/fonts/` y las imágenes de `evidencias/` y `public/media/`, con rutas relativas. Por eso se abre desde el clon o el ZIP completos, no copiando solo esta carpeta.

## Abrir y presentar

1. Abre `docs/presentacion/index.html` con doble clic (Chrome, Edge o Firefox). No necesita servidor ni red.
2. Pulsa `F11` para pantalla completa. La diapositiva se escala a la pantalla y conserva la proporción 16:9.
3. Teclado:

| Tecla | Acción |
| --- | --- |
| Flecha derecha, flecha abajo, `Av Pág` o espacio | Siguiente |
| Flecha izquierda, flecha arriba o `Re Pág` | Anterior |
| `Inicio` / `Fin` | Primera / última |
| `N` | Mostrar u ocultar las notas del orador |

El número de diapositiva aparece abajo a la derecha y en la dirección (`#5` abre la quinta). Los botones de la esquina hacen lo mismo con el ratón o en pantalla táctil.

**Notas del orador.** Cada diapositiva tiene sus notas en un `<aside class="notas">` oculto. Con `N` se ven sobre la parte baja de la diapositiva: úsalo para ensayar, no delante del público.

**Si falla el navegador de la sala.** Abre `presentacion.pdf`: una diapositiva por página, sin notas.

## Exportar el PDF

```sh
node docs/presentacion/exportar-pdf.mjs
```

El script abre el HTML desde el disco con Chromium (Playwright), corta cualquier petición de red y comprueba que todas las imágenes cargan. Mide el contraste de cada texto visible de cada diapositiva frente a su fondo (AA: 4,5:1, o 3:1 en texto grande) y que nada baje de 18 px. Si algo falla, no escribe el PDF.

## De dónde salen las cifras

Cada diapositiva cita su fuente en el pie. Las de calidad se obtuvieron con estos comandos el 8 de diciembre de 2026, en la rama `docs/presentacion-capturas`:

| Cifra | Comando o documento |
| --- | --- |
| 248 pruebas de Node y cobertura 98,85 / 89,18 / 95,66 % | `npm run test:coverage` |
| 88 casos E2E (44 por proyecto) | `npx playwright test --list`. Es un recuento: la ejecución completa no se repitió en esta rama (ver el informe del PR) |
| 86 pares de contraste AA | `node scripts/auditar-contraste.mjs` |
| 6 corridas, 12 programas, 19 investigaciones | `src/data/catalog.v2.json` y `data/psi/inventario.json` (las mismas cifras del inicio) |
| 20 tablas PSI de 18 investigaciones | `README.md` y `docs/release-v2.1.md` |
| FLEX-005: 760 mmHg, 21 % de O₂ y 6,34 s | `docs/mcp.md` |
| Alto/ancho 2,75 y 1,03 | Captura `evidencias/simulador.png` (resultado del modelo) |
| Pyro: FLEX-006, 9,6 s | Vídeo `evidencias/demo-recorrido.webm`, grabado con `scripts/grabar-demo.mjs` |
| Auditoría de dependencias | `docs/seguridad.md` y `evidencias/auditoria-npm.json` (2026-12-01) |

**Pendiente.** La definición de los agentes `simulacion-3d` y `diseno` está en la rama `docs/agentes-especializados`, sin fusionar al preparar esta presentación. No se ha probado en el proyector de la sala ni con un lector de pantalla.
