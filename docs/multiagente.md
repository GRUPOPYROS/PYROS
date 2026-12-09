# Orquestación multiagente en PYROS (RNF-17)

Este documento cubre el bloque avanzado «orquestación multiagente» de la rúbrica: orquestador más agentes especializados, un caso real y la comparación con un solo agente. Las reglas de trabajo están en [AGENTS.md](../AGENTS.md#agentes-del-proyecto). Las definiciones ejecutables de Claude Code están en [`.claude/agents/`](../.claude/agents/).

## Por qué dos agentes

Hasta la versión 2.1, un único agente de Claude Code tocaba todo el programa: datos, IA, motor, estilos, pruebas y documentación. Eso funcionaba, pero mezclaba responsabilidades y no ponía límites. Un cambio de estilo podía arrastrar lógica, y un ajuste del motor podía tocar tokens globales. Sebastián pidió repartirlo entre dos especialistas, uno para la simulación 3D y otro solo para diseño.

| Agente | Definición | Alcance de edición | Herramientas |
| --- | --- | --- | --- |
| Orquestador | [AGENTS.md](../AGENTS.md) | Spec, documentación, datos, IA, MCP, servidor, CI e integración | Todas las de la sesión principal |
| `simulacion-3d` | [simulacion-3d.md](../.claude/agents/simulacion-3d.md) | `src/sim-engine/**`, sus pruebas, `docs/auditoria-motor.md` y las evidencias del simulador | Read, Grep, Glob, Edit, Write, Bash |
| `diseno` | [diseno.md](../.claude/agents/diseno.md) | Tokens y estilos, marcado visual, `DESIGN.md`, presentación, capturas y vídeo | Read, Grep, Glob, Edit, Write, Bash |

Ningún especialista tiene acceso a la web ni puede lanzar otros agentes. Ninguno fusiona, publica ni añade trailers de coautoría. `test/hooks/agentes.test.mjs` comprueba estas reglas y que los alcances no se solapan.

## Flujo

```mermaid
sequenceDiagram
  participant H as Paula o Sebastián
  participant O as Orquestador
  participant S as simulacion-3d
  participant D as diseno
  H->>O: pedido (por ejemplo, «cumplir la rúbrica»)
  O->>O: registra RF/RNF y escenario en spec/
  O->>S: tarea con archivos, criterio y comando (worktree propio)
  O->>D: tarea con archivos, criterio y comando (worktree propio)
  S-->>O: informe con commits, evidencias y peticiones fuera de su alcance
  D-->>O: informe con commits, capturas y peticiones fuera de su alcance
  O->>O: revisa el diff, ejecuta lo que quedó pendiente y atiende las peticiones
  O->>H: PR por fase con CI en verde; la revisión humana es de Paula y Sebastián
```

Cada especialista trabaja en su propia rama y su propio worktree, con `node_modules` enlazado. Así pueden trabajar a la vez sin pisarse. El orquestador solo integra después de leer el diff y de repetir las comprobaciones que el especialista dejó pendientes.

## Caso real (8 de diciembre de 2026)

Las definiciones de `.claude/agents/` se escribieron durante esta misma sesión, y Claude Code solo carga los subagentes nuevos al iniciar la sesión. Por eso el orquestador lanzó a cada especialista como un subagente general con el texto íntegro de su definición como instrucciones. Las herramientas eran las mismas, y el límite de alcance quedó en la instrucción, no en el sistema de permisos. En una sesión nueva se invocan directamente por su nombre.

### `simulacion-3d`: auditoría, correcciones y evidencias del laboratorio 3D

- **Encargo.** Auditar el laboratorio 3D y las cámaras 2D en 390, 768, 1024 y 1440 px y sin WebGL. Guardar capturas del HUD. Corregir con TDD, como mucho, dos defectos cubiertos por un criterio existente.
- **Rama y PR.** `test/evidencia-laboratorio-3d`, [PR #47](https://github.com/GRUPOPYROS/PYROS/pull/47).
- **Resultado.** 10 hallazgos: 3 medios y 7 bajos.
- **Correcciones.**
  - **`a8e763a`.** La llama en volumen y la telemetría salen del motor, pero solo llevaban las etiquetas SUPUESTO y DATO PUBLICADO. Ahora llevan RESULTADO DEL MODELO (RF-11).
  - **`8152510`.** El HUD admitía de 0 a 200 kPa y de 0 a 2 m/s, mientras que el motor recorta sin avisar a 60–125 kPa y a 0–0,35 m/s. Los rangos del HUD salen ahora de `ENGINE_LIMITS` (RNF-06).
- **Evidencias.**
  - `evidencias/tdd-etiqueta-modelo-3d-{rojo,verde}.txt` y `tdd-rangos-motor-3d-{rojo,verde}.txt`.
  - Cinco capturas `evidencias/hud-laboratorio-*.png`. El HUD no tapa la escena en ninguna anchura.
  - Lab 3D: E2E 36/36 en escritorio y tableta. `node --test test/sim-engine/*.test.ts`: 33/33.
- **Peticiones al orquestador.** Devolvió 6, sin tocar archivos ajenos:
  - registrar las pruebas en la spec;
  - decidir si d(t) es DATO PUBLICADO o RESULTADO DEL MODELO, porque RF-30 y RF-33 se contradicen;
  - subir `.hud-kind` a 11 px en `console.css`, que es del alcance de `diseno`;
  - unificar la gravedad (9,81 frente a 9,8);
  - silenciar el 404 de `/api/health`;
  - pasar la E2E de Análisis SI y la auditoría de contraste.
- **Métricas.** 77 llamadas a herramientas, 211 860 tokens y 37,4 min en total. La fase de auditoría duró 8 min 39 s.

### `diseno`: capturas del inicio, vídeo y presentación

- **Encargo.**
  1. Capturas del inicio Glaciar (RF-50).
  2. Recorrido de v2.1 en `scripts/grabar-demo.mjs`, con vídeo y fotos fijas.
  3. Presentación de la defensa en `docs/presentacion/`, sin red y con PDF.
- **Rama y PR.** `docs/presentacion-capturas`, [PR #48](https://github.com/GRUPOPYROS/PYROS/pull/48).
- **Commits.**
  - `a9afd89`: script y cinco capturas `evidencias/inicio-*.png`.
  - `af241c1`: script del recorrido, vídeo y fotos fijas.
  - `9fccf4a`: 11 diapositivas con notas del orador, PDF y script de exportación.
  - Las cifras de las diapositivas (6 ensayos, 12 programas, 19 investigaciones y la versión 2.1.0) salen del catálogo y de `package.json`.
- **Peticiones al orquestador.** Actualizar las rutas de imagen de `README.md` y `docs/defensa.md`, que no son de su alcance.
- **Corte.**
  - La ejecución se detuvo dos veces. Primero por el límite de uso de 5 horas de la cuenta, cuando exportaba el PDF; el PDF ya estaba en el commit `9fccf4a`.
  - Después, Sebastián dio por cerrado el trabajo de los agentes y el orquestador detuvo la segunda ronda.
  - Quedó sin confirmar el cambio de `.hud-kind` a 11 px que pidió `simulacion-3d`. El orquestador lo revisó, pasó la auditoría de contraste y lo registró en `290ac3e`.
  - Métricas: PENDIENTE. La ejecución cortada no devolvió el recuento de herramientas ni de tokens. Por los commits, trabajó de 11:46 a 13:11.
- **Vídeo.** El vídeo que grabó el agente (19,7 MB) **no** se integró. En paralelo, Paula había subido a `main` su propio vídeo de v2.1 (PR #46), y el orquestador conservó el de Paula al resolver el conflicto.

## Comparación con un único agente generalista

**Método.** El orquestador dio la misma auditoría de solo lectura, con el mismo texto, el mismo build y las mismas anchuras, a dos agentes:

- `simulacion-3d`, con su definición;
- un agente general sin definición ni alcance.

Los dos usaron el mismo modelo y las mismas herramientas y trabajaron a la vez en worktrees distintos. Es **una sola ejecución por agente (n = 1)**, así que sirve de ilustración y no prueba una diferencia general.

| Métrica | `simulacion-3d` (fase de auditoría) | Agente generalista |
| --- | --- | --- |
| Duración de la auditoría | 8 min 39 s | 13 min 57 s |
| Total de la ejecución | 37,4 min, 77 herramientas y 211 860 tokens (auditoría, capturas, dos correcciones TDD y verificación) | 14,8 min, 41 herramientas y 148 693 tokens (solo auditoría) |
| Hallazgos | 10 (3 medios y 7 bajos) | 10 (1 alto, 5 medios y 4 bajos) |
| Hallazgos citados con un criterio de la spec (RF/RNF) | 4 de 10 (RF-11, RNF-06, RF-30/RF-33, RNF-01) | 0 de 10 |
| Archivos fuera del alcance del motor que propone editar | Ninguno: lo ajeno (spec, `console.css`, `api.ts` y bitácora) vuelve como petición al orquestador | 3 de 10 hallazgos proponen editar fuera del motor (`spec/`, `console.css`, `src/frontend/api.ts`, `scripts/servir.mjs`) |
| Defectos corregidos | 2, con prueba roja y verde | 0 (encargo de solo lectura) |

**Coinciden ambos.** El recorte silencioso de presión y flujo (el generalista lo calificó de alto, con más detalle: a 0 kPa sigue habiendo llama). La gravedad 9,81 frente a 9,8. Los errores de consola sin WebGL. El giro sin teclado. El separador decimal. El 404 de `/api/health`.

**Solo el especialista.**
- La llama del motor sin la etiqueta RESULTADO DEL MODELO, que es una regla del dominio de su definición.
- La contradicción entre RF-30 y RF-33 sobre la ley d².
- `.hud-kind` a 10 px, por debajo del mínimo de RNF-01.
- El `aria-pressed` ambiguo del reloj.

**Solo el generalista.**
- Saffire rotulada «Órbita baja (ISS)» cuando el catálogo dice Cygnus.
- La gravedad orbital «0 m/s²» marcada DATO PUBLICADO sin `sourceId`.
- El texto «corte vertical» cuando WebGL dibuja un volumen.
- En móvil se oculta la aclaración de que el umbral de 16 % de O₂ es educativo.
- La escena de 620 px no cabe en una tableta horizontal.

**Lectura.**
- El especialista fue más rápido en la auditoría y ató sus hallazgos a la spec.
- El especialista respetó su alcance y convirtió lo ajeno en peticiones; esa es la ventaja principal para integrar sin conflictos.
- El generalista, sin una lista de reglas, miró más la coherencia entre textos y datos. Encontró defectos de honestidad del dato que el especialista no vio, aunque su definición los nombra (por ejemplo, el umbral de 16 %).
- Conclusión práctica: la especialización ordena el trabajo y reduce los conflictos, pero no sustituye una segunda mirada. El orquestador junta los dos informes y prioriza.

## Qué hizo el orquestador con los informes

- **Revisión.** Leyó cada diff, inspeccionó las capturas (`hud-laboratorio-1440.png` e `inicio-escritorio.png`) y repitió lo que los agentes dejaron pendiente:
  - E2E de Análisis SI sobre la rama 3D: 15 pasan y 1 omitida;
  - `scripts/auditar-contraste.mjs`: 86 pares y 0 por debajo del mínimo.
- **Peticiones atendidas.**
  - **Trazabilidad.** Registró las correcciones en las filas de RF-11 y RNF-06.
  - **Tamaño del texto del HUD.** Llevó `.hud-kind` a 11 px al alcance de `diseno`.
  - **Rutas de imagen.** Actualizó las del README y de la defensa.
  - **Ley d².** Decidió la contradicción de RF-30 y RF-33: d₀, K y d_ext son DATO PUBLICADO; d(t) y la duración, RESULTADO DEL MODELO.
- **Segunda ronda.** Con esa decisión y los hallazgos que solo vio el generalista, registró RF-56 y lo encargó a `simulacion-3d`. Los hallazgos eran:
  - Saffire rotulada como ISS;
  - la gravedad orbital «0 m/s²» como DATO PUBLICADO;
  - la aclaración del 16 % oculta en móvil;
  - el texto «corte» con WebGL.

  Sebastián dio por cerrado el trabajo de los agentes antes de terminarla. El orquestador retiró RF-56 de la spec y descartó el trabajo sin confirmar.
- **Pendientes para el equipo** (no se corrigieron):
  - los cuatro puntos anteriores;
  - unificar la gravedad (9,81 frente a 9,8 m/s²);
  - la ley d² en el HUD;
  - la sonda de `/api/health` que deja un 404 en la consola de la demo estática.
- **Integración.**
  - Un PR por especialista: [#47](https://github.com/GRUPOPYROS/PYROS/pull/47) y [#48](https://github.com/GRUPOPYROS/PYROS/pull/48).
  - En cada uno, el orquestador integró `main` con un merge y sin force push.
  - Ninguno de los dos especialistas hizo push, merge ni commits con trailers de coautoría.

## Límites

- Una ejecución por agente y un mismo modelo: no hay base estadística.
- El alcance se hizo cumplir por instrucción y por la revisión del diff, no por permisos del sistema. La prueba RNF-17 comprueba las definiciones, no el comportamiento del agente.
- Las capturas son de viewport emulado. No hubo prueba en un dispositivo físico.
- La revisión humana de cada PR corresponde a Paula y Sebastián.
