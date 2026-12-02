// Migración única del catálogo v1 (test/fixtures/catalog-v1.json, copia histórica) al esquema v2 (src/data/catalog.v2.json).
// No inventa datos: copia valores, unidades y fuentes; añade solo metadatos verificados (organización, año,
// documento, eje de seguridad citado en la página oficial del reto) y deja null lo que la fuente no reporta.
// Uso: node scripts/migrar-catalogo-v2.mjs  (reescribe catalog.v2.json; revisar el diff antes de hacer commit)
import { readFileSync, writeFileSync } from 'node:fs';

const v1 = JSON.parse(readFileSync(new URL('../test/fixtures/catalog-v1.json', import.meta.url), 'utf8')).records;
const CHALLENGE = {
  id: 'SPACEAPPS-2026-FLAME',
  title: 'Flame in Freefall: SI-Powered Fire Safety Insights from Microgravity Combustion Data',
  organization: 'NASA Space Apps Challenge',
  year: 2026,
  documentId: 'spaceappschallenge.org/2026/challenges/flame-in-freefall',
  locator: 'Sección BACKGROUND, párrafos sobre prevención (BASS, Saffire) y supresión (FLEX)',
  url: 'https://www.spaceappschallenge.org/2026/challenges/flame-in-freefall/',
  accessed: '2026-12-01',
  localUrl: null,
  excerpt: 'El reto ubica los estudios de inflamabilidad de sólidos (BASS, Saffire) en prevención y FLEX en supresión, por dilución de la atmósfera de la cámara con CO₂ y helio.',
};
const DOCS = {
  FLEX: {organization: 'NASA', year: 2015, documentId: 'NASA/TP-2015-216046'},
  SAFFIRE: {organization: 'NASA', year: 2021, documentId: 'ICES-2021-266'},
};
const NORMALIZE = {pressure: {'mmHg': 'mmHg->kPa', 'kPa': 'kPa->kPa'}, oxygen: {'% mol': '%mol->%'}, flow: {'cm/s': 'cm/s->m/s'}};
const CONV = {'mmHg->kPa': [x => x * 101.325 / 760, 'kPa'], 'kPa->kPa': [x => x, 'kPa'], '%mol->%': [x => x, '%'], 'cm/s->m/s': [x => x / 100, 'm/s']};

const investigationOf = record => record.id.startsWith('FLEX') ? 'FLEX' : 'SAFFIRE';
const sources = new Map([[CHALLENGE.id, CHALLENGE]]);
const runs = v1.map(record => {
  const inv = investigationOf(record);
  for (const s of record.sources) sources.set(s.id, {
    id: s.id, title: s.title, ...DOCS[inv], locator: s.locator, url: s.url, accessed: null, localUrl: s.localUrl ?? null, excerpt: s.excerpt,
  });
  const measurement = role => m => {
    const conversion = m.value !== null ? NORMALIZE[m.key]?.[m.unit] : undefined;
    const [apply, unit] = conversion ? CONV[conversion] : [];
    return {
      key: m.key, label: m.label, role, design: null, value: m.value, unit: m.unit, uncertainty: null,
      sourceId: m.sourceId, kind: 'DATO PUBLICADO',
      normalized: conversion ? {value: apply(Number(m.value)), unit, conversion} : null,
    };
  };
  return {
    id: record.id, investigationId: inv, campaign: record.program, title: record.title, fuel: record.fuel, geometry: null, type: record.type,
    summary: record.summary, limitation: record.limitation, sensors: null, method: null,
    measurements: [...record.conditions.map(measurement('condition')), ...record.observations.map(measurement('observation'))],
  };
});
const sourcesOf = inv => [CHALLENGE.id, ...v1.filter(r => investigationOf(r) === inv).flatMap(r => r.sources.map(s => s.id))];
const catalog = {
  schemaVersion: '2.0.0',
  investigations: [
    {id: 'FLEX', name: 'Flame Extinguishment Experiment (FLEX)', program: 'FLEX',
      objective: 'Estudiar la extinción de llamas en microgravedad; el reto oficial lo cita como estudio de supresión por dilución con CO₂ y helio.',
      platform: 'ISS · laboratorio Destiny', hardware: null, fireSafetyAxes: ['supresion'], sourceIds: sourcesOf('FLEX')},
    {id: 'SAFFIRE', name: 'Spacecraft Fire Safety Demonstration (Saffire)', program: 'Saffire',
      objective: 'Estudiar la inflamabilidad de materiales sólidos a gran escala; el reto oficial lo cita dentro de prevención por selección de materiales.',
      platform: 'Cygnus · vuelo orbital', hardware: null, fireSafetyAxes: ['prevencion'], sourceIds: sourcesOf('SAFFIRE')},
  ],
  runs,
  sources: [...sources.values()],
};
writeFileSync(new URL('../src/data/catalog.v2.json', import.meta.url), JSON.stringify(catalog, null, 2) + '\n');
console.log(`catalog.v2.json · ${catalog.investigations.length} investigaciones · ${runs.length} corridas · ${catalog.sources.length} fuentes`);
