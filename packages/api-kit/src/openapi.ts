/**
 * OpenAPI 3.1 for a product's public API, generated from the same zod schemas the routes check (§4.2).
 * Publish it at /api/v1/openapi.json; a CI test compares it with the last released file to catch breaking changes.
 */
import { z, type ZodType } from 'zod';
type ZodTypeAny = ZodType;

export interface ApiRoute {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  /** Express style: /purchase-orders/:poNumber */
  path: string;
  summary: string;
  description?: string;
  tags?: string[];
  query?: ZodTypeAny;
  body?: ZodTypeAny;
  response?: ZodTypeAny;
  /** Extra answers besides 200 and the standard errors, e.g. { 201: 'Created' }. */
  statuses?: Record<number, string>;
  idempotent?: boolean;
}

/** What a caller sends (input): defaults are optional, coerced values take their input type. OpenAPI 3.0 style (`nullable`). */
const schemaOf = (s: ZodTypeAny) => { const { $schema: _s, ...rest } = z.toJSONSchema(s, { target: 'openapi-3.0', io: 'input', unrepresentable: 'any', reused: 'inline' }) as Record<string, unknown>; return rest; };

const ERROR = { type: 'object', required: ['error'], properties: { error: { type: 'string', description: 'A plain sentence' }, code: { type: 'string', description: 'MACHINE_CODE' }, details: { type: 'array', maxItems: 20, items: {} } } };

export function openApi(o: { title: string; version: string; description?: string; keyPrefix: string; serverUrl?: string; routes: ApiRoute[] }) {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const r of o.routes) {
    const p = r.path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    const params: unknown[] = [...r.path.matchAll(/:([A-Za-z0-9_]+)/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
    if (r.query) {
      const q = schemaOf(r.query) as { properties?: Record<string, unknown>; required?: string[] };
      for (const [name, schema] of Object.entries(q.properties ?? {})) params.push({ name, in: 'query', required: (q.required ?? []).includes(name), schema });
    }
    if (r.idempotent) params.push({ name: 'Idempotency-Key', in: 'header', required: false, schema: { type: 'string' }, description: 'Same key within 24 hours returns the first answer' });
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
export function breakingChanges(before: ReturnType<typeof openApi>, after: ReturnType<typeof openApi>): string[] {
  const out: string[] = [];
  for (const [p, ops] of Object.entries(before.paths)) {
    for (const [m, op] of Object.entries(ops as Record<string, any>)) {
      const now = (after.paths[p] as Record<string, any> | undefined)?.[m];
      if (!now) { out.push(`${m.toUpperCase()} ${p} was removed`); continue; }
      const req = (x: any) => new Set<string>((x?.parameters ?? []).filter((q: any) => q.required).map((q: any) => `${q.in}:${q.name}`));
      for (const q of req(now)) if (!req(op).has(q)) out.push(`${m.toUpperCase()} ${p} now requires ${q}`);
      const body = (x: any) => new Set<string>(x?.requestBody?.content?.['application/json']?.schema?.required ?? []);
      for (const f of body(now)) if (!body(op).has(f)) out.push(`${m.toUpperCase()} ${p} body now requires ${f}`);
    }
  }
  return out;
}
