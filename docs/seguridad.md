# Seguridad y límites de confianza

El catálogo es público. El cuaderno permanece en el perfil local del navegador. La interfaz se ejecuta sin cuenta y el servidor de la demo escucha únicamente en loopback. En un ordenador compartido, las comparaciones seguirán visibles para quien abra el mismo perfil.

| Frontera | Riesgo para esta app | Control y verificación |
|---|---|---|
| Texto científico y preguntas | Una respuesta libre podría inventar unidades o presentar una recomendación de seguridad | El recuperador usa valores y fuentes del catálogo seleccionado. El modelo opcional devuelve identificadores que se validan contra la selección original. Las pruebas cubren una medición ausente y una referencia inventada. |
| Herramientas MCP | Un argumento podría señalar otro archivo o provocar una modificación | El esquema limita `id` y su longitud. El servidor carga un catálogo fijo y resuelve IDs en un mapa. El cliente de integración comprueba sus dos herramientas y un ID desconocido. |
| Almacenamiento local | Datos dañados o almacenamiento denegado | Validación al leer, avisos de error al guardar y operaciones transaccionales para el cuaderno. Se puede volver a usar el catálogo inicial. |
| Servicio opcional Ollama | Envío de textos a un servidor inesperado o respuestas fuera de alcance | Solo por acción del usuario, URL fija en loopback, sin cookies, redirecciones rechazadas y tiempo máximo de espera. La app limita el texto y el número de fragmentos. |
| Dependencias y CI | Cambios no revisados en la cadena de suministro | Lockfile versionado y `npm ci`. GitHub Actions usa permiso `contents: read`. El control previo examina los archivos preparados para commit. |
| Agente de IA en el repositorio | El agente podría leer o volcar un `.env` con secretos, o dejar código con errores de lint entre commits | Hook PreToolUse de Claude Code (`.claude/settings.json`) que bloquea con código 2 cualquier lectura, edición, búsqueda o comando de shell que nombre un `.env` distinto de `.env.example`. Falla cerrado si su entrada es ilegible o si no puede ejecutarse (`onFailure: block`). Un hook PostToolUse devuelve al agente los errores de ESLint del archivo editado. [Pruebas](../test/hooks/hooks-agente.test.mjs) · [Evidencia](../evidencias/hooks-agente.txt) |
| Servidor de demostración | Acceso a carpetas fuera de la distribución | Solo métodos GET/HEAD y archivos bajo `dist/`, direcciones relativas resueltas y frontera de carpeta comprobada. El puerto se limita a 127.0.0.1. |

Las credenciales y los archivos de configuración local se excluyen con `.gitignore`. La demo estándar funciona sin variables. Una revisión de dependencias es válida para el árbol y la fecha consultados. La protección de ramas y la aprobación requieren evidencia en la cuenta del repositorio. La simulación sirve para explicar tendencias y carece de calibración para decisiones de seguridad contra incendios.

## Modelo de amenazas STRIDE (resumen)

Activos: catálogo NASA versionado, cuaderno local del usuario, integridad de las respuestas del AI Scientist, secretos del entorno de desarrollo y la cadena de suministro (dependencias y CI).

| Categoría | Amenaza concreta en PYROS | Mitigación implementada | Riesgo residual |
|---|---|---|---|
| **S**uplantación | Una página o proceso local se hace pasar por Ollama en `127.0.0.1:11434` | URL fija en loopback, sin cookies ni redirecciones; los ID devueltos se validan contra la selección | Un proceso malicioso en la misma máquina puede alterar el **orden** de las citas, no su contenido |
| **T**ampering (manipulación) | Datos corruptos en IndexedDB o `localStorage` alteran la sesión | `readHistory` valida los ID contra el catálogo; `parseSnapshot` valida JSON, entornos y rangos antes de restaurar | Quien controle el perfil del navegador puede borrar el cuaderno |
| **R**epudio | No se puede reconstruir quién cambió el catálogo o una decisión | Git con autoría real, PR con revisión cruzada, bitácora de IA, sin trailers de IA | Depende de que el equipo respete la protección de `main` |
| **I**nformation disclosure (divulgación) | El agente lee o vuelca un `.env`; el cuaderno queda visible en un equipo compartido | Hook PreToolUse que bloquea `.env`; `.gitignore` de secretos; la app no usa claves | El cuaderno es visible para quien use el mismo perfil del navegador |
| **D**enegación de servicio | Una pregunta enorme o un modelo lento bloquean la UI; el cálculo bloquea el hilo principal | Preguntas ≤ 500 caracteres, máximo 8 candidatos y 15 s de tiempo límite para Ollama; motor en Web Worker | Hardware muy lento sigue degradando la animación |
| **E**levation of privilege (escalada) | Un argumento MCP intenta leer otro archivo o escribir | Zod (`^[A-Z0-9-]+$`, ≤ 48 caracteres), catálogo fijo cargado una vez, solo herramientas de lectura con `readOnlyHint`; CI con `permissions: contents: read` | Un cliente MCP con acceso al disco no necesita el servidor para leer el catálogo público |

**Cadena de suministro.** `npm ci` con lockfile; `npm audit --audit-level=high` en cada PR (el 2026-12-01 dio 0 vulnerabilidades en 255 dependencias, [informe](../evidencias/auditoria-npm.json)); Dependabot semanal para npm y GitHub Actions (`.github/dependabot.yml`). npm 11 bloqueó el script de instalación de `esbuild` sin aprobación explícita; el build funciona porque esbuild incluye el binario de la plataforma como dependencia opcional.

