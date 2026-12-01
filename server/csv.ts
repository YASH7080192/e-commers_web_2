/** Escape CSV values and stop spreadsheet applications treating untrusted text as a formula. */
export function csvCell(value: unknown): string {
  const text = String(value ?? '');
  const safe = /^[\t\r\n]/.test(text) || /^[\s\u0000-\u001f]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}
