/** RF-47 y RF-48 · Investigación que orienta cada control y equipo de seguridad contra incendios, y aplicaciones en la
 * Tierra, tal como las vincula la página oficial del reto (fuente SPACEAPPS-2026-FLAME, consultada el 2026-12-07).
 * Los vínculos del reto se separan de la clasificación por ejes de PYROS; nada se infiere de los títulos. */
import type { TableRecord } from './psi/ingest.ts';
import type { Inventory } from './psi/inventory.ts';
import { psiUrl, type ProgramId } from './psi/programs.ts';

export const CHALLENGE_SOURCE_ID = 'SPACEAPPS-2026-FLAME';
export type SafetyAxis = 'prevencion' | 'deteccion' | 'supresion';
export const AXIS_LABELS: Record<SafetyAxis, string> = {prevencion: 'Prevención', deteccion: 'Detección', supresion: 'Supresión'};

export interface SafetyControl {
  id: string; axis: SafetyAxis; label: string;
  /** Paráfrasis en español de lo que dice la página del reto. */
  challenge: string;
  /** Sección de la página del reto donde aparece el vínculo. */
  locator: string;
  /** Investigaciones PSI que la página vincula al control; vacío si lo nombra sin investigación. */
  investigations: string[];
}

export const SAFETY_CONTROLS: readonly SafetyControl[] = [
  {id: 'materiales', axis: 'prevencion', label: 'Selección de materiales y límites de inflamabilidad', locator: 'BACKGROUND',
    challenge: 'La prevención depende de elegir materiales conociendo sus límites de inflamabilidad. El reto cita los estudios de sólidos como tejidos y plásticos de BASS, BASS-II y Saffire.',
    investigations: ['PSI-26', 'PSI-25', 'PSI-98', 'PSI-99', 'PSI-100']},
  {id: 'materiales-calma', axis: 'prevencion', label: 'Inflamabilidad de materiales en atmósfera en calma', locator: 'POTENTIAL CONSIDERATIONS · Other investigations in PSI',
    challenge: 'El emulador de tasa de combustión (BRE) de ACME estudió la inflamabilidad de materiales en atmósferas en calma según sus propiedades, aunque quemó combustibles gaseosos.',
    investigations: ['PSI-20']},
  {id: 'oxigeno', axis: 'prevencion', label: 'Atmósfera con más oxígeno (base lunar y rovers)', locator: 'POTENTIAL CONSIDERATIONS · Spacesuits and oxygen concentration',
    challenge: 'Las pruebas en microgravedad con más oxígeno son las de CFI-G de ACME, con mezclas de hasta 85 % de O₂.',
    investigations: ['PSI-159']},
  {id: 'ignicion', axis: 'prevencion', label: 'Control de fuentes de ignición', locator: 'BACKGROUND',
    challenge: 'El reto nombra el control de las fuentes de ignición como parte de la prevención, sin citar una investigación PSI.',
    investigations: []},
  {id: 'humo', axis: 'deteccion', label: 'Detección de humo y aerosoles', locator: 'BACKGROUND',
    challenge: 'La detección de incendios se probó en microgravedad con SAME y SAME-R.',
    investigations: ['PSI-102', 'PSI-101']},
  {id: 'polvo', axis: 'deteccion', label: 'Medición de polvo con un instrumento de detección de humo', locator: 'POTENTIAL CONSIDERATIONS · Other investigations in PSI',
    challenge: 'Uno de los instrumentos de detección de humo de SAME y SAME-R se usó para medir polvo en DAFT y DAFT-2.',
    investigations: ['PSI-47']},
  {id: 'dilucion', axis: 'supresion', label: 'Supresión por dilución de la atmósfera con CO₂ y helio', locator: 'BACKGROUND',
    challenge: 'FLEX estudió la supresión diluyendo la atmósfera de la cámara con dióxido de carbono y helio.',
    investigations: ['PSI-69']},
];

