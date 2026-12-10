/**
 * File types every Integrata product may store, recognised from the file's first bytes (the browser-supplied type and the
 * file name can't be trusted). A product chooses which of them it accepts.
 */

export const PDF = 'application/pdf';
export const PNG = 'image/png';
export const JPEG = 'image/jpeg';
export const WEBP = 'image/webp';
export const HEIC = 'image/heic';
export const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const CSV = 'text/csv';

export type FileType = typeof PDF | typeof PNG | typeof JPEG | typeof WEBP | typeof HEIC | typeof DOCX | typeof XLSX | typeof CSV;

/** Extension, the word used in messages, and whether a browser can show it inline. Listed in the order messages name them. */
export const FILE_TYPES: Record<FileType, { ext: string; label: string; inline: boolean }> = {
  [DOCX]: { ext: '.docx', label: 'Word (.docx)', inline: false },
  [XLSX]: { ext: '.xlsx', label: 'Excel (.xlsx)', inline: false },
  [CSV]: { ext: '.csv', label: 'CSV', inline: false },
  [PDF]: { ext: '.pdf', label: 'PDF', inline: true },
  [PNG]: { ext: '.png', label: 'PNG', inline: true },
  [JPEG]: { ext: '.jpg', label: 'JPG', inline: true },
  [WEBP]: { ext: '.webp', label: 'WebP', inline: true },
  [HEIC]: { ext: '.heic', label: 'HEIC', inline: false },
};

/** What VendorGate has always accepted by default: PDF and photos of documents. */
export const DEFAULT_TYPES: FileType[] = [PDF, PNG, JPEG];

/** "Word (.docx), PDF, PNG or JPG" — the accepted types named in plain English, in a fixed order. */
export function typesInWords(types: readonly string[]) {
  const words = (Object.keys(FILE_TYPES) as FileType[]).filter((t) => types.includes(t)).map((t) => FILE_TYPES[t].label);
  return words.length <= 1 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`;
}

const isZip = (buf: Buffer) => buf.length >= 30 && buf.readUInt32LE(0) === 0x04034b50;
/** Office files with macros (vbaProject) are never accepted as .docx / .xlsx. */
const hasMacros = (s: string) => /vbaProject|vbaData/i.test(s);
const HEIC_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis']);

/**
 * The real type of a file from its first bytes, or null when it is none of the known types.
 * CSV has no signature, so it is only recognised when the caller passes a `.csv` file name and the bytes are plain UTF-8 text.
 */
export function sniffType(buf: Buffer, opts: { fileName?: string } = {}): FileType | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-') return PDF;
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return PNG;
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return JPEG;
  if (buf.length >= 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return WEBP;
  if (looksLikeHeic(buf)) return HEIC;
  if (isZip(buf)) {
    const s = buf.toString('latin1');
    if (hasMacros(s)) return null;
    if (s.includes('word/document.xml')) return DOCX;
    if (s.includes('xl/workbook.xml')) return XLSX;
    return null;
  }
  if (opts.fileName && /\.csv$/i.test(opts.fileName) && looksLikeText(buf)) return CSV;
  return null;
}

/** ISO base media file with an HEIF/HEIC brand: "ftyp" at byte 4, major brand heic/heix/…, or mif1/msf1 listing heic. */
function looksLikeHeic(buf: Buffer) {
  if (buf.length < 16 || buf.subarray(4, 8).toString('latin1') !== 'ftyp') return false;
  const major = buf.subarray(8, 12).toString('latin1');
  if (HEIC_BRANDS.has(major)) return true;
  if (major !== 'mif1' && major !== 'msf1') return false;
  const boxSize = Math.min(buf.readUInt32BE(0), buf.length, 256);
  for (let o = 16; o + 4 <= boxSize; o += 4) if (HEIC_BRANDS.has(buf.subarray(o, o + 4).toString('latin1'))) return true;
  return false;
}

/** Valid UTF-8 with no NUL bytes (checked over the first 64 KB). */
function looksLikeText(buf: Buffer) {
  const head = buf.subarray(0, 64 * 1024);
  if (head.includes(0)) return false;
  // A cut in the middle of a multi-byte character at the 64 KB edge is not an error.
  try { new TextDecoder('utf-8', { fatal: true }).decode(head.length < buf.length ? head.subarray(0, head.length - 4) : head); return true; } catch { return false; }
}

/** PDFs with JavaScript or auto-actions are a common malware carrier; no Integrata product needs either. */
export function pdfLooksActive(buf: Buffer) {
  const s = buf.toString('latin1');
  return /\/JavaScript|\/JS\s*[(<]|\/Launch|\/OpenAction\s*<<[^>]*\/JS/.test(s);
}

/**
 * A file name that is safe to store and show: no folder parts (either slash), no control characters, no leading dots,
 * at most 120 characters; other unusual characters become "_". With `unicode`, letters and digits of any language are kept
 * (Tamil, Arabic, Chinese file names); without it only ASCII letters and digits are (VendorGate's rule).
 */
export function cleanFileName(name: string, opts: { fallback?: string; unicode?: boolean } = {}) {
  const base = (name.split(/[\\/]/).pop() ?? '').replace(/[\u0000-\u001f\u007f]/g, '');
  const allowed = opts.unicode ? /[^\p{L}\p{M}\p{N}_.\- ()]/gu : /[^\w.\- ()]/g;
  const cleaned = base.replace(allowed, '_').replace(/^[.\s]+/, '').slice(0, 120).trim();
  return cleaned || opts.fallback || 'document';
}
