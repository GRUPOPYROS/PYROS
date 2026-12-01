# Flujo de trabajo con Git y GitHub — PYROS

## 1. Ramas

`main` es la única rama permanente. Cada cambio se hace en una rama pequeña creada desde `main` actualizada:

```bash
git switch main && git pull
git switch -c <tipo>/<descripcion-corta>
```

| Prefijo | Uso | Ejemplo |
|---|---|---|
| `feat/` | Funcionalidad (con requisito en `spec/`) | `feat/sim-engine-advection` |
| `fix/` | Corrección de un error | `fix/worker-reset` |
| `test/` | Solo pruebas | `test/e2e-main-flow` |
| `docs/` | Documentación | `docs/arquitectura` |
| `ci/` | Pipelines de GitHub Actions | `ci/frontend-build` |
| `chore/` | Configuración y mantenimiento | `chore/repo-governance` |
| `refactor/` | Refactor sin cambiar el comportamiento | `refactor/rag-provider` |

## 2. Commits

Se usa [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/): `tipo(ámbito opcional): descripción en imperativo`.

```
feat(sim-engine): add Boussinesq buoyancy force
test(backend): cover invalid oxygen fraction (RF-05)
```

- Haz commits pequeños, con un cambio lógico cada uno.
- Cita el ID del requisito cuando aplique.
- No se añaden trailers de coautoría de IA; el uso de IA se registra en `docs/bitacora_ia.md`.

## 3. Pull requests

1. `git push -u origin <rama>` y abre un PR hacia `main`. La plantilla (`.github/pull_request_template.md`) se carga sola.
2. **Revisión cruzada:** Sebastián revisa los PRs de Paula y Paula revisa los de Sebastián. La revisión deja comentarios reales, no solo "LGTM".
3. Se une solo con **1 aprobación** y el **CI en verde**. Usa *Squash and merge* o *Merge commit*, pero el mismo para todo el proyecto.
4. Borra la rama después del merge.

Ningún agente de IA hace merge ni aprueba PRs.

## 4. Protección de `main` (ruleset)

El repositorio es público, así que los *rulesets* de GitHub son gratuitos.

### Pasos en la web (los hace el dueño del repo)

1. Ve a **Settings → Rules → Rulesets → New ruleset → New branch ruleset**.
2. Configura la cabecera:
   - **Name:** `protect-main`.
   - **Enforcement status:** `Active`.
   - **Bypass list:** vacía, para que nadie se salte las reglas, ni siquiera el dueño.
3. En **Target branches**, elige **Add target → Include default branch**.
4. En **Rules**, marca:
   - ☑ **Restrict deletions**.
   - ☑ **Block force pushes**.
   - ☑ **Require a pull request before merging**, con:
     - Required approvals: **1**;
     - ☑ Dismiss stale pull request approvals when new commits are pushed;
     - ☑ Require conversation resolution before merging.
   - ☑ **Require status checks to pass**. Actívalo **en la Fase 4**, cuando exista el workflow de CI, y añade los checks por nombre de job. Marca también *Require branches to be up to date before merging*.
5. Pulsa **Create**.
6. Guarda una captura en `evidencias/` (por ejemplo, `2026-12-01_fase-1_ruleset-main.png`).

### Equivalente con GitHub CLI (requiere `gh auth login` con permisos de administración)

```bash
gh api --method POST repos/SebastianRKN/PYROS/rulesets --input - <<'JSON'
{
  "name": "protect-main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 1,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true
    } }
  ]
}
JSON
```

En la Fase 4 se añadirá la regla `required_status_checks` con los nombres reales de los jobs de CI.

### Comprobación

- Un `git push origin main` directo debe ser **rechazado**.
- En un PR sin aprobación, el botón de merge debe estar bloqueado.
- Guarda capturas de ambos casos en `evidencias/`.
