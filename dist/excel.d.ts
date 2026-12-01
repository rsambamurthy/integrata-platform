/**
 * Spreadsheets in and out, with exceljs only (Integrata Standard §3.1 — the npm `xlsx` package is banned).
 * Old formats (.xls, .ods) are converted to .xlsx with LibreOffice first when it is installed (office.ts).
 * Templates and readSheet() are VendorGate's; readWorkbook() and friends read files that arrive from outside.
 */
import ExcelJS from 'exceljs';
/** Spreadsheet column letters: 1 → A, 27 → AA. */
export declare const colName: (n: number) => string;
/** A cell as text: dates as YYYY-MM-DD, numbers without Excel's formatting, formulas by their result. */
export declare function cellValue(c: ExcelJS.Cell, type?: string): string;
export interface SheetColumn {
    header: string;
    width?: number;
    required?: boolean;
    type?: 'date';
}
export interface RowError {
    row: number;
    message: string;
}
/**
 * An import template: a "How to fill in" sheet and the data sheet with frozen, coloured headers (yellow = required),
 * optional example rows (shown in grey) and drop-down lists for chosen columns.
 */
export declare function sheetTemplate(opts: {
    sheet: string;
    columns: SheetColumn[];
    examples?: (string | number)[][];
    examplesOnOwnSheet?: boolean;
    help: [string, string][];
    lists?: Record<string, string[]>;
}): Promise<Buffer<ExcelJS.Buffer>>;
/**
 * Read the data sheet of an import: checks the required headers exist, skips empty rows, and gives each row a
 * `get(header)` (headers matched without case or a trailing "(…)"; date columns read as YYYY-MM-DD).
 */
export declare function readSheet(buffer: Buffer, opts: {
    sheet: string;
    columns: SheetColumn[];
    maxRows?: number;
}): Promise<{
    row: number;
    get: (h: string) => string;
}[]>;
/** A workbook from plain rows: [{ name, rows: [[header…], [cells…]] }] → .xlsx. */
export declare function writeWorkbook(sheets: {
    name: string;
    rows: unknown[][];
    widths?: number[];
}[]): Promise<Buffer<ExcelJS.Buffer>>;
export type SheetFormat = 'xlsx' | 'xls' | 'ods' | 'csv';
/** What kind of spreadsheet a file is, from its first bytes (and name for CSV). */
export declare function sheetFormat(buf: Buffer, filename?: string): SheetFormat | null;
/** RFC 4180 CSV → rows of text (also reads ; or tab separated files). */
export declare function parseCsv(text: string): string[][];
export interface ReadSheet {
    name: string;
    rows: unknown[][];
    text: string[][];
}
/**
 * Every visible sheet of a spreadsheet file as rows of plain values (`rows`) and of displayed text (`text`).
 * .xls / .ods are converted with LibreOffice first; without it they are refused with a clear message.
 */
export declare function readWorkbook(buf: Buffer, opts?: {
    filename?: string;
    maxRows?: number;
}): Promise<ReadSheet[]>;
/** Rows of a sheet as objects keyed by its first row (like a header row); empty cells are '' and dates ISO strings. */
export declare function rowsAsObjects(sheet: ReadSheet): Record<string, unknown>[];
/** Every sheet as CSV text for reading (by people or AI) — values as shown, not formula-guarded like toCsv exports. */
export declare function sheetsAsCsv(buf: Buffer, opts?: {
    filename?: string;
}): Promise<{
    name: string;
    csv: string;
}[]>;
