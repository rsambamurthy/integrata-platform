/**
 * The data inside events that one Integrata product sends and another reads (§4.4). One zod schema per event, shared by
 * the sender (VendorGate builds it; its tests check it) and the receiver (Quayly validates with it). Change only by adding
 * optional fields; anything else is a new event name.
 */
import { z } from 'zod';
/** purchase_order.issued / purchase_order.revised (VendorGate → e.g. the C&F agent's Quayly). */
export declare const PurchaseOrderData: z.ZodObject<{
    poNumber: z.ZodString;
    erpId: z.ZodString;
    revision: z.ZodNumber;
    status: z.ZodString;
    acceptance: z.ZodOptional<z.ZodString>;
    poDate: z.ZodNullable<z.ZodString>;
    currency: z.ZodString;
    total: z.ZodNullable<z.ZodObject<{
        amount: z.ZodString;
        currency: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        amount: string;
        currency: string;
    }, {
        amount: string;
        currency: string;
    }>>;
    incoterms: z.ZodNullable<z.ZodString>;
    paymentTerms: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    buyer: z.ZodObject<{
        entity: z.ZodNullable<z.ZodObject<{
            code: z.ZodString;
            name: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            code: string;
            name: string;
        }, {
            code: string;
            name: string;
        }>>;
        name: z.ZodNullable<z.ZodString>;
        email: z.ZodNullable<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string | null;
        entity: {
            code: string;
            name: string;
        } | null;
        email: string | null;
    }, {
        name: string | null;
        entity: {
            code: string;
            name: string;
        } | null;
        email: string | null;
    }>;
    supplier: z.ZodObject<{
        code: z.ZodString;
        name: z.ZodNullable<z.ZodString>;
        country: z.ZodNullable<z.ZodString>;
        city: z.ZodNullable<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        code: string;
        name: string | null;
        country: string | null;
        city: string | null;
    }, {
        code: string;
        name: string | null;
        country: string | null;
        city: string | null;
    }>;
    lines: z.ZodArray<z.ZodObject<{
        lineNo: z.ZodNumber;
        itemCode: z.ZodNullable<z.ZodString>;
        description: z.ZodString;
        quantity: z.ZodNullable<z.ZodNumber>;
        uom: z.ZodNullable<z.ZodString>;
        hsn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        needByDate: z.ZodNullable<z.ZodString>;
        promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        shipTo: z.ZodNullable<z.ZodObject<{
            code: z.ZodString;
            name: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            code: string;
            name: string;
        }, {
            code: string;
            name: string;
        }>>;
    }, "strip", z.ZodTypeAny, {
        lineNo: number;
        itemCode: string | null;
        description: string;
        quantity: number | null;
        uom: string | null;
        needByDate: string | null;
        shipTo: {
            code: string;
            name: string;
        } | null;
        hsn?: string | null | undefined;
        promisedDate?: string | null | undefined;
    }, {
        lineNo: number;
        itemCode: string | null;
        description: string;
        quantity: number | null;
        uom: string | null;
        needByDate: string | null;
        shipTo: {
            code: string;
            name: string;
        } | null;
        hsn?: string | null | undefined;
        promisedDate?: string | null | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    currency: string;
    status: string;
    poNumber: string;
    erpId: string;
    revision: number;
    poDate: string | null;
    total: {
        amount: string;
        currency: string;
    } | null;
    incoterms: string | null;
    buyer: {
        name: string | null;
        entity: {
            code: string;
            name: string;
        } | null;
        email: string | null;
    };
    supplier: {
        code: string;
        name: string | null;
        country: string | null;
        city: string | null;
    };
    lines: {
        lineNo: number;
        itemCode: string | null;
        description: string;
        quantity: number | null;
        uom: string | null;
        needByDate: string | null;
        shipTo: {
            code: string;
            name: string;
        } | null;
        hsn?: string | null | undefined;
        promisedDate?: string | null | undefined;
    }[];
    acceptance?: string | undefined;
    paymentTerms?: string | null | undefined;
}, {
    currency: string;
    status: string;
    poNumber: string;
    erpId: string;
    revision: number;
    poDate: string | null;
    total: {
        amount: string;
        currency: string;
    } | null;
    incoterms: string | null;
    buyer: {
        name: string | null;
        entity: {
            code: string;
            name: string;
        } | null;
        email: string | null;
    };
    supplier: {
        code: string;
        name: string | null;
        country: string | null;
        city: string | null;
    };
    lines: {
        lineNo: number;
        itemCode: string | null;
        description: string;
        quantity: number | null;
        uom: string | null;
        needByDate: string | null;
        shipTo: {
            code: string;
            name: string;
        } | null;
        hsn?: string | null | undefined;
        promisedDate?: string | null | undefined;
    }[];
    acceptance?: string | undefined;
    paymentTerms?: string | null | undefined;
}>;
export type PurchaseOrderData = z.infer<typeof PurchaseOrderData>;
/** shipment.created / shipment.cancelled: the supplier's shipment notice (ASN) against a purchase order. */
export declare const ShipmentData: z.ZodObject<{
    shipment: z.ZodObject<{
        number: z.ZodString;
        supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        status: z.ZodString;
        shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        poErpId: z.ZodString;
        poNumber: z.ZodString;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        number: z.ZodString;
        supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        status: z.ZodString;
        shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        poErpId: z.ZodString;
        poNumber: z.ZodString;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        number: z.ZodString;
        supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        status: z.ZodString;
        shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        poErpId: z.ZodString;
        poNumber: z.ZodString;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">>;
}, "strip", z.ZodTypeAny, {
    shipment: {
        number: string;
        status: string;
        poNumber: string;
        lines: z.objectOutputType<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, z.ZodTypeAny, "passthrough">[];
        poErpId: string;
        supplierRef?: string | null | undefined;
        shipDate?: string | null | undefined;
        expectedDate?: string | null | undefined;
        carrier?: string | null | undefined;
        trackingNo?: string | null | undefined;
        packages?: number | null | undefined;
        cancelReason?: string | null | undefined;
    } & {
        [k: string]: unknown;
    };
}, {
    shipment: {
        number: string;
        status: string;
        poNumber: string;
        lines: z.objectInputType<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            description: z.ZodOptional<z.ZodString>;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            quantity: z.ZodNullable<z.ZodNumber>;
        }, z.ZodTypeAny, "passthrough">[];
        poErpId: string;
        supplierRef?: string | null | undefined;
        shipDate?: string | null | undefined;
        expectedDate?: string | null | undefined;
        carrier?: string | null | undefined;
        trackingNo?: string | null | undefined;
        packages?: number | null | undefined;
        cancelReason?: string | null | undefined;
    } & {
        [k: string]: unknown;
    };
}>;
export type ShipmentData = z.infer<typeof ShipmentData>;
/** purchase_order.accepted: the supplier accepted (all or some lines). */
export declare const PurchaseOrderAcceptedData: z.ZodObject<{
    purchaseOrder: z.ZodObject<{
        erpId: z.ZodString;
        poNumber: z.ZodString;
        revision: z.ZodNumber;
        acceptedBy: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        auto: z.ZodOptional<z.ZodBoolean>;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        erpId: z.ZodString;
        poNumber: z.ZodString;
        revision: z.ZodNumber;
        acceptedBy: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        auto: z.ZodOptional<z.ZodBoolean>;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        erpId: z.ZodString;
        poNumber: z.ZodString;
        revision: z.ZodNumber;
        acceptedBy: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        auto: z.ZodOptional<z.ZodBoolean>;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.ZodTypeAny, "passthrough">>, "many">;
    }, z.ZodTypeAny, "passthrough">>;
}, "strip", z.ZodTypeAny, {
    purchaseOrder: {
        poNumber: string;
        erpId: string;
        revision: number;
        lines: z.objectOutputType<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.ZodTypeAny, "passthrough">[];
        acceptedBy?: string | null | undefined;
        auto?: boolean | undefined;
    } & {
        [k: string]: unknown;
    };
}, {
    purchaseOrder: {
        poNumber: string;
        erpId: string;
        revision: number;
        lines: z.objectInputType<{
            lineNo: z.ZodNumber;
            acceptance: z.ZodString;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.ZodTypeAny, "passthrough">[];
        acceptedBy?: string | null | undefined;
        auto?: boolean | undefined;
    } & {
        [k: string]: unknown;
    };
}>;
export declare const EVENT_DATA: {
    readonly 'purchase_order.issued': z.ZodObject<{
        poNumber: z.ZodString;
        erpId: z.ZodString;
        revision: z.ZodNumber;
        status: z.ZodString;
        acceptance: z.ZodOptional<z.ZodString>;
        poDate: z.ZodNullable<z.ZodString>;
        currency: z.ZodString;
        total: z.ZodNullable<z.ZodObject<{
            amount: z.ZodString;
            currency: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            amount: string;
            currency: string;
        }, {
            amount: string;
            currency: string;
        }>>;
        incoterms: z.ZodNullable<z.ZodString>;
        paymentTerms: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        buyer: z.ZodObject<{
            entity: z.ZodNullable<z.ZodObject<{
                code: z.ZodString;
                name: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                code: string;
                name: string;
            }, {
                code: string;
                name: string;
            }>>;
            name: z.ZodNullable<z.ZodString>;
            email: z.ZodNullable<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string | null;
            entity: {
                code: string;
                name: string;
            } | null;
            email: string | null;
        }, {
            name: string | null;
            entity: {
                code: string;
                name: string;
            } | null;
            email: string | null;
        }>;
        supplier: z.ZodObject<{
            code: z.ZodString;
            name: z.ZodNullable<z.ZodString>;
            country: z.ZodNullable<z.ZodString>;
            city: z.ZodNullable<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            code: string;
            name: string | null;
            country: string | null;
            city: string | null;
        }, {
            code: string;
            name: string | null;
            country: string | null;
            city: string | null;
        }>;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodNullable<z.ZodString>;
            description: z.ZodString;
            quantity: z.ZodNullable<z.ZodNumber>;
            uom: z.ZodNullable<z.ZodString>;
            hsn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            needByDate: z.ZodNullable<z.ZodString>;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            shipTo: z.ZodNullable<z.ZodObject<{
                code: z.ZodString;
                name: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                code: string;
                name: string;
            }, {
                code: string;
                name: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            lineNo: number;
            itemCode: string | null;
            description: string;
            quantity: number | null;
            uom: string | null;
            needByDate: string | null;
            shipTo: {
                code: string;
                name: string;
            } | null;
            hsn?: string | null | undefined;
            promisedDate?: string | null | undefined;
        }, {
            lineNo: number;
            itemCode: string | null;
            description: string;
            quantity: number | null;
            uom: string | null;
            needByDate: string | null;
            shipTo: {
                code: string;
                name: string;
            } | null;
            hsn?: string | null | undefined;
            promisedDate?: string | null | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        currency: string;
        status: string;
        poNumber: string;
        erpId: string;
        revision: number;
        poDate: string | null;
        total: {
            amount: string;
            currency: string;
        } | null;
        incoterms: string | null;
        buyer: {
            name: string | null;
            entity: {
                code: string;
                name: string;
            } | null;
            email: string | null;
        };
        supplier: {
            code: string;
            name: string | null;
            country: string | null;
            city: string | null;
        };
        lines: {
            lineNo: number;
            itemCode: string | null;
            description: string;
            quantity: number | null;
            uom: string | null;
            needByDate: string | null;
            shipTo: {
                code: string;
                name: string;
            } | null;
            hsn?: string | null | undefined;
            promisedDate?: string | null | undefined;
        }[];
        acceptance?: string | undefined;
        paymentTerms?: string | null | undefined;
    }, {
        currency: string;
        status: string;
        poNumber: string;
        erpId: string;
        revision: number;
        poDate: string | null;
        total: {
            amount: string;
            currency: string;
        } | null;
        incoterms: string | null;
        buyer: {
            name: string | null;
            entity: {
                code: string;
                name: string;
            } | null;
            email: string | null;
        };
        supplier: {
            code: string;
            name: string | null;
            country: string | null;
            city: string | null;
        };
        lines: {
            lineNo: number;
            itemCode: string | null;
            description: string;
            quantity: number | null;
            uom: string | null;
            needByDate: string | null;
            shipTo: {
                code: string;
                name: string;
            } | null;
            hsn?: string | null | undefined;
            promisedDate?: string | null | undefined;
        }[];
        acceptance?: string | undefined;
        paymentTerms?: string | null | undefined;
    }>;
    readonly 'purchase_order.revised': z.ZodObject<{
        poNumber: z.ZodString;
        erpId: z.ZodString;
        revision: z.ZodNumber;
        status: z.ZodString;
        acceptance: z.ZodOptional<z.ZodString>;
        poDate: z.ZodNullable<z.ZodString>;
        currency: z.ZodString;
        total: z.ZodNullable<z.ZodObject<{
            amount: z.ZodString;
            currency: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            amount: string;
            currency: string;
        }, {
            amount: string;
            currency: string;
        }>>;
        incoterms: z.ZodNullable<z.ZodString>;
        paymentTerms: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        buyer: z.ZodObject<{
            entity: z.ZodNullable<z.ZodObject<{
                code: z.ZodString;
                name: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                code: string;
                name: string;
            }, {
                code: string;
                name: string;
            }>>;
            name: z.ZodNullable<z.ZodString>;
            email: z.ZodNullable<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string | null;
            entity: {
                code: string;
                name: string;
            } | null;
            email: string | null;
        }, {
            name: string | null;
            entity: {
                code: string;
                name: string;
            } | null;
            email: string | null;
        }>;
        supplier: z.ZodObject<{
            code: z.ZodString;
            name: z.ZodNullable<z.ZodString>;
            country: z.ZodNullable<z.ZodString>;
            city: z.ZodNullable<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            code: string;
            name: string | null;
            country: string | null;
            city: string | null;
        }, {
            code: string;
            name: string | null;
            country: string | null;
            city: string | null;
        }>;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            itemCode: z.ZodNullable<z.ZodString>;
            description: z.ZodString;
            quantity: z.ZodNullable<z.ZodNumber>;
            uom: z.ZodNullable<z.ZodString>;
            hsn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            needByDate: z.ZodNullable<z.ZodString>;
            promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            shipTo: z.ZodNullable<z.ZodObject<{
                code: z.ZodString;
                name: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                code: string;
                name: string;
            }, {
                code: string;
                name: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            lineNo: number;
            itemCode: string | null;
            description: string;
            quantity: number | null;
            uom: string | null;
            needByDate: string | null;
            shipTo: {
                code: string;
                name: string;
            } | null;
            hsn?: string | null | undefined;
            promisedDate?: string | null | undefined;
        }, {
            lineNo: number;
            itemCode: string | null;
            description: string;
            quantity: number | null;
            uom: string | null;
            needByDate: string | null;
            shipTo: {
                code: string;
                name: string;
            } | null;
            hsn?: string | null | undefined;
            promisedDate?: string | null | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        currency: string;
        status: string;
        poNumber: string;
        erpId: string;
        revision: number;
        poDate: string | null;
        total: {
            amount: string;
            currency: string;
        } | null;
        incoterms: string | null;
        buyer: {
            name: string | null;
            entity: {
                code: string;
                name: string;
            } | null;
            email: string | null;
        };
        supplier: {
            code: string;
            name: string | null;
            country: string | null;
            city: string | null;
        };
        lines: {
            lineNo: number;
            itemCode: string | null;
            description: string;
            quantity: number | null;
            uom: string | null;
            needByDate: string | null;
            shipTo: {
                code: string;
                name: string;
            } | null;
            hsn?: string | null | undefined;
            promisedDate?: string | null | undefined;
        }[];
        acceptance?: string | undefined;
        paymentTerms?: string | null | undefined;
    }, {
        currency: string;
        status: string;
        poNumber: string;
        erpId: string;
        revision: number;
        poDate: string | null;
        total: {
            amount: string;
            currency: string;
        } | null;
        incoterms: string | null;
        buyer: {
            name: string | null;
            entity: {
                code: string;
                name: string;
            } | null;
            email: string | null;
        };
        supplier: {
            code: string;
            name: string | null;
            country: string | null;
            city: string | null;
        };
        lines: {
            lineNo: number;
            itemCode: string | null;
            description: string;
            quantity: number | null;
            uom: string | null;
            needByDate: string | null;
            shipTo: {
                code: string;
                name: string;
            } | null;
            hsn?: string | null | undefined;
            promisedDate?: string | null | undefined;
        }[];
        acceptance?: string | undefined;
        paymentTerms?: string | null | undefined;
    }>;
    readonly 'purchase_order.accepted': z.ZodObject<{
        purchaseOrder: z.ZodObject<{
            erpId: z.ZodString;
            poNumber: z.ZodString;
            revision: z.ZodNumber;
            acceptedBy: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            auto: z.ZodOptional<z.ZodBoolean>;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            erpId: z.ZodString;
            poNumber: z.ZodString;
            revision: z.ZodNumber;
            acceptedBy: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            auto: z.ZodOptional<z.ZodBoolean>;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            erpId: z.ZodString;
            poNumber: z.ZodString;
            revision: z.ZodNumber;
            acceptedBy: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            auto: z.ZodOptional<z.ZodBoolean>;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, z.ZodTypeAny, "passthrough">>;
    }, "strip", z.ZodTypeAny, {
        purchaseOrder: {
            poNumber: string;
            erpId: string;
            revision: number;
            lines: z.objectOutputType<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.ZodTypeAny, "passthrough">[];
            acceptedBy?: string | null | undefined;
            auto?: boolean | undefined;
        } & {
            [k: string]: unknown;
        };
    }, {
        purchaseOrder: {
            poNumber: string;
            erpId: string;
            revision: number;
            lines: z.objectInputType<{
                lineNo: z.ZodNumber;
                acceptance: z.ZodString;
                promisedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.ZodTypeAny, "passthrough">[];
            acceptedBy?: string | null | undefined;
            auto?: boolean | undefined;
        } & {
            [k: string]: unknown;
        };
    }>;
    readonly 'shipment.created': z.ZodObject<{
        shipment: z.ZodObject<{
            number: z.ZodString;
            supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            status: z.ZodString;
            shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            poErpId: z.ZodString;
            poNumber: z.ZodString;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            number: z.ZodString;
            supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            status: z.ZodString;
            shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            poErpId: z.ZodString;
            poNumber: z.ZodString;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            number: z.ZodString;
            supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            status: z.ZodString;
            shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            poErpId: z.ZodString;
            poNumber: z.ZodString;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, z.ZodTypeAny, "passthrough">>;
    }, "strip", z.ZodTypeAny, {
        shipment: {
            number: string;
            status: string;
            poNumber: string;
            lines: z.objectOutputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">[];
            poErpId: string;
            supplierRef?: string | null | undefined;
            shipDate?: string | null | undefined;
            expectedDate?: string | null | undefined;
            carrier?: string | null | undefined;
            trackingNo?: string | null | undefined;
            packages?: number | null | undefined;
            cancelReason?: string | null | undefined;
        } & {
            [k: string]: unknown;
        };
    }, {
        shipment: {
            number: string;
            status: string;
            poNumber: string;
            lines: z.objectInputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">[];
            poErpId: string;
            supplierRef?: string | null | undefined;
            shipDate?: string | null | undefined;
            expectedDate?: string | null | undefined;
            carrier?: string | null | undefined;
            trackingNo?: string | null | undefined;
            packages?: number | null | undefined;
            cancelReason?: string | null | undefined;
        } & {
            [k: string]: unknown;
        };
    }>;
    readonly 'shipment.cancelled': z.ZodObject<{
        shipment: z.ZodObject<{
            number: z.ZodString;
            supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            status: z.ZodString;
            shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            poErpId: z.ZodString;
            poNumber: z.ZodString;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
            number: z.ZodString;
            supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            status: z.ZodString;
            shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            poErpId: z.ZodString;
            poNumber: z.ZodString;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
            number: z.ZodString;
            supplierRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            status: z.ZodString;
            shipDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            expectedDate: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            carrier: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            trackingNo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            packages: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            poErpId: z.ZodString;
            poNumber: z.ZodString;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">>, "many">;
        }, z.ZodTypeAny, "passthrough">>;
    }, "strip", z.ZodTypeAny, {
        shipment: {
            number: string;
            status: string;
            poNumber: string;
            lines: z.objectOutputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">[];
            poErpId: string;
            supplierRef?: string | null | undefined;
            shipDate?: string | null | undefined;
            expectedDate?: string | null | undefined;
            carrier?: string | null | undefined;
            trackingNo?: string | null | undefined;
            packages?: number | null | undefined;
            cancelReason?: string | null | undefined;
        } & {
            [k: string]: unknown;
        };
    }, {
        shipment: {
            number: string;
            status: string;
            poNumber: string;
            lines: z.objectInputType<{
                lineNo: z.ZodNumber;
                itemCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                description: z.ZodOptional<z.ZodString>;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                quantity: z.ZodNullable<z.ZodNumber>;
            }, z.ZodTypeAny, "passthrough">[];
            poErpId: string;
            supplierRef?: string | null | undefined;
            shipDate?: string | null | undefined;
            expectedDate?: string | null | undefined;
            carrier?: string | null | undefined;
            trackingNo?: string | null | undefined;
            packages?: number | null | undefined;
            cancelReason?: string | null | undefined;
        } & {
            [k: string]: unknown;
        };
    }>;
};
