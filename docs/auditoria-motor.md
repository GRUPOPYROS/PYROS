# Auditoría del motor educativo (Fase 3, 2026-12-01)

Revisada por Claude Code sobre `src/sim-engine/model.ts`. **Ninguna persona experta en combustión ha revisado este modelo.** Este documento describe qué hace el código, no valida su física.

## 1. Qué calcula

Una **sección 2D** de 76 × 128 celdas, en unidades reducidas, sin longitud física asignada. En cada instante `tick` (12 por segundo) el motor:

1. Suma hasta 50 «parcelas» gaussianas emitidas en los últimos 50 pasos. Cada parcela de edad `a` (en s):
   - **varianza** = 10 + 2·D·a, con **D = 12·(T/293)^1,5·(101,3/P)** (unidades reducidas);
   - **centro x** = 37,5 + 9·v·a + 0,7·√(g/9,81)·sin(3,5·(t − a))·a;
   - **centro y** = 94 − 12·√(g/9,81)·a^1,32;
   - **intensidad** ∝ flujo de fuente · e^(−0,55·a) / √varianza.
2. Dibuja la capa luminosa alrededor de una concentración objetivo, **2,4·O₂/21**: la emisión crece hasta el objetivo y cae por encima, que representa la zona rica en combustible.
3. Mide la caja envolvente de las celdas con emisión ≥ 110 (de 255) y calcula el cociente alto/ancho.
4. Si **O₂ < 16 %** (`OXYGEN_LIMIT`), devuelve un campo nulo con `extinguished: true`.

## 2. Contrato (`ENGINE_LIMITS`)

| Entrada | Rango | Unidad | Efecto en el modelo |
|---|---|---|---|
| Presión | 60–125 | kPa | Solo la difusividad (D ∝ 1/P) |
| O₂ | 0–40 | % | Concentración objetivo de la capa luminosa y extinción bajo 16 % |
| Temperatura | 260–325 | K | Solo la difusividad (D ∝ T^1,5); no es temperatura de llama |
| Flujo lateral | 0–0,35 | m/s | Desplaza las parcelas en x según su edad |
| Gravedad | 0–12 | m/s² | Flotación **prescrita** √(g/9,81): ascenso y parpadeo |

Las mismas constantes alimentan `validConditions` y los deslizadores de la interfaz. Una prueba recorre los bordes de cada rango.

## 3. Hallazgos

| # | Hallazgo | Tipo | Consecuencia y estado |
|---|---|---|---|
| 1 | La flotación está **prescrita** en función de g, no resulta de resolver un campo de densidad y velocidad. | Sesgo por construcción | Que Luna < Marte < Tierra en altura **es una consecuencia de la fórmula**. Las pruebas de orden se declaran como caracterización, no como validación. La interfaz lo dice. |
| 2 | La relación con O₂ es cualitativa: más O₂ desplaza la capa hacia la fuente, así que la llama es más pequeña (en Tierra, ancho 32 → 25 celdas de 21 a 40 %). | Supuesto | Coherente con la idea de Burke–Schumann (frente estequiométrico más cerca del combustible), pero sin calibrar. |
| 3 | La extinción es un **corte brusco** en 16 %: a 16 % hay llama completa y a 15,9 % nada. | Simplificación | No representa el debilitamiento previo a la extinción. El umbral es educativo, con fuente PENDIENTE. |
| 4 | El **flujo lateral casi no deforma** la llama: con 0,35 m/s, el cociente alto/ancho en Tierra pasa de 2,75 a 2,51 y en microgravedad de 1,03 a 0,95. | Limitación | En microgravedad real el flujo alarga mucho la llama aguas abajo (Saffire). El modelo no lo reproduce: **no usar el simulador para hablar del efecto del flujo.** |
| 5 | Presión y temperatura solo cambian la difusividad. | Simplificación | Menor presión da una llama más ancha (a 60 kPa: 39 × 89 en Tierra). No hay efectos de radiación ni de química. |
| 6 | El parpadeo es una **senoide** prescrita proporcional a √(g/9,81). | Representación gráfica | No es una inestabilidad simulada; desaparece con g = 0 por construcción. |
| 7 | Es una solución cerrada en cada instante, sin integración temporal. | Propiedad | **Incondicionalmente estable y determinista.** El barrido de 768 combinaciones extremas no produce NaN ni desbordes. Ni siquiera el reloj `Number.MAX_SAFE_INTEGER` da NaN. |
| 8 | En ningún extremo del dominio la máscara toca el borde de la malla (`evidencias/barrido-motor.txt`). | Verificación | La medida alto/ancho no está recortada en el dominio admitido. |
| 9 | La sección se presenta como un anillo en microgravedad (capa luminosa alrededor del combustible). | Comunicación | Ahora se explica en pantalla. La foto de la NASA muestra la llama entera, no un corte. |
| 10 | El renderizador usaba WebGL 1. | Requisito | Corregido: WebGL 2 primero, con WebGL 1 y Canvas 2D como respaldo (ADR 0005). |

## 4. Coste medido (`evidencias/medicion-render.json`)

Mediana por fotograma en Chromium 159 sin interfaz, i5-1035G4, ANGLE/SwiftShader (GPU por software):

| Etapa | ms |
|---|---:|
| Cálculo del campo (CPU) | 1,41 |
| Render WebGL 2 (sincronizado con `readPixels`) | 10,87 |
| Render Canvas 2D | 0,10 |

La primera medición, sincronizada con `gl.finish()`, dio 0,025 ms. Chromium no espera al proceso de GPU con `finish`, así que se descartó. Falta medir con una GPU física y en un iPad.

## 5. Qué haría falta para un modelo cuantitativo

Un solver de malla real (Navier–Stokes de baja Mach o Stable Fluids con flotación de Boussinesq calculada), química de un paso o fracción de mezcla con Burke–Schumann, y pérdidas radiativas. Además, **datos de validación** (geometría, flujo y forma o longitud de llama medidas) y la revisión de una persona experta. Nada de eso existe hoy en PYROS. Hasta entonces, el simulador sirve para plantear preguntas y predicciones cualitativas, no para responderlas.
