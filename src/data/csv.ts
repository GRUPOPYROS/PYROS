type CsvCell = string | number | null;

function csvCell(value: CsvCell): string {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);
  const text = /^[\t\r\n]|^\s*[=+\-@]/.test(value) ? "'" + value : value;
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

/** CSV con comas, CRLF y comillas dobles. Los textos de fórmula se abren como texto en una hoja de cálculo. */
export function rowsToCsv(rows: readonly (readonly CsvCell[])[]): string {
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
