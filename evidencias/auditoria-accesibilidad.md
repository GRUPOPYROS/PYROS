# Auditoría de accesibilidad del laboratorio (bloque C3, 2026-12-01)

Realizada por el agente (Claude Code) a pedido de Sebastián. No había una skill `frontend-design` instalada, así que la revisión se hizo a mano con esta checklist y con pruebas automatizadas.

## 1. Contraste de la paleta (WCAG 2.x, AA ≥ 4,5:1)

`node scripts/auditar-contraste.mjs`

```
AA  17.02:1  Texto principal (--ink) sobre página (#f5f4ee / #101215)
AA   9.39:1  Texto secundario (--sub) sobre página (#b3b8be / #101215)
AA   8.56:1  Texto secundario (--sub) sobre panel (#b3b8be / #191c20)
AA   9.20:1  Texto secundario (--sub) sobre cámara (#b3b8be / #101519)
AA   7.95:1  Pie de cámara (.sim-caption) sobre página (#a0aab4 / #101215)
AA   7.84:1  Límites del modelo (.sim-limits) sobre página (#9ea9b3 / #101215)
AA   8.46:1  Acento A (--a) sobre cámara (#ff9464 / #101519)
AA  10.30:1  Acento B (--b) sobre cámara (#80cced / #101519)
AA  10.77:1  «Sin llama» (.sim-out) sobre cámara (#ffb4a3 / #101519)
AA   8.27:1  Botón primario: texto sobre #ff9557 (#1c160f / #ff9557)
AA  11.65:1  Enlace de evidencia sobre tarjeta (#a5e0f4 / #181e24)
11 pares · 0 por debajo de 4,5:1
```

## 2. Hallazgos y decisiones

| # | Hallazgo | Impacto | Cambio |
|---|---|---|---|
| 1 | Seis reglas CSS usaban tipografía de 8–10 px (encabezados de tabla, relación, sensor, telemetría, pie de cámara y kicker en móvil). | Ilegible en tablet a distancia de proyección | Mínimo de 11 px en todas las reglas. El E2E falla si un texto visible del laboratorio mide menos de 11 px. |
| 2 | Los deslizadores solo exponían el número al lector de pantalla, sin unidad. | AGENTS.md exige unidades visibles y legibles | `aria-valuetext` con valor y unidad («21,0 %», «101,3 kPa»), igual que el `<output>` visible. |
| 3 | Los atajos Espacio/R existían pero no se anunciaban. | Usuarios de teclado no los descubren | `aria-keyshortcuts` en Pausar/Reanudar y Reiniciar, y pista visible bajo las cámaras. |
| 4 | El contenedor de predicciones tenía `aria-label` sin rol, así que la etiqueta se ignoraba. | El lector no anunciaba el grupo | `role="group"`. |
| 5 | La simulación arrancaba en movimiento aunque el sistema pidiera reducir movimiento. | WCAG 2.3.3 (AAA) y comodidad | Con `prefers-reduced-motion: reduce`, la exploración arranca en pausa. |

Ya cumplía antes: enlace «Saltar al contenido», `:focus-visible` de 3 px, diálogos nativos con `Escape`, render 2D sin WebGL y anchura sin desbordamiento horizontal.

## 3. Pruebas

En rojo, antes de los cambios (solo escritorio):

```
    Error: expect(locator).toHaveText(expected) failed
    Expected: "4,0 s"
    Received: "8,3 s"
    Error: expect(locator).toBeVisible() failed
    Expected: visible
    Error: element(s) not found
  2 failed
```

En verde, después:

```
  ok 1 [escritorio] › test\e2e\laboratorio.spec.ts:59:1 › accesibilidad del laboratorio: unidades leídas, atajos visibles y movimiento reducido (1.4s)
  ok 2 [escritorio] › test\e2e\laboratorio.spec.ts:75:1 › el jurado ve las predicciones agrupadas (579ms)
  ok 3 [tablet] › test\e2e\laboratorio.spec.ts:59:1 › accesibilidad del laboratorio: unidades leídas, atajos visibles y movimiento reducido (1.4s)
  ok 4 [tablet] › test\e2e\laboratorio.spec.ts:75:1 › el jurado ve las predicciones agrupadas (652ms)
  4 passed (7.0s)
```

## Límites

No se probó con un lector de pantalla real (NVDA/VoiceOver) ni con un iPad físico. El viewport de tablet es una emulación de Chromium. La auditoría de contraste cubre los pares de la paleta enumerados en el script, no todos los estados de hover.
