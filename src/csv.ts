/** RFC 4180 CSV; cells starting with = + - @ are prefixed with ' so spreadsheets don't run them as formulas (§5.1). */
export function toCsv(rows: (readonly (string | number | null | undefined)[])[]) {
  const cell = (x: string | number | null | undefined) => { let v = x == null ? '' : String(x); if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`; return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  return rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
