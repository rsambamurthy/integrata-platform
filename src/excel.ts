/**
 * Spreadsheets in and out, with exceljs only (Integrata Standard §3.1 — the npm `xlsx` package is banned).
 * Old formats (.xls, .ods) are converted to .xlsx with LibreOffice first when it is installed (office.ts).
 * Templates and readSheet() are VendorGate's; readWorkbook() and friends read files that arrive from outside.
 */
import ExcelJS from 'exceljs';
import { HttpError } from './http.js';
import { convert } from './office.js';

/** Spreadsheet column letters: 1 → A, 27 → AA. */
export const colName = (n: number) => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

/** A cell as text: dates as YYYY-MM-DD, numbers without Excel's formatting, formulas by their result. */
export function cellValue(c: ExcelJS.Cell, type?: string): string {
  let v: any = c.value;
  if (v && typeof v === 'object' && 'result' in v) v = v.result;
  if (v && typeof v === 'object' && 'richText' in v) v = v.richText.map((t: any) => t.text).join('');
  if (v && typeof v === 'object' && 'text' in v) v = v.text; // hyperlink cells (emails, websites)
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'number') return type === 'date' && v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 86_400_000)).toISOString().slice(0, 10) : String(v);
  return String(v ?? '').trim();
}

/** A cell's plain value: number, boolean, Date, or text ('' when empty). Formulas give their result. */
function plain(c: ExcelJS.Cell): unknown {
  let v: any = c.value;
  if (v && typeof v === 'object' && 'result' in v) v = v.result;
  if (v && typeof v === 'object' && 'richText' in v) v = v.richText.map((t: any) => t.text).join('');
  if (v && typeof v === 'object' && 'text' in v) v = v.text;
  if (v && typeof v === 'object' && 'error' in v) v = '';
  return v ?? '';
}

/* ---------------- templates and reading (every import) ---------------- */

export interface SheetColumn { header: string; width?: number; required?: boolean; type?: 'date' }
export interface RowError { row: number; message: string }

/**
 * An import template: a "How to fill in" sheet and the data sheet with frozen, coloured headers (yellow = required),
 * optional example rows (shown in grey) and drop-down lists for chosen columns.
 */
export async function sheetTemplate(opts: { sheet: string; columns: SheetColumn[]; examples?: (string | number)[][]; examplesOnOwnSheet?: boolean; help: [string, string][]; lists?: Record<string, string[]> }) {
  const wb = new ExcelJS.Workbook();
  const how = wb.addWorksheet('How to fill in');
  const ws = wb.addWorksheet(opts.sheet);
  const head = ws.addRow(opts.columns.map((c) => c.header));
  head.font = { bold: true };
  opts.columns.forEach((c, i) => { ws.getColumn(i + 1).width = c.width ?? 18; head.getCell(i + 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.required ? 'FFFDE68A' : 'FFDBEAFE' } }; });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  const exWs = opts.examplesOnOwnSheet && opts.examples?.length ? wb.addWorksheet('Example') : ws;
  if (exWs !== ws) { exWs.addRow(opts.columns.map((c) => c.header)).font = { bold: true }; opts.columns.forEach((c, i) => { exWs.getColumn(i + 1).width = c.width ?? 18; }); }
  for (const ex of opts.examples ?? []) exWs.addRow(ex).font = { italic: true, color: { argb: 'FF64748B' } };
  for (const [header, values] of Object.entries(opts.lists ?? {})) {
    const col = opts.columns.findIndex((c) => c.header === header) + 1;
    if (col) for (let r = 2; r <= 1001; r++) ws.getCell(r, col).dataValidation = { type: 'list', allowBlank: true, formulae: [`"${values.join(',')}"`], showErrorMessage: true };
  }
  how.columns = [{ width: 22 }, { width: 100 }];
  for (const [a, b] of opts.help) { const r = how.addRow([a, b]); r.getCell(1).font = { bold: true }; r.getCell(2).alignment = { wrapText: true }; }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/**
 * Read the data sheet of an import: checks the required headers exist, skips empty rows, and gives each row a
 * `get(header)` (headers matched without case or a trailing "(…)"; date columns read as YYYY-MM-DD).
 */
export async function readSheet(buffer: Buffer, opts: { sheet: string; columns: SheetColumn[]; maxRows?: number }) {
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buffer as any); } catch { throw new HttpError(400, 'This isn’t an Excel (.xlsx) file that can be read.'); }
  const ws = wb.getWorksheet(opts.sheet) ?? wb.worksheets.find((w) => w.state !== 'hidden' && w.name !== 'How to fill in');
  if (!ws) throw new HttpError(400, `No ${opts.sheet} sheet found. Start from the template.`);
  const key = (h: string) => h.trim().toLowerCase().replace(/\s*\(.*\)$/, '');
  const header = new Map<string, number>();
  ws.getRow(1).eachCell((c, i) => header.set(key(String(c.text)), i));
  const missing = opts.columns.filter((c) => c.required && !header.has(key(c.header))).map((c) => c.header);
  if (missing.length) throw new HttpError(400, `Missing column(s): ${missing.join(', ')}. Start from the template.`);
  const types = new Map(opts.columns.map((c) => [key(c.header), c.type]));
  const rows: { row: number; get: (h: string) => string }[] = [];
  ws.eachRow((r, n) => {
    if (n === 1) return;
    const get = (h: string) => { const i = header.get(key(h)); return i ? cellValue(r.getCell(i), types.get(key(h))) : ''; };
    if (opts.columns.every((c) => !get(c.header))) return;
    rows.push({ row: n, get });
  });
  if (rows.length > (opts.maxRows ?? 2000)) throw new HttpError(400, `At most ${opts.maxRows ?? 2000} rows in one import.`);
  return rows;
}

