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
