/**
 * OpenAPI 3.1 for a product's public API, generated from the same zod schemas the routes check (§4.2).
 * Publish it at /api/v1/openapi.json; a CI test compares it with the last released file to catch breaking changes.
 */
import { z } from 'zod';
/** What a caller sends (input): defaults are optional, coerced values take their input type. OpenAPI 3.0 style (`nullable`). */
const schemaOf = (s) => { const { $schema: _s, ...rest } = z.toJSONSchema(s, { target: 'openapi-3.0', io: 'input', unrepresentable: 'any', reused: 'inline' }); return rest; };
const ERROR = { type: 'object', required: ['error'], properties: { error: { type: 'string', description: 'A plain sentence' }, code: { type: 'string', description: 'MACHINE_CODE' }, details: { type: 'array', maxItems: 20, items: {} } } };
export function openApi(o) {
    const paths = {};
    for (const r of o.routes) {
        const p = r.path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
        const params = [...r.path.matchAll(/:([A-Za-z0-9_]+)/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
        if (r.query) {
            const q = schemaOf(r.query);
            for (const [name, schema] of Object.entries(q.properties ?? {}))
                params.push({ name, in: 'query', required: (q.required ?? []).includes(name), schema });
        }
        if (r.idempotent)
            params.push({ name: 'Idempotency-Key', in: 'header', required: false, schema: { type: 'string' }, description: 'Same key within 24 hours returns the first answer' });
        const errors = Object.fromEntries([400, 401, 403, 404, 422, 429].map((s) => [String(s), { $ref: '#/components/responses/Error' }]));
        (paths[p] ??= {})[r.method] = {
            summary: r.summary, ...(r.description ? { description: r.description } : {}), ...(r.tags ? { tags: r.tags } : {}),
            ...(params.length ? { parameters: params } : {}),
            ...(r.body ? { requestBody: { required: true, content: { 'application/json': { schema: schemaOf(r.body) } } } } : {}),
            responses: {
                200: { description: 'OK', ...(r.response ? { content: { 'application/json': { schema: schemaOf(r.response) } } } : {}) },
                ...Object.fromEntries(Object.entries(r.statuses ?? {}).map(([s, d]) => [s, { description: d }])),
                ...errors,
            },
        };
    }
    return {
        openapi: '3.1.0',
        info: { title: o.title, version: o.version, ...(o.description ? { description: o.description } : {}) },
        ...(o.serverUrl ? { servers: [{ url: o.serverUrl }] } : {}),
        security: [{ apiKey: [] }],
        components: {
            securitySchemes: { apiKey: { type: 'http', scheme: 'bearer', description: `Workspace API key: Authorization: Bearer ${o.keyPrefix}_…` } },
            responses: { Error: { description: 'Error', content: { 'application/json': { schema: ERROR } } } },
        },
        paths,
    };
}
/** Breaking changes between two OpenAPI files: a removed path or method, or a new required field or parameter. */
export function breakingChanges(before, after) {
    const out = [];
    for (const [p, ops] of Object.entries(before.paths)) {
        for (const [m, op] of Object.entries(ops)) {
            const now = after.paths[p]?.[m];
            if (!now) {
                out.push(`${m.toUpperCase()} ${p} was removed`);
                continue;
            }
            const req = (x) => new Set((x?.parameters ?? []).filter((q) => q.required).map((q) => `${q.in}:${q.name}`));
            for (const q of req(now))
                if (!req(op).has(q))
                    out.push(`${m.toUpperCase()} ${p} now requires ${q}`);
            const body = (x) => new Set(x?.requestBody?.content?.['application/json']?.schema?.required ?? []);
            for (const f of body(now))
                if (!body(op).has(f))
                    out.push(`${m.toUpperCase()} ${p} body now requires ${f}`);
        }
    }
    return out;
}