/** A workbook from plain rows: [{ name, rows: [[header…], [cells…]] }] → .xlsx. */
export async function writeWorkbook(sheets: { name: string; rows: unknown[][]; widths?: number[] }[]) {
  const wb = new ExcelJS.Workbook();
  for (const s of sheets) {
    const ws = wb.addWorksheet(s.name.slice(0, 31));
    for (const r of s.rows) ws.addRow(r as any[]);
    s.widths?.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/* ---------------- files from outside (emails, uploads) ---------------- */

export type SheetFormat = 'xlsx' | 'xls' | 'ods' | 'csv';

/** What kind of spreadsheet a file is, from its first bytes (and name for CSV). */
export function sheetFormat(buf: Buffer, filename = ''): SheetFormat | null {
  if (buf.length >= 4 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0) return 'xls';
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b) {
    return buf.subarray(0, 120).toString('latin1').includes('application/vnd.oasis.opendocument.spreadsheet') || /\.ods$/i.test(filename) ? 'ods' : 'xlsx';
  }
  if (/\.(csv|txt)$/i.test(filename)) return 'csv';
  const head = buf.subarray(0, 2048).toString('utf8');
  return !head.includes('\u0000') && /[,;\t]/.test(head) ? 'csv' : null;
}

/** RFC 4180 CSV → rows of text (also reads ; or tab separated files). */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const first = src.split(/\r?\n/, 1)[0] ?? '';
  const sep = [',', ';', '\t'].map((s) => [s, first.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) { if (ch === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && src[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export interface ReadSheet { name: string; rows: unknown[][]; text: string[][] }

/**
 * Every visible sheet of a spreadsheet file as rows of plain values (`rows`) and of displayed text (`text`).
 * .xls / .ods are converted with LibreOffice first; without it they are refused with a clear message.
 */
export async function readWorkbook(buf: Buffer, opts: { filename?: string; maxRows?: number } = {}): Promise<ReadSheet[]> {
  const format = sheetFormat(buf, opts.filename);
  if (!format) throw new HttpError(400, 'This file is not a spreadsheet that can be read (.xlsx, .xls, .ods or .csv).');
  if (format === 'csv') {
    const rows = parseCsv(buf.toString('utf8')).slice(0, opts.maxRows ?? 20000);
    return [{ name: (opts.filename ?? 'Sheet1').replace(/\.[^.]+$/, '') || 'Sheet1', rows, text: rows }];
  }
  let xlsx = buf;
  if (format === 'xls' || format === 'ods') {
    const converted = await convert(buf, format, 'xlsx');
    if (!converted) throw new HttpError(400, `Old ${format === 'xls' ? 'Excel 97–2003 (.xls)' : 'OpenDocument (.ods)'} files can't be read here. Please save it as .xlsx and send it again.`, undefined, 'OLD_SPREADSHEET');
    xlsx = converted;
  }
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(xlsx as any); } catch { throw new HttpError(400, 'This spreadsheet could not be read. It may be damaged or password-protected.'); }
  const out: ReadSheet[] = [];
  for (const ws of wb.worksheets) {
    if (ws.state !== 'visible') continue;
    const rows: unknown[][] = [], text: string[][] = [];
    ws.eachRow({ includeEmpty: false }, (r) => {
      if (rows.length >= (opts.maxRows ?? 20000)) return;
      const vals: unknown[] = [], txt: string[] = [];
      for (let i = 1; i <= ws.actualColumnCount || i <= r.cellCount; i++) { const c = r.getCell(i); vals.push(plain(c)); txt.push(c.value == null ? '' : String(c.text ?? '').trim()); }
      while (vals.length && vals[vals.length - 1] === '' && txt[txt.length - 1] === '') { vals.pop(); txt.pop(); }
      if (txt.some((t) => t !== '')) { rows.push(vals); text.push(txt); }
    });
    out.push({ name: ws.name, rows, text });
  }
  return out;
}

/** Rows of a sheet as objects keyed by its first row (like a header row); empty cells are '' and dates ISO strings. */
export function rowsAsObjects(sheet: ReadSheet): Record<string, unknown>[] {
  const [head, ...body] = sheet.rows;
  if (!head) return [];
  const seen = new Map<string, number>();
  const keys = head.map((h, i) => {
    const base = String(h ?? '').trim() || `__EMPTY${i ? `_${i}` : ''}`;
    const n = seen.get(base) ?? 0; seen.set(base, n + 1);
    return n ? `${base}_${n}` : base;
  });
  return body.map((r) => Object.fromEntries(keys.map((k, i) => { const v = r[i]; return [k, v instanceof Date ? v.toISOString() : v ?? '']; })));
}

/** Every sheet as CSV text for reading (by people or AI) — values as shown, not formula-guarded like toCsv exports. */
export async function sheetsAsCsv(buf: Buffer, opts: { filename?: string } = {}) {
  const cell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return (await readWorkbook(buf, opts)).map((s) => ({ name: s.name, csv: s.text.map((r) => r.map(cell).join(',')).join('\n') }));
}
