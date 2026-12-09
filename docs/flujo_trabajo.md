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
3. La política del equipo pide revisión cruzada y **CI en verde** antes de unir. La revisión humana se registra desde la cuenta del integrante que revisa.
4. Borra la rama después del merge.

El equipo puede autorizar que un agente integre un PR con CI en verde. La autorización y el merge se registran en la bitácora. Las aprobaciones humanas corresponden a sus respectivas cuentas. [Instrucciones del repositorio](../AGENTS.md)

## 4. Protección de `main`

Al cierre, la regla de `GRUPOPYROS/PYROS` exige PR y el control `verificar`. La protección se aplica a administradores y bloquea los force pushes. GitHub tiene configurado un mínimo de cero aprobaciones. La revisión cruzada sigue siendo una responsabilidad del equipo. [Estado de la entrega](entrega.md) · [Historial de Actions](https://github.com/GRUPOPYROS/PYROS/actions/workflows/ci.yml)

Para consultar la protección con una cuenta que tenga permisos de administración:

```bash
gh api repos/GRUPOPYROS/PYROS/branches/main/protection
```
