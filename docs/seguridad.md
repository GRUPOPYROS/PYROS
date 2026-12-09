# Seguridad y límites de confianza

El catálogo es público. El cuaderno permanece en el perfil local del navegador. La interfaz se ejecuta sin cuenta y el servidor de la demo escucha únicamente en loopback. En un ordenador compartido, las comparaciones seguirán visibles para quien abra el mismo perfil.

| Frontera | Riesgo para esta app | Control y verificación |
|---|---|---|
| Texto científico y preguntas | Una respuesta libre podría inventar unidades o presentar una recomendación de seguridad | El recuperador usa valores y fuentes del catálogo seleccionado. El modelo opcional devuelve identificadores que se validan contra la selección original. Las pruebas cubren una medición ausente y una referencia inventada. |
| Herramientas MCP | Un argumento podría señalar otro archivo o provocar una modificación | El esquema limita `id` y su longitud. El servidor carga un catálogo fijo y resuelve IDs en un mapa. El cliente de integración comprueba sus dos herramientas y un ID desconocido. |
| Almacenamiento local | Datos dañados o almacenamiento denegado | Validación al leer, avisos de error al guardar y operaciones transaccionales para el cuaderno. Se puede volver a usar el catálogo inicial. |
| Servicio opcional Ollama | Envío de textos a un servidor inesperado o respuestas fuera de alcance | Solo por acción del usuario, URL fija en loopback, sin cookies, redirecciones rechazadas y tiempo máximo de espera. La app limita el texto y el número de fragmentos. |
| Dependencias y CI | Cambios no revisados en la cadena de suministro | Lockfile versionado y `npm ci`. GitHub Actions usa permiso `contents: read`. El control previo examina los archivos preparados para commit. |
| Rama `main` y publicación | Integrar sin CI, reescribir la historia o publicar un build no revisado | `main` protegida desde el 8 de diciembre de 2026: exige PR, el control `verificar` y conversaciones resueltas, también a administradores; sin force push ni borrado ([estado](../evidencias/ci-cierre.txt)). GitHub Pages (RNF-18) publica solo `dist/` con las acciones oficiales `actions/configure-pages`, `upload-pages-artifact` y `deploy-pages`, con permisos `contents: read`, `pages: write` e `id-token: write`. Es la única excepción a «sin servicios externos»: la demo pública no tiene API ni datos de usuarios. |
| Agentes de IA | Un agente edita fuera de su tarea o integra sin revisión | Dos agentes especializados con alcance cerrado y sin red (RNF-17, [orquestación](multiagente.md)); solo el orquestador integra después de leer el diff. El alcance se hace cumplir por instrucción y por revisión, no por permisos del sistema. |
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


## Revisión de la Fase 6 (2026-12-02)

`/security-review` no se pudo ejecutar sobre este repositorio: la sesión del agente estaba abierta en otra carpeta y la skill lee el Git de esa carpeta. La revisión de las superficies añadidas en las Fases 2–5 se hizo a mano con esta checklist, y cada punto tiene una prueba o un comando reproducible.

| Superficie nueva | Riesgo | Control | Verificación |
|---|---|---|---|
| Servidor de la demo (`scripts/servir.mjs`) | Inyección de scripts, *clickjacking* y fuga de *referrer* | CSP sin scripts en línea (`script-src 'self'`), `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, `form-action 'none'`; `connect-src` limitado a Ollama en loopback; `nosniff`, `no-referrer`, COOP y `Permissions-Policy`. Las cabeceras van también en las respuestas de error. Excepción documentada: `style-src-attr 'unsafe-inline'`, por los atributos `style` de React. | `test/backend/servidor-demo.test.mjs`. Los 20 E2E pasan con la CSP activa. |
| Salida de la carpeta `dist/` | Lectura de archivos fuera de la distribución | `/../` y `%2e%2e` se normalizan dentro de la raíz; una barra codificada (`..%2f`) llega a la comprobación de carpeta y recibe 403. Ninguna variante devuelve 200. | Misma prueba, con rutas enviadas sin normalizar mediante `http.request`. |
| Cuaderno (IndexedDB v2) y exportación JSON | Registros dañados o manipulados en el perfil local | `readStoredSession` valida el tipo, los ID existentes, las citas y el tamaño de la nota (≤ 2000) y descarta lo inválido. La app no importa archivos JSON. La nota se muestra como texto (React escapa). | `test/frontend/sessions.test.ts` |
| Escenarios editables | Valores no numéricos o negativos | `editScenarioParam` rechaza NaN y negativos; el error se muestra sin aplicar el cambio. | `test/frontend/viewmodels.test.ts`, E2E de escenarios |
| MCP `calcular_ranking` y `listar_escenarios` | Argumentos fuera de rango, objetos con claves extra o respuestas enormes | Esquemas Zod con límites (`strict()`), máximo 6 resultados, errores tipados y anotaciones de solo lectura. No lee rutas proporcionadas por el cliente. | `test/backend/mcp-ranking.test.mjs` |
| Proveedor Ollama | Inyección en fragmentos o respuestas, y fallos | La pregunta y los fragmentos se envían como JSON de datos, con límites de 600 y 1400 caracteres y 8 candidatos. Solo se aceptan ID conocidos; los campos extra de la respuesta se ignoran. | `test/frontend/ollama.test.ts` (5 pruebas) |
| Cobertura | Regresiones sin detectar | Umbrales en `scripts/tests.mjs`: líneas 90 %, ramas 80 % y funciones 85 %. Se comprobó que un umbral no alcanzado hace fallar la ejecución (código 1). | `npm run test:coverage` (2026-12-02: 99,78 / 93,07 / 98,89) |
| Dependencias | Vulnerabilidades conocidas | `npm audit --audit-level=high` en la CI y Dependabot semanal | 2026-12-02: `found 0 vulnerabilities` |

**Riesgos residuales.**
- La CSP solo aplica cuando se usa `scripts/servir.mjs`; `npm run dev` (Vite) no la envía.
- Quien comparte el perfil del navegador puede leer y borrar el cuaderno.
- No hay pruebas con un modelo Ollama real.
- La protección de la rama `main` sigue sin activar: es una acción de quien administre el repositorio.
