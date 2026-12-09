# Propuesta — PYROS

> **Documento:** propuesta inicial del proyecto. Para el alcance implementado, consulta la [entrega v2.1](entrega.md).
> **Asignatura:** Programación Asistida de Aplicaciones — USFQ, semestre 2026-10
> **Equipo:** Sebastián Rosero y Paula Gallardo
> **Repositorio:** [GRUPOPYROS/PYROS](https://github.com/GRUPOPYROS/PYROS)

## Problema

El fuego se comporta de forma distinta según la gravedad y la atmósfera. En microgravedad, sin flotación, la llama cambia de forma, de color y de límites de extinción. En gravedad parcial (Luna, Marte), según NASA, algunos materiales podrían arder con menos oxígeno que en la Tierra. Estos fenómenos son difíciles de visualizar y entender sin acceso a los experimentos de la NASA, y sus datos (repositorio PSI) son técnicos y están dispersos.

Este proyecto se basa en el reto *Flame in Freefall* de NASA Space Apps Challenge 2026.

## Usuarios

- Estudiantes y docentes de ciencias e ingeniería que quieren entender la combustión fuera de la Tierra.
- Divulgadores y entusiastas de la exploración espacial.

## Objetivo

Construir un **laboratorio virtual web** en el que el usuario configure un experimento de combustión (entorno, gravedad, presión, oxígeno, temperatura y flujo de aire), observe una llama **simulada en vivo** por un modelo físico simplificado y la contraste con **investigaciones reales de la NASA**, con explicaciones respaldadas por fuentes.

## Alcance del MVP (v1.0)

1. **Simulation Lab:** modelo físico educativo 2D, visualizado en una escena 3D. Cuatro entornos (Tierra, espacio/ISS, Luna y Marte) con gravedad y atmósfera independientes. Controles en vivo, comparación de dos escenarios, y guardado e historial de experimentos.
2. **NASA Research Center:** catálogo curado de 4–6 experimentos de combustión (p. ej. BASS, Saffire, ACME), con filtros y registro de procedencia.
3. **AI Scientist:** preguntas sobre los experimentos mediante recuperación de documentos (RAG) con citas. Funciona sin servicios de pago.

**Flujo de usuario completo:** elegir entorno → configurar parámetros → ejecutar y observar → guardar → comparar con otro escenario → consultar la evidencia NASA relacionada.

## Fuera de alcance

Simulación CFD 3D profesional, predicción de incendios reales, datos experimentales inventados y autenticación de usuarios.

## Tecnología (preliminar, a justificar en `docs/arquitectura.md`)

React + TypeScript + Vite, Three.js / React Three Fiber y WebGL 2 en el frontend. Motor físico propio en TypeScript ejecutado en un Web Worker. FastAPI (Python) y PostgreSQL + pgvector en el backend. Docker Compose y GitHub Actions para infraestructura y CI/CD. Servidor MCP propio para el catálogo. Todo se ejecuta sin costo y sin datos personales reales.

## Por qué no es solo un chatbot ni un dashboard

El núcleo es un motor de simulación propio y verificable con pruebas automatizadas. La IA solo interpreta y cita la evidencia; no calcula la física.

## Riesgos principales

Calendario, sobreafirmación científica, disponibilidad y formato de los datos PSI y rendimiento gráfico. Se detallan en `docs/analisis_viabilidad.md`.
