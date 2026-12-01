/**
 * OpenAPI 3.1 for a product's public API, generated from the same zod schemas the routes check (§4.2).
 * Publish it at /api/v1/openapi.json; a CI test compares it with the last released file to catch breaking changes.
 */
import { type ZodType } from 'zod';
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
export declare function openApi(o: {
    title: string;
    version: string;
    description?: string;
    keyPrefix: string;
    serverUrl?: string;
    routes: ApiRoute[];
}): {
    security: {
        apiKey: never[];
    }[];
    components: {
        securitySchemes: {
            apiKey: {
                type: string;
                scheme: string;
                description: string;
            };
        };
        responses: {
            Error: {
                description: string;
                content: {
                    'application/json': {
                        schema: {
                            type: string;
                            required: string[];
                            properties: {
                                error: {
                                    type: string;
                                    description: string;
                                };
                                code: {
                                    type: string;
                                    description: string;
                                };
                                details: {
                                    type: string;
                                    maxItems: number;
                                    items: {};
                                };
                            };
                        };
                    };
                };
            };
        };
    };
    paths: Record<string, Record<string, unknown>>;
    servers?: {
        url: string;
    }[] | undefined;
    openapi: string;
    info: {
        description?: string | undefined;
        title: string;
        version: string;
    };
};
/** Breaking changes between two OpenAPI files: a removed path or method, or a new required field or parameter. */
export declare function breakingChanges(before: ReturnType<typeof openApi>, after: ReturnType<typeof openApi>): string[];
export {};
