/** Siglas de los 12 programas del reto, sin dependencias: el inicio y las rutas las usan sin cargar Zod. */
export const PROGRAM_IDS = ['ACME', 'BASS', 'BASS-II', 'FLEX', 'FLEX-2', 'CFI', 'SPICE', 'SLICE', 'SAME', 'SAME-R', 'SAFFIRE', 'DAFT'] as const;
export type ProgramId = typeof PROGRAM_IDS[number];