/** Tipo de combustible por programa, según la página del reto. SAME, SAME-R y DAFT miden humo o polvo. */
export const FUEL_CLASS: Partial<Record<ProgramId, {clase: 'gases' | 'gotas' | 'sólidos' | 'sólidos y gases'; locator: string}>> = {
  ACME: {clase: 'gases', locator: 'POTENTIAL CONSIDERATIONS · Hardware'},
  FLEX: {clase: 'gotas', locator: 'POTENTIAL CONSIDERATIONS · Hardware'},
  'FLEX-2': {clase: 'gotas', locator: 'POTENTIAL CONSIDERATIONS · Hardware'},
  CFI: {clase: 'gotas', locator: 'POTENTIAL CONSIDERATIONS · Hardware'},
  BASS: {clase: 'sólidos y gases', locator: 'POTENTIAL CONSIDERATIONS · Hardware'},
  'BASS-II': {clase: 'sólidos y gases', locator: 'POTENTIAL CONSIDERATIONS · Hardware'},
  SPICE: {clase: 'sólidos y gases', locator: 'POTENTIAL CONSIDERATIONS · Hardware'},
  SLICE: {clase: 'sólidos y gases', locator: 'POTENTIAL CONSIDERATIONS · Hardware'},
  SAFFIRE: {clase: 'sólidos', locator: 'BACKGROUND'},
};
export const burnsSolids = (programa: string) => /sólidos/.test(FUEL_CLASS[programa as ProgramId]?.clase ?? '');

export interface SafetyInvestigation { psiId: string; programa: string; titulo: string; url: string; hasTable: boolean }
export interface SafetyAxisView {
  axis: SafetyAxis; label: string;
  controls: (SafetyControl & {rows: SafetyInvestigation[]})[];
  /** Otras investigaciones con este eje en la clasificación de PYROS (inventario), que el reto no vincula. */
  pyros: SafetyInvestigation[];
}

export function safetyMap(inventory: Inventory, tables: Pick<TableRecord, 'psiId'>[]): SafetyAxisView[] {
  const withTable = new Set(tables.map(t => t.psiId));
  const row = (psiId: string): SafetyInvestigation => {
    const inv = inventory.investigaciones.find(i => i.psiId === psiId);
    if (!inv) throw new Error(`Investigación fuera del inventario: ${psiId}`);
    return {psiId, programa: inv.programa, titulo: inv.titulo, url: psiUrl(psiId), hasTable: withTable.has(psiId)};
  };
  return (Object.keys(AXIS_LABELS) as SafetyAxis[]).map(axis => {
    const controls = SAFETY_CONTROLS.filter(c => c.axis === axis).map(c => ({...c, rows: c.investigations.map(row)}));
    const linked = new Set(controls.flatMap(c => c.investigations));
    const pyros = inventory.investigaciones.filter(i => i.ejesSeguridadPyros.includes(axis) && !linked.has(i.psiId)).map(i => row(i.psiId));
    return {axis, label: AXIS_LABELS[axis], controls, pyros};
  });
}

export interface EarthApplication { id: string; label: string; text: string; axis: SafetyAxis | null }
/** Sección OBJECTIVES de la página del reto, párrafo sobre aplicaciones en la Tierra. */
export const EARTH_LOCATOR = 'OBJECTIVES · aplicaciones en la Tierra';
export const EARTH_APPLICATIONS: readonly EarthApplication[] = [
  {id: 'niebla', label: 'Extintores de niebla de agua fina', text: 'Se desarrollaron para la ISS y tienen aplicaciones prácticas en la Tierra.', axis: 'supresion'},
  {id: 'humo', label: 'Detección de humo', text: 'La tecnología de la NASA ha mejorado la detección de humo en la Tierra.', axis: 'deteccion'},
  {id: 'bomberos', label: 'Equipo de bomberos', text: 'La tecnología de la NASA ha mejorado la ropa protectora y los tanques de aire de los bomberos.', axis: null},
];
export const EARTH_LIMIT = 'La página del reto no vincula estas aplicaciones a investigaciones PSI concretas y PYROS tampoco lo hace. El eje indicado es una clasificación de PYROS.';
