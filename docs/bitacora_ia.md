# Bitácora de uso de IA — PYROS

> Requisito del curso (semanas 1–2 y sección 8): qué herramientas se usaron, para qué, qué se verificó a mano y al menos **tres casos reales** en los que el agente se equivocó o propuso algo inseguro.
> Regla: **solo hechos reales**. Nada de casos inventados.

## Herramientas

| Herramienta | Uso | Integrante(s) |
|---|---|---|
| Claude Code (extensión de VS Code, modelo Claude Opus 5.5) | Redacción de documentos, planificación por fases, scaffolding y comandos de Git | Sebastián |
| PENDIENTE | PENDIENTE | Paula |

Instrucciones persistentes para el agente: `AGENTS.md` (importado por `CLAUDE.md`).

## Plantilla por fase

```
### Fase N — <nombre> (AAAA-MM-DD) · rama · PR
- Prompts clave:
- Qué se delegó al agente:
- Qué se verificó a mano (y cómo):
- Decisiones:
- Errores / propuestas inseguras del agente: (enlazar a la tabla de abajo)
```

---

## Registro

### Fase 0: Contexto (2026-12-01) · `docs/initial-specification` · PR #1

- **Prompt clave:** prompt maestro del proyecto (rol, reglas no negociables, arquitectura y 12 fases). El agente debía leer la rúbrica, el reto (págs. 30–31), `analisis_viabilidad.md` y `propuesta.md`, y revisar el estado de Git antes de actuar.
- **Qué se delegó:**
  - Leer los documentos y resumirlos en 10 líneas.
  - Revisar ramas y PRs.
  - Inventariar las skills disponibles.
  - Subir la rama.
- **Lo que hizo el agente antes de esta fase:** redactó `docs/analisis_viabilidad.md` y `docs/propuesta.md` (commit `e21883f`). **Ambos están pendientes de verificación manual por el equipo.**
- **Verificado a mano / con comandos:**
  - `git status`, `git branch -a` y `git ls-remote` mostraron que la rama no estaba en GitHub, así que no podía existir un PR.
  - `gh auth status` dio "not logged in", por lo que el agente no podía crear PRs. El PR #1 lo abrió Sebastián desde la web.
  - El PDF del reto se leyó con `pdftotext`, porque `pdftoppm` no estaba instalado para renderizarlo.
  - El título del reto en el PDF del curso dice "**SI**-Powered". Se verificará en spaceappschallenge.org en la Fase 2.
- **Skills:**
  - No existen la skill *frontend-design* ni el comando `/review`; se usará `/code-review` y una checklist de diseño manual.
  - Sí existen `/code-review`, `/security-review`, `/simplify`, `run`, `update-config`, `skill-creator` y `dataviz`.
- **Decisión:** no se pone coautoría de IA en los commits; el uso de IA se declara en esta bitácora (ver caso 1).

### Fase 1: Gobierno del repositorio (2026-12-01) · `chore/repo-governance` · PR PENDIENTE

- **Prompt clave:** "Fase 1 — Gobierno del repo" (AGENTS.md, CLAUDE.md, .gitignore, .env.example, estructura de carpetas, bitácora y protección de `main`). El agente presentó un plan en modo plan y Sebastián lo aprobó antes de que se escribieran archivos.
- **Qué se delegó:** redacción de `AGENTS.md`, `CLAUDE.md`, `.gitignore`, `.env.example`, `.gitattributes`, `docs/flujo_trabajo.md`, la plantilla de PR, `evidencias/README.md` y esta bitácora.
- **Verificado con comandos:**
  - `git check-ignore -v .env .env.local` confirmó que ambos se ignoran y `git check-ignore .env.example` que este no se ignora.
  - La API pública de GitHub respondió 200 sin autenticación, así que el repo es público y los rulesets son gratuitos.
  - `git merge-base` y `git log origin/main` confirmaron que el PR #1 ya estaba unido (`5f4f76e`).
- **Pendiente de verificar a mano:**
  - Que el JSON de `gh api …/rulesets` de `docs/flujo_trabajo.md` funcione. Se escribió de memoria y no se ha ejecutado; si se usa la vía web, este punto no aplica.
  - Que el equipo revise `AGENTS.md`.
- **Decisión:** se añadió `.gitattributes` (`eol=lf`), que no estaba en el plan, porque Git avisaba de conversiones LF→CRLF en Windows y el CI correrá en Linux.

---

## Casos en que el agente se equivocó o propuso algo riesgoso

| # | Fase | Qué pasó | Cómo se detectó | Corrección |
|---|---|---|---|---|
| 1 | 0 | Por defecto, el agente firmó el commit `e21883f` con `Co-Authored-By: Claude`. El equipo quiere que solo figuren sus integrantes, porque la nota individual se mide por el historial de Git. Además, el agente reescribió el commit (`5386f53`, con `push --force-with-lease`) **después** de que el PR #1 ya se había unido con la versión original, así que `main` conserva el trailer en `e21883f`. | Lo señaló Sebastián. En la Fase 1, `git log origin/main` mostró que el merge usó `e21883f`. | Se añadió a `AGENTS.md` la regla de no poner trailers de IA. El historial de `main` **no** se reescribe, porque exigiría un force-push a la rama protegida; se deja documentado aquí. Lección: comprobar el estado del PR antes de reescribir una rama publicada. |
| 2 | 1 | Al crear la rama con `git switch -c chore/repo-governance origin/main`, Git dejó configurado `origin/main` como upstream. Un `git push` sin argumentos habría intentado empujar a `main`. | El agente lo vio en la salida ("set up to track 'origin/main'"). | `git branch --unset-upstream`; la rama se publicará con `git push -u origin chore/repo-governance`. Lección: usar `--no-track` al ramificar desde una rama remota. |
| 3 | — | PENDIENTE (el curso exige al menos 3 casos reales al cierre). | | |
