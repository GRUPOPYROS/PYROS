# Registro de fuentes y política de inclusión

## Política de inclusión (obligatoria para cada dato del catálogo)

1. **Fuente primaria.** Informe técnico, artículo o tabla publicada por el equipo del experimento. Páginas de divulgación, resúmenes o el propio reto sirven solo para contexto o clasificación, nunca para mediciones.
2. **Ubicación exacta.** Documento, página impresa y página del PDF, tabla, figura, fila o columna.
3. **Unidad original.** Se copia tal cual. Cualquier normalización usa una conversión registrada en `CONVERSIONS`.
4. **Corrida frente a programa.** Un valor de una fila describe esa corrida. No se generaliza al programa ni a otras condiciones.
5. **Sin imputación.** Lo que la fuente no reporta queda en `null` («no reportado»). No hay estimaciones silenciosas.
6. **Contexto mínimo.** Método, incertidumbre, resolución y limitaciones cuando la fuente los dé. Si no, `null` y una nota en `limitation`.
7. **Microgravedad no es gravedad parcial.** Ningún resultado de microgravedad se extrapola a Luna o Marte.
8. **Atribución sin aval.** Se cita a la NASA como autora de la fuente. PYROS no sugiere respaldo institucional ni participación del equipo en Space Apps.
9. **Verificación.** Antes de incluir un dato, una persona del equipo abre la página citada y confirma el valor. Se registra quién y cuándo.

## Fuentes incluidas

| ID / documento | Organización · año | Uso en PYROS | Localizador | Consultada | Verificación humana |
|---|---|---|---|---|---|
| NASA/TP-2015-216046 (Dietrich et al.) | NASA · 2015 | FLEX-005 y FLEX-006 (mediciones) | Apéndice A, tabla IX, p. 20 impresa / p. 26 del PDF | PENDIENTE | PENDIENTE (la hizo un agente; ver `docs/bitacora_ia.md`) |
| ICES-2021-266 (Urban et al.) | NASA · 2021 | SAFFIRE-I-1, III-1, IV-1 y V-2 (mediciones) | Tabla 2, p. 8 del PDF | PENDIENTE | PENDIENTE (agente) |
| GRC-1998-C-00485 (fotografía) | NASA Glenn Research Center · 1998 | Contraste cualitativo de forma. Se mostraba en el modo jurado; desde la retirada de su código (RF-42) acompaña a las cámaras 2D del simulador (`public/media/candle-gravity.jpg`) | Imagen completa | PENDIENTE | PENDIENTE |
| Página oficial del reto «Flame in Freefall: **SI**-Powered Fire Safety Insights from Microgravity Combustion Data» | NASA Space Apps Challenge · 2026 | Contexto y clasificación prevención/detección/supresión; cotas de la atmósfera lunar (O₂ ≥ 30 %, ≤ 10,2 psi) en `LUNA-EXPLORACION` (RF-44); vínculos entre controles de seguridad e investigaciones, tipo de combustible por programa y aplicaciones en la Tierra en `src/data/safety.ts` (RF-47, RF-48); gravedad parcial sin datos en PSI (RF-49) | Secciones BACKGROUND, OBJECTIVES (aplicaciones en la Tierra) y POTENTIAL CONSIDERATIONS («Other investigations in PSI», «Hardware», «Spacesuits and oxygen concentration», «Partial-gravity data») | 2026-12-01 y 2026-12-07 (agente, navegador integrado) | Título confirmado: «SI» = *super intelligence* |
| Planetary Fact Sheet (NSSDCA) | NASA · consultada 2026-12-01 | Gravedad de los escenarios: Tierra 9.8, Luna 1.6, Marte 3.7 m/s² | Fila «Gravity (m/s2)» | 2026-12-01 (agente, navegador) | Valores leídos de la tabla publicada |
| Página NASA de FM2 | NASA Glenn · consultada 2026-12-01 | Escenario ISS: «microgravity (~0g)» | Sección Background | 2026-12-01 (agente, navegador) | La página **no** trae cifras de las atmósferas lunares |

## Candidatas (no incluidas: falta verificar)

| Candidata | Posible uso | Qué falta |
|---|---|---|
| BASS y BASS-II (PSI y NTRS) | Inflamabilidad de sólidos y flujo (prevención) | Localizar tablas con O₂, flujo y presión por corrida |
| SAME y SAME-R | Eje de detección (humo) | Encontrar mediciones tabuladas reutilizables |
| ACME · Burning Rate Emulator | Inflamabilidad en atmósfera quieta | Tablas por corrida |
| Saffire VI (ICES-2024) y Saffire IV–VI (ICES-2026) | Más corridas, tasa de calor en VI | Confirmar tablas y que sean resultados finales |
| Ferkul et al., LPSC 2026 (NTRS 20260001966) | Cifras de atmósferas planificadas (34 % O₂ a 8.2 psia, 21 % a 14.7 psia) | NTRS respondió 504 el 2026-12-01. Desde RF-44 ya no se usa: la atmósfera lunar sale de la página oficial del reto y Marte reutiliza esas cotas como **SUPUESTO**. |
| Repositorio PSI (psi.nasa.gov y AWS `nasa-psi`) | Importación reproducible | Revisar contenido y licencias del bucket |

Las candidatas no aparecen en la app hasta cumplir la política y pasar las pruebas de `test/frontend/schema.test.ts`.
