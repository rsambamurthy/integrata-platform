/**
 * Plain-English validation messages for every product (zod 4). zod 4's own wording is more technical
 * ("Invalid input: expected string, received undefined"); these keep the wording products, tests and translations
 * already use ("Required", "String must contain at least 2 character(s)"…). A message given in a schema always wins.
 * Installed once when the kit is loaded (zod's global config); products must share the kit's zod (one copy).
 */
import { z } from 'zod';
const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'number' && Number.isNaN(v) ? 'nan' : typeof v);
const n = (v) => String(v);
export function plainMessage(iss) {
    switch (iss.code) {
        case 'invalid_type':
            return iss.input === undefined ? 'Required' : `Expected ${iss.expected}, received ${kind(iss.input)}`;
        case 'too_small':
            if (iss.origin === 'string')
                return iss.exact ? `String must contain exactly ${n(iss.minimum)} character(s)` : `String must contain at least ${n(iss.minimum)} character(s)`;
            if (iss.origin === 'array' || iss.origin === 'set')
                return iss.exact ? `Array must contain exactly ${n(iss.minimum)} element(s)` : `Array must contain at least ${n(iss.minimum)} element(s)`;
            if (iss.origin === 'number' || iss.origin === 'bigint')
                return `Number must be greater than ${iss.inclusive ? 'or equal to ' : ''}${n(iss.minimum)}`;
            if (iss.origin === 'date')
                return `Date must be on or after ${n(iss.minimum)}`;
            return undefined;
        case 'too_big':
            if (iss.origin === 'string')
                return iss.exact ? `String must contain exactly ${n(iss.maximum)} character(s)` : `String must contain at most ${n(iss.maximum)} character(s)`;
            if (iss.origin === 'array' || iss.origin === 'set')
                return iss.exact ? `Array must contain exactly ${n(iss.maximum)} element(s)` : `Array must contain at most ${n(iss.maximum)} element(s)`;
            if (iss.origin === 'number' || iss.origin === 'bigint')
                return `Number must be less than ${iss.inclusive ? 'or equal to ' : ''}${n(iss.maximum)}`;
            return undefined;
        case 'invalid_format':
            if (iss.format === 'regex')
                return 'Invalid';
            if (iss.format === 'email')
                return 'Invalid email';
            if (iss.format === 'url')
                return 'Invalid url';
            if (iss.format === 'datetime')
                return 'Invalid datetime';
            if (iss.format === 'uuid')
                return 'Invalid uuid';
            return `Invalid ${iss.format ?? 'value'}`;
        case 'invalid_value':
            return iss.values && iss.values.length > 1 ? `Invalid enum value. Expected ${iss.values.map((v) => `'${String(v)}'`).join(' | ')}, received '${String(iss.input)}'`
                : `Invalid literal value, expected ${JSON.stringify(iss.values?.[0])}`;
        case 'unrecognized_keys': return 'Unrecognized key(s) in object';
        case 'invalid_union': return 'Invalid input';
        case 'not_multiple_of': return 'Number must be a multiple of the step';
        default: return undefined;
    }
}
let installed = false;
/** Install the plain-English messages (done once by the kit's index; safe to call again). */
export function usePlainMessages() {
    if (installed)
        return;
    z.config({ customError: (iss) => plainMessage(iss) });
    installed = true;
}
