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
/** Freight mode, the same codes as Quayly: sea full container, sea part load, air. */
export declare const FREIGHT_MODES: readonly ["FCL", "LCL", "AIR"];
/** A file carried inside an event (PDF or image), at most about 4.5 MB. Receivers check the type again before storing it. */
export declare const FileData: z.ZodObject<{
    fileName: z.ZodString;
    contentType: z.ZodEnum<["application/pdf", "image/png", "image/jpeg"]>;
    base64: z.ZodString;
}, "strip", z.ZodTypeAny, {
    fileName: string;
    contentType: "application/pdf" | "image/png" | "image/jpeg";
    base64: string;
}, {
    fileName: string;
    contentType: "application/pdf" | "image/png" | "image/jpeg";
    base64: string;
}>;
export type FileData = z.infer<typeof FileData>;
/** readiness_notice.submitted / readiness_notice.cancelled (VendorGate → Quayly): the supplier says the goods are ready. */
export declare const ReadinessNoticeData: z.ZodObject<{
    readinessNotice: z.ZodObject<{
        number: z.ZodString;
        status: z.ZodEnum<["SUBMITTED", "CANCELLED"]>;
        poErpId: z.ZodString;
        poNumber: z.ZodString;
        revision: z.ZodOptional<z.ZodNumber>;
        supplier: z.ZodObject<{
            code: z.ZodString;
            name: z.ZodNullable<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            code: string;
            name: string | null;
        }, {
            code: string;
            name: string | null;
        }>;
        readyDate: z.ZodString;
        pickup: z.ZodNullable<z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        }, {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        }>>;
        contact: z.ZodNullable<z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        } & {
            phone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string | null;
            email?: string | null | undefined;
            phone?: string | null | undefined;
        }, {
            name: string | null;
            email?: string | null | undefined;
            phone?: string | null | undefined;
        }>>;
        packages: z.ZodNullable<z.ZodNumber>;
        packageType: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        grossWeightKg: z.ZodNullable<z.ZodNumber>;
        volumeCbm: z.ZodNullable<z.ZodNumber>;
        dangerousGoods: z.ZodOptional<z.ZodBoolean>;
        notes: z.ZodNullable<z.ZodString>;
        lines: z.ZodArray<z.ZodObject<{
            lineNo: z.ZodNumber;
            quantity: z.ZodNumber;
            uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            lineNo: number;
            quantity: number;
            uom?: string | null | undefined;
        }, {
            lineNo: number;
            quantity: number;
            uom?: string | null | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        number: string;
        status: "SUBMITTED" | "CANCELLED";
        poNumber: string;
        supplier: {
            code: string;
            name: string | null;
        };
        lines: {
            lineNo: number;
            quantity: number;
            uom?: string | null | undefined;
        }[];
        packages: number | null;
        poErpId: string;
        readyDate: string;
        pickup: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        } | null;
        contact: {
            name: string | null;
            email?: string | null | undefined;
            phone?: string | null | undefined;
        } | null;
        grossWeightKg: number | null;
        volumeCbm: number | null;
        notes: string | null;
        revision?: number | undefined;
        packageType?: string | null | undefined;
        dangerousGoods?: boolean | undefined;
    }, {
        number: string;
        status: "SUBMITTED" | "CANCELLED";
        poNumber: string;
        supplier: {
            code: string;
            name: string | null;
        };
        lines: {
            lineNo: number;
            quantity: number;
            uom?: string | null | undefined;
        }[];
        packages: number | null;
        poErpId: string;
        readyDate: string;
        pickup: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        } | null;
        contact: {
            name: string | null;
            email?: string | null | undefined;
            phone?: string | null | undefined;
        } | null;
        grossWeightKg: number | null;
        volumeCbm: number | null;
        notes: string | null;
        revision?: number | undefined;
        packageType?: string | null | undefined;
        dangerousGoods?: boolean | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    readinessNotice: {
        number: string;
        status: "SUBMITTED" | "CANCELLED";
        poNumber: string;
        supplier: {
            code: string;
            name: string | null;
        };
        lines: {
            lineNo: number;
            quantity: number;
            uom?: string | null | undefined;
        }[];
        packages: number | null;
        poErpId: string;
        readyDate: string;
        pickup: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        } | null;
        contact: {
            name: string | null;
            email?: string | null | undefined;
            phone?: string | null | undefined;
        } | null;
        grossWeightKg: number | null;
        volumeCbm: number | null;
        notes: string | null;
        revision?: number | undefined;
        packageType?: string | null | undefined;
        dangerousGoods?: boolean | undefined;
    };
}, {
    readinessNotice: {
        number: string;
        status: "SUBMITTED" | "CANCELLED";
        poNumber: string;
        supplier: {
            code: string;
            name: string | null;
        };
        lines: {
            lineNo: number;
            quantity: number;
            uom?: string | null | undefined;
        }[];
        packages: number | null;
        poErpId: string;
        readyDate: string;
        pickup: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        } | null;
        contact: {
            name: string | null;
            email?: string | null | undefined;
            phone?: string | null | undefined;
        } | null;
        grossWeightKg: number | null;
        volumeCbm: number | null;
        notes: string | null;
        revision?: number | undefined;
        packageType?: string | null | undefined;
        dangerousGoods?: boolean | undefined;
    };
}>;
export type ReadinessNoticeData = z.infer<typeof ReadinessNoticeData>;
/** freight_enquiry.requested / freight_enquiry.cancelled (VendorGate → the chosen forwarder's Quayly). */
export declare const FreightEnquiryData: z.ZodObject<{
    freightEnquiry: z.ZodObject<{
        id: z.ZodString;
        number: z.ZodString;
        status: z.ZodEnum<["REQUESTED", "CANCELLED"]>;
        purchaseOrders: z.ZodArray<z.ZodObject<{
            poErpId: z.ZodString;
            poNumber: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            poNumber: string;
            poErpId: string;
        }, {
            poNumber: string;
            poErpId: string;
        }>, "many">;
        mode: z.ZodNullable<z.ZodEnum<["FCL", "LCL", "AIR"]>>;
        incoterms: z.ZodNullable<z.ZodString>;
        origin: z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        }, {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        }>;
        destination: z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        }, {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        }>;
        readyDate: z.ZodNullable<z.ZodString>;
        deliverBy: z.ZodNullable<z.ZodString>;
        quoteBy: z.ZodNullable<z.ZodString>;
        cargo: z.ZodObject<{
            commodity: z.ZodNullable<z.ZodString>;
            hsCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            packages: z.ZodNullable<z.ZodNumber>;
            packageType: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            grossWeightKg: z.ZodNullable<z.ZodNumber>;
            volumeCbm: z.ZodNullable<z.ZodNumber>;
            containers: z.ZodArray<z.ZodObject<{
                type: z.ZodString;
                count: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                type: string;
                count: number;
            }, {
                type: string;
                count: number;
            }>, "many">;
            dangerousGoods: z.ZodBoolean;
        }, "strip", z.ZodTypeAny, {
            packages: number | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            dangerousGoods: boolean;
            commodity: string | null;
            containers: {
                type: string;
                count: number;
            }[];
            packageType?: string | null | undefined;
            hsCode?: string | null | undefined;
        }, {
            packages: number | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            dangerousGoods: boolean;
            commodity: string | null;
            containers: {
                type: string;
                count: number;
            }[];
            packageType?: string | null | undefined;
            hsCode?: string | null | undefined;
        }>;
        notes: z.ZodNullable<z.ZodString>;
        requestedBy: z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string | null;
            email?: string | null | undefined;
        }, {
            name: string | null;
            email?: string | null | undefined;
        }>;
        cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        number: string;
        status: "CANCELLED" | "REQUESTED";
        incoterms: string | null;
        readyDate: string | null;
        notes: string | null;
        id: string;
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        mode: "FCL" | "LCL" | "AIR" | null;
        origin: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        };
        destination: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        };
        deliverBy: string | null;
        quoteBy: string | null;
        cargo: {
            packages: number | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            dangerousGoods: boolean;
            commodity: string | null;
            containers: {
                type: string;
                count: number;
            }[];
            packageType?: string | null | undefined;
            hsCode?: string | null | undefined;
        };
        requestedBy: {
            name: string | null;
            email?: string | null | undefined;
        };
        cancelReason?: string | null | undefined;
    }, {
        number: string;
        status: "CANCELLED" | "REQUESTED";
        incoterms: string | null;
        readyDate: string | null;
        notes: string | null;
        id: string;
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        mode: "FCL" | "LCL" | "AIR" | null;
        origin: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        };
        destination: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        };
        deliverBy: string | null;
        quoteBy: string | null;
        cargo: {
            packages: number | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            dangerousGoods: boolean;
            commodity: string | null;
            containers: {
                type: string;
                count: number;
            }[];
            packageType?: string | null | undefined;
            hsCode?: string | null | undefined;
        };
        requestedBy: {
            name: string | null;
            email?: string | null | undefined;
        };
        cancelReason?: string | null | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    freightEnquiry: {
        number: string;
        status: "CANCELLED" | "REQUESTED";
        incoterms: string | null;
        readyDate: string | null;
        notes: string | null;
        id: string;
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        mode: "FCL" | "LCL" | "AIR" | null;
        origin: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        };
        destination: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        };
        deliverBy: string | null;
        quoteBy: string | null;
        cargo: {
            packages: number | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            dangerousGoods: boolean;
            commodity: string | null;
            containers: {
                type: string;
                count: number;
            }[];
            packageType?: string | null | undefined;
            hsCode?: string | null | undefined;
        };
        requestedBy: {
            name: string | null;
            email?: string | null | undefined;
        };
        cancelReason?: string | null | undefined;
    };
}, {
    freightEnquiry: {
        number: string;
        status: "CANCELLED" | "REQUESTED";
        incoterms: string | null;
        readyDate: string | null;
        notes: string | null;
        id: string;
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        mode: "FCL" | "LCL" | "AIR" | null;
        origin: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        };
        destination: {
            name: string | null;
            country?: string | null | undefined;
            city?: string | null | undefined;
            port?: string | null | undefined;
        };
        deliverBy: string | null;
        quoteBy: string | null;
        cargo: {
            packages: number | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            dangerousGoods: boolean;
            commodity: string | null;
            containers: {
                type: string;
                count: number;
            }[];
            packageType?: string | null | undefined;
            hsCode?: string | null | undefined;
        };
        requestedBy: {
            name: string | null;
            email?: string | null | undefined;
        };
        cancelReason?: string | null | undefined;
    };
}>;
export type FreightEnquiryData = z.infer<typeof FreightEnquiryData>;
/**
 * freight_quotation.sent (Quayly → the buyer's VendorGate): the agent's quotation for an enquiry. Sell prices only —
 * never the agent's buy prices, partner agents or margins.
 */
export declare const FreightQuotationData: z.ZodObject<{
    freightQuotation: z.ZodObject<{
        enquiryId: z.ZodString;
        number: z.ZodString;
        currency: z.ZodString;
        validUntil: z.ZodNullable<z.ZodString>;
        terms: z.ZodNullable<z.ZodString>;
        options: z.ZodArray<z.ZodObject<{
            index: z.ZodNumber;
            label: z.ZodString;
            mode: z.ZodNullable<z.ZodEnum<["FCL", "LCL", "AIR"]>>;
            transitDays: z.ZodNullable<z.ZodNumber>;
            sections: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                charges: z.ZodArray<z.ZodObject<{
                    description: z.ZodString;
                    basis: z.ZodNullable<z.ZodString>;
                    quantity: z.ZodNullable<z.ZodNumber>;
                    rate: z.ZodNullable<z.ZodObject<{
                        amount: z.ZodString;
                        currency: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        amount: string;
                        currency: string;
                    }, {
                        amount: string;
                        currency: string;
                    }>>;
                    amount: z.ZodObject<{
                        amount: z.ZodString;
                        currency: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        amount: string;
                        currency: string;
                    }, {
                        amount: string;
                        currency: string;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }, {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }>, "many">;
                subtotal: z.ZodObject<{
                    amount: z.ZodString;
                    currency: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    amount: string;
                    currency: string;
                }, {
                    amount: string;
                    currency: string;
                }>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                charges: {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }[];
                subtotal: {
                    amount: string;
                    currency: string;
                };
            }, {
                name: string;
                charges: {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }[];
                subtotal: {
                    amount: string;
                    currency: string;
                };
            }>, "many">;
            tax: z.ZodNullable<z.ZodObject<{
                amount: z.ZodString;
                currency: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                amount: string;
                currency: string;
            }, {
                amount: string;
                currency: string;
            }>>;
            total: z.ZodObject<{
                amount: z.ZodString;
                currency: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                amount: string;
                currency: string;
            }, {
                amount: string;
                currency: string;
            }>;
        }, "strip", z.ZodTypeAny, {
            total: {
                amount: string;
                currency: string;
            };
            mode: "FCL" | "LCL" | "AIR" | null;
            index: number;
            label: string;
            transitDays: number | null;
            sections: {
                name: string;
                charges: {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }[];
                subtotal: {
                    amount: string;
                    currency: string;
                };
            }[];
            tax: {
                amount: string;
                currency: string;
            } | null;
        }, {
            total: {
                amount: string;
                currency: string;
            };
            mode: "FCL" | "LCL" | "AIR" | null;
            index: number;
            label: string;
            transitDays: number | null;
            sections: {
                name: string;
                charges: {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }[];
                subtotal: {
                    amount: string;
                    currency: string;
                };
            }[];
            tax: {
                amount: string;
                currency: string;
            } | null;
        }>, "many">;
        document: z.ZodNullable<z.ZodObject<{
            fileName: z.ZodString;
            contentType: z.ZodEnum<["application/pdf", "image/png", "image/jpeg"]>;
            base64: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        }, {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        }>>;
    }, "strip", z.ZodTypeAny, {
        number: string;
        currency: string;
        options: {
            total: {
                amount: string;
                currency: string;
            };
            mode: "FCL" | "LCL" | "AIR" | null;
            index: number;
            label: string;
            transitDays: number | null;
            sections: {
                name: string;
                charges: {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }[];
                subtotal: {
                    amount: string;
                    currency: string;
                };
            }[];
            tax: {
                amount: string;
                currency: string;
            } | null;
        }[];
        enquiryId: string;
        validUntil: string | null;
        terms: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        } | null;
    }, {
        number: string;
        currency: string;
        options: {
            total: {
                amount: string;
                currency: string;
            };
            mode: "FCL" | "LCL" | "AIR" | null;
            index: number;
            label: string;
            transitDays: number | null;
            sections: {
                name: string;
                charges: {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }[];
                subtotal: {
                    amount: string;
                    currency: string;
                };
            }[];
            tax: {
                amount: string;
                currency: string;
            } | null;
        }[];
        enquiryId: string;
        validUntil: string | null;
        terms: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        } | null;
    }>;
}, "strip", z.ZodTypeAny, {
    freightQuotation: {
        number: string;
        currency: string;
        options: {
            total: {
                amount: string;
                currency: string;
            };
            mode: "FCL" | "LCL" | "AIR" | null;
            index: number;
            label: string;
            transitDays: number | null;
            sections: {
                name: string;
                charges: {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }[];
                subtotal: {
                    amount: string;
                    currency: string;
                };
            }[];
            tax: {
                amount: string;
                currency: string;
            } | null;
        }[];
        enquiryId: string;
        validUntil: string | null;
        terms: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        } | null;
    };
}, {
    freightQuotation: {
        number: string;
        currency: string;
        options: {
            total: {
                amount: string;
                currency: string;
            };
            mode: "FCL" | "LCL" | "AIR" | null;
            index: number;
            label: string;
            transitDays: number | null;
            sections: {
                name: string;
                charges: {
                    amount: {
                        amount: string;
                        currency: string;
                    };
                    description: string;
                    quantity: number | null;
                    basis: string | null;
                    rate: {
                        amount: string;
                        currency: string;
                    } | null;
                }[];
                subtotal: {
                    amount: string;
                    currency: string;
                };
            }[];
            tax: {
                amount: string;
                currency: string;
            } | null;
        }[];
        enquiryId: string;
        validUntil: string | null;
        terms: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        } | null;
    };
}>;
export type FreightQuotationData = z.infer<typeof FreightQuotationData>;
/** freight_quotation.accepted (VendorGate → Quayly): the buyer accepts one option; Quayly opens the job. */
export declare const FreightQuotationAcceptedData: z.ZodObject<{
    freightQuotation: z.ZodObject<{
        enquiryId: z.ZodString;
        number: z.ZodString;
        option: z.ZodNumber;
        acceptedBy: z.ZodObject<{
            name: z.ZodNullable<z.ZodString>;
            email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string | null;
            email?: string | null | undefined;
        }, {
            name: string | null;
            email?: string | null | undefined;
        }>;
        note: z.ZodNullable<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        number: string;
        acceptedBy: {
            name: string | null;
            email?: string | null | undefined;
        };
        enquiryId: string;
        option: number;
        note: string | null;
    }, {
        number: string;
        acceptedBy: {
            name: string | null;
            email?: string | null | undefined;
        };
        enquiryId: string;
        option: number;
        note: string | null;
    }>;
}, "strip", z.ZodTypeAny, {
    freightQuotation: {
        number: string;
        acceptedBy: {
            name: string | null;
            email?: string | null | undefined;
        };
        enquiryId: string;
        option: number;
        note: string | null;
    };
}, {
    freightQuotation: {
        number: string;
        acceptedBy: {
            name: string | null;
            email?: string | null | undefined;
        };
        enquiryId: string;
        option: number;
        note: string | null;
    };
}>;
export type FreightQuotationAcceptedData = z.infer<typeof FreightQuotationAcceptedData>;
/** transport_document.issued (Quayly → VendorGate): the BL or AWB the goods travel on. */
export declare const TransportDocumentData: z.ZodObject<{
    transportDocument: z.ZodObject<{
        kind: z.ZodEnum<["BL", "AWB"]>;
        number: z.ZodString;
        final: z.ZodBoolean;
        carrier: z.ZodNullable<z.ZodString>;
        vessel: z.ZodNullable<z.ZodString>;
        voyage: z.ZodNullable<z.ZodString>;
        flightNo: z.ZodNullable<z.ZodString>;
        portOfLoading: z.ZodNullable<z.ZodString>;
        portOfDischarge: z.ZodNullable<z.ZodString>;
        etd: z.ZodNullable<z.ZodString>;
        eta: z.ZodNullable<z.ZodString>;
        containerNos: z.ZodArray<z.ZodString, "many">;
        jobRef: z.ZodString;
        enquiryId: z.ZodNullable<z.ZodString>;
        purchaseOrders: z.ZodArray<z.ZodObject<{
            poErpId: z.ZodString;
            poNumber: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            poNumber: string;
            poErpId: string;
        }, {
            poNumber: string;
            poErpId: string;
        }>, "many">;
        document: z.ZodNullable<z.ZodObject<{
            fileName: z.ZodString;
            contentType: z.ZodEnum<["application/pdf", "image/png", "image/jpeg"]>;
            base64: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        }, {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        }>>;
    }, "strip", z.ZodTypeAny, {
        number: string;
        carrier: string | null;
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        enquiryId: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        } | null;
        kind: "BL" | "AWB";
        final: boolean;
        vessel: string | null;
        voyage: string | null;
        flightNo: string | null;
        portOfLoading: string | null;
        portOfDischarge: string | null;
        etd: string | null;
        eta: string | null;
        containerNos: string[];
        jobRef: string;
    }, {
        number: string;
        carrier: string | null;
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        enquiryId: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        } | null;
        kind: "BL" | "AWB";
        final: boolean;
        vessel: string | null;
        voyage: string | null;
        flightNo: string | null;
        portOfLoading: string | null;
        portOfDischarge: string | null;
        etd: string | null;
        eta: string | null;
        containerNos: string[];
        jobRef: string;
    }>;
}, "strip", z.ZodTypeAny, {
    transportDocument: {
        number: string;
        carrier: string | null;
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        enquiryId: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        } | null;
        kind: "BL" | "AWB";
        final: boolean;
        vessel: string | null;
        voyage: string | null;
        flightNo: string | null;
        portOfLoading: string | null;
        portOfDischarge: string | null;
        etd: string | null;
        eta: string | null;
        containerNos: string[];
        jobRef: string;
    };
}, {
    transportDocument: {
        number: string;
        carrier: string | null;
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        enquiryId: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        } | null;
        kind: "BL" | "AWB";
        final: boolean;
        vessel: string | null;
        voyage: string | null;
        flightNo: string | null;
        portOfLoading: string | null;
        portOfDischarge: string | null;
        etd: string | null;
        eta: string | null;
        containerNos: string[];
        jobRef: string;
    };
}>;
export type TransportDocumentData = z.infer<typeof TransportDocumentData>;
/** freight_invoice.issued (Quayly → VendorGate): the agent's invoice for a job, with its PDF. */
export declare const FreightInvoiceData: z.ZodObject<{
    freightInvoice: z.ZodObject<{
        number: z.ZodString;
        invoiceDate: z.ZodString;
        dueDate: z.ZodNullable<z.ZodString>;
        total: z.ZodObject<{
            amount: z.ZodString;
            currency: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            amount: string;
            currency: string;
        }, {
            amount: string;
            currency: string;
        }>;
        jobRef: z.ZodString;
        enquiryId: z.ZodNullable<z.ZodString>;
        transportDocumentNumber: z.ZodNullable<z.ZodString>;
        purchaseOrders: z.ZodArray<z.ZodObject<{
            poErpId: z.ZodString;
            poNumber: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            poNumber: string;
            poErpId: string;
        }, {
            poNumber: string;
            poErpId: string;
        }>, "many">;
        document: z.ZodObject<{
            fileName: z.ZodString;
            contentType: z.ZodEnum<["application/pdf", "image/png", "image/jpeg"]>;
            base64: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        }, {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        }>;
    }, "strip", z.ZodTypeAny, {
        number: string;
        total: {
            amount: string;
            currency: string;
        };
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        enquiryId: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        };
        jobRef: string;
        invoiceDate: string;
        dueDate: string | null;
        transportDocumentNumber: string | null;
    }, {
        number: string;
        total: {
            amount: string;
            currency: string;
        };
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        enquiryId: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        };
        jobRef: string;
        invoiceDate: string;
        dueDate: string | null;
        transportDocumentNumber: string | null;
    }>;
}, "strip", z.ZodTypeAny, {
    freightInvoice: {
        number: string;
        total: {
            amount: string;
            currency: string;
        };
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        enquiryId: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        };
        jobRef: string;
        invoiceDate: string;
        dueDate: string | null;
        transportDocumentNumber: string | null;
    };
}, {
    freightInvoice: {
        number: string;
        total: {
            amount: string;
            currency: string;
        };
        purchaseOrders: {
            poNumber: string;
            poErpId: string;
        }[];
        enquiryId: string | null;
        document: {
            fileName: string;
            contentType: "application/pdf" | "image/png" | "image/jpeg";
            base64: string;
        };
        jobRef: string;
        invoiceDate: string;
        dueDate: string | null;
        transportDocumentNumber: string | null;
    };
}>;
export type FreightInvoiceData = z.infer<typeof FreightInvoiceData>;
/** Every event with a shared contract: senders build to it, receivers check with it. */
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
    readonly 'readiness_notice.submitted': z.ZodObject<{
        readinessNotice: z.ZodObject<{
            number: z.ZodString;
            status: z.ZodEnum<["SUBMITTED", "CANCELLED"]>;
            poErpId: z.ZodString;
            poNumber: z.ZodString;
            revision: z.ZodOptional<z.ZodNumber>;
            supplier: z.ZodObject<{
                code: z.ZodString;
                name: z.ZodNullable<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                code: string;
                name: string | null;
            }, {
                code: string;
                name: string | null;
            }>;
            readyDate: z.ZodString;
            pickup: z.ZodNullable<z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }>>;
            contact: z.ZodNullable<z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            } & {
                phone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            }, {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            }>>;
            packages: z.ZodNullable<z.ZodNumber>;
            packageType: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            grossWeightKg: z.ZodNullable<z.ZodNumber>;
            volumeCbm: z.ZodNullable<z.ZodNumber>;
            dangerousGoods: z.ZodOptional<z.ZodBoolean>;
            notes: z.ZodNullable<z.ZodString>;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                quantity: z.ZodNumber;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }, {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }>, "many">;
        }, "strip", z.ZodTypeAny, {
            number: string;
            status: "SUBMITTED" | "CANCELLED";
            poNumber: string;
            supplier: {
                code: string;
                name: string | null;
            };
            lines: {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }[];
            packages: number | null;
            poErpId: string;
            readyDate: string;
            pickup: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            } | null;
            contact: {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            } | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            notes: string | null;
            revision?: number | undefined;
            packageType?: string | null | undefined;
            dangerousGoods?: boolean | undefined;
        }, {
            number: string;
            status: "SUBMITTED" | "CANCELLED";
            poNumber: string;
            supplier: {
                code: string;
                name: string | null;
            };
            lines: {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }[];
            packages: number | null;
            poErpId: string;
            readyDate: string;
            pickup: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            } | null;
            contact: {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            } | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            notes: string | null;
            revision?: number | undefined;
            packageType?: string | null | undefined;
            dangerousGoods?: boolean | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        readinessNotice: {
            number: string;
            status: "SUBMITTED" | "CANCELLED";
            poNumber: string;
            supplier: {
                code: string;
                name: string | null;
            };
            lines: {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }[];
            packages: number | null;
            poErpId: string;
            readyDate: string;
            pickup: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            } | null;
            contact: {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            } | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            notes: string | null;
            revision?: number | undefined;
            packageType?: string | null | undefined;
            dangerousGoods?: boolean | undefined;
        };
    }, {
        readinessNotice: {
            number: string;
            status: "SUBMITTED" | "CANCELLED";
            poNumber: string;
            supplier: {
                code: string;
                name: string | null;
            };
            lines: {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }[];
            packages: number | null;
            poErpId: string;
            readyDate: string;
            pickup: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            } | null;
            contact: {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            } | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            notes: string | null;
            revision?: number | undefined;
            packageType?: string | null | undefined;
            dangerousGoods?: boolean | undefined;
        };
    }>;
    readonly 'readiness_notice.cancelled': z.ZodObject<{
        readinessNotice: z.ZodObject<{
            number: z.ZodString;
            status: z.ZodEnum<["SUBMITTED", "CANCELLED"]>;
            poErpId: z.ZodString;
            poNumber: z.ZodString;
            revision: z.ZodOptional<z.ZodNumber>;
            supplier: z.ZodObject<{
                code: z.ZodString;
                name: z.ZodNullable<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                code: string;
                name: string | null;
            }, {
                code: string;
                name: string | null;
            }>;
            readyDate: z.ZodString;
            pickup: z.ZodNullable<z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }>>;
            contact: z.ZodNullable<z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            } & {
                phone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            }, {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            }>>;
            packages: z.ZodNullable<z.ZodNumber>;
            packageType: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            grossWeightKg: z.ZodNullable<z.ZodNumber>;
            volumeCbm: z.ZodNullable<z.ZodNumber>;
            dangerousGoods: z.ZodOptional<z.ZodBoolean>;
            notes: z.ZodNullable<z.ZodString>;
            lines: z.ZodArray<z.ZodObject<{
                lineNo: z.ZodNumber;
                quantity: z.ZodNumber;
                uom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }, {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }>, "many">;
        }, "strip", z.ZodTypeAny, {
            number: string;
            status: "SUBMITTED" | "CANCELLED";
            poNumber: string;
            supplier: {
                code: string;
                name: string | null;
            };
            lines: {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }[];
            packages: number | null;
            poErpId: string;
            readyDate: string;
            pickup: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            } | null;
            contact: {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            } | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            notes: string | null;
            revision?: number | undefined;
            packageType?: string | null | undefined;
            dangerousGoods?: boolean | undefined;
        }, {
            number: string;
            status: "SUBMITTED" | "CANCELLED";
            poNumber: string;
            supplier: {
                code: string;
                name: string | null;
            };
            lines: {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }[];
            packages: number | null;
            poErpId: string;
            readyDate: string;
            pickup: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            } | null;
            contact: {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            } | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            notes: string | null;
            revision?: number | undefined;
            packageType?: string | null | undefined;
            dangerousGoods?: boolean | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        readinessNotice: {
            number: string;
            status: "SUBMITTED" | "CANCELLED";
            poNumber: string;
            supplier: {
                code: string;
                name: string | null;
            };
            lines: {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }[];
            packages: number | null;
            poErpId: string;
            readyDate: string;
            pickup: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            } | null;
            contact: {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            } | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            notes: string | null;
            revision?: number | undefined;
            packageType?: string | null | undefined;
            dangerousGoods?: boolean | undefined;
        };
    }, {
        readinessNotice: {
            number: string;
            status: "SUBMITTED" | "CANCELLED";
            poNumber: string;
            supplier: {
                code: string;
                name: string | null;
            };
            lines: {
                lineNo: number;
                quantity: number;
                uom?: string | null | undefined;
            }[];
            packages: number | null;
            poErpId: string;
            readyDate: string;
            pickup: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            } | null;
            contact: {
                name: string | null;
                email?: string | null | undefined;
                phone?: string | null | undefined;
            } | null;
            grossWeightKg: number | null;
            volumeCbm: number | null;
            notes: string | null;
            revision?: number | undefined;
            packageType?: string | null | undefined;
            dangerousGoods?: boolean | undefined;
        };
    }>;
    readonly 'freight_enquiry.requested': z.ZodObject<{
        freightEnquiry: z.ZodObject<{
            id: z.ZodString;
            number: z.ZodString;
            status: z.ZodEnum<["REQUESTED", "CANCELLED"]>;
            purchaseOrders: z.ZodArray<z.ZodObject<{
                poErpId: z.ZodString;
                poNumber: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                poNumber: string;
                poErpId: string;
            }, {
                poNumber: string;
                poErpId: string;
            }>, "many">;
            mode: z.ZodNullable<z.ZodEnum<["FCL", "LCL", "AIR"]>>;
            incoterms: z.ZodNullable<z.ZodString>;
            origin: z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }>;
            destination: z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }>;
            readyDate: z.ZodNullable<z.ZodString>;
            deliverBy: z.ZodNullable<z.ZodString>;
            quoteBy: z.ZodNullable<z.ZodString>;
            cargo: z.ZodObject<{
                commodity: z.ZodNullable<z.ZodString>;
                hsCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                packages: z.ZodNullable<z.ZodNumber>;
                packageType: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                grossWeightKg: z.ZodNullable<z.ZodNumber>;
                volumeCbm: z.ZodNullable<z.ZodNumber>;
                containers: z.ZodArray<z.ZodObject<{
                    type: z.ZodString;
                    count: z.ZodNumber;
                }, "strip", z.ZodTypeAny, {
                    type: string;
                    count: number;
                }, {
                    type: string;
                    count: number;
                }>, "many">;
                dangerousGoods: z.ZodBoolean;
            }, "strip", z.ZodTypeAny, {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            }, {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            }>;
            notes: z.ZodNullable<z.ZodString>;
            requestedBy: z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                email?: string | null | undefined;
            }, {
                name: string | null;
                email?: string | null | undefined;
            }>;
            cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            number: string;
            status: "CANCELLED" | "REQUESTED";
            incoterms: string | null;
            readyDate: string | null;
            notes: string | null;
            id: string;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            mode: "FCL" | "LCL" | "AIR" | null;
            origin: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            destination: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            deliverBy: string | null;
            quoteBy: string | null;
            cargo: {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            };
            requestedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            cancelReason?: string | null | undefined;
        }, {
            number: string;
            status: "CANCELLED" | "REQUESTED";
            incoterms: string | null;
            readyDate: string | null;
            notes: string | null;
            id: string;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            mode: "FCL" | "LCL" | "AIR" | null;
            origin: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            destination: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            deliverBy: string | null;
            quoteBy: string | null;
            cargo: {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            };
            requestedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            cancelReason?: string | null | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        freightEnquiry: {
            number: string;
            status: "CANCELLED" | "REQUESTED";
            incoterms: string | null;
            readyDate: string | null;
            notes: string | null;
            id: string;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            mode: "FCL" | "LCL" | "AIR" | null;
            origin: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            destination: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            deliverBy: string | null;
            quoteBy: string | null;
            cargo: {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            };
            requestedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            cancelReason?: string | null | undefined;
        };
    }, {
        freightEnquiry: {
            number: string;
            status: "CANCELLED" | "REQUESTED";
            incoterms: string | null;
            readyDate: string | null;
            notes: string | null;
            id: string;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            mode: "FCL" | "LCL" | "AIR" | null;
            origin: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            destination: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            deliverBy: string | null;
            quoteBy: string | null;
            cargo: {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            };
            requestedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            cancelReason?: string | null | undefined;
        };
    }>;
    readonly 'freight_enquiry.cancelled': z.ZodObject<{
        freightEnquiry: z.ZodObject<{
            id: z.ZodString;
            number: z.ZodString;
            status: z.ZodEnum<["REQUESTED", "CANCELLED"]>;
            purchaseOrders: z.ZodArray<z.ZodObject<{
                poErpId: z.ZodString;
                poNumber: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                poNumber: string;
                poErpId: string;
            }, {
                poNumber: string;
                poErpId: string;
            }>, "many">;
            mode: z.ZodNullable<z.ZodEnum<["FCL", "LCL", "AIR"]>>;
            incoterms: z.ZodNullable<z.ZodString>;
            origin: z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }>;
            destination: z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                port: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                city: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                country: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }, {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            }>;
            readyDate: z.ZodNullable<z.ZodString>;
            deliverBy: z.ZodNullable<z.ZodString>;
            quoteBy: z.ZodNullable<z.ZodString>;
            cargo: z.ZodObject<{
                commodity: z.ZodNullable<z.ZodString>;
                hsCode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                packages: z.ZodNullable<z.ZodNumber>;
                packageType: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                grossWeightKg: z.ZodNullable<z.ZodNumber>;
                volumeCbm: z.ZodNullable<z.ZodNumber>;
                containers: z.ZodArray<z.ZodObject<{
                    type: z.ZodString;
                    count: z.ZodNumber;
                }, "strip", z.ZodTypeAny, {
                    type: string;
                    count: number;
                }, {
                    type: string;
                    count: number;
                }>, "many">;
                dangerousGoods: z.ZodBoolean;
            }, "strip", z.ZodTypeAny, {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            }, {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            }>;
            notes: z.ZodNullable<z.ZodString>;
            requestedBy: z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                email?: string | null | undefined;
            }, {
                name: string | null;
                email?: string | null | undefined;
            }>;
            cancelReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            number: string;
            status: "CANCELLED" | "REQUESTED";
            incoterms: string | null;
            readyDate: string | null;
            notes: string | null;
            id: string;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            mode: "FCL" | "LCL" | "AIR" | null;
            origin: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            destination: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            deliverBy: string | null;
            quoteBy: string | null;
            cargo: {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            };
            requestedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            cancelReason?: string | null | undefined;
        }, {
            number: string;
            status: "CANCELLED" | "REQUESTED";
            incoterms: string | null;
            readyDate: string | null;
            notes: string | null;
            id: string;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            mode: "FCL" | "LCL" | "AIR" | null;
            origin: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            destination: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            deliverBy: string | null;
            quoteBy: string | null;
            cargo: {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            };
            requestedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            cancelReason?: string | null | undefined;
        }>;
    }, "strip", z.ZodTypeAny, {
        freightEnquiry: {
            number: string;
            status: "CANCELLED" | "REQUESTED";
            incoterms: string | null;
            readyDate: string | null;
            notes: string | null;
            id: string;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            mode: "FCL" | "LCL" | "AIR" | null;
            origin: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            destination: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            deliverBy: string | null;
            quoteBy: string | null;
            cargo: {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            };
            requestedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            cancelReason?: string | null | undefined;
        };
    }, {
        freightEnquiry: {
            number: string;
            status: "CANCELLED" | "REQUESTED";
            incoterms: string | null;
            readyDate: string | null;
            notes: string | null;
            id: string;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            mode: "FCL" | "LCL" | "AIR" | null;
            origin: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            destination: {
                name: string | null;
                country?: string | null | undefined;
                city?: string | null | undefined;
                port?: string | null | undefined;
            };
            deliverBy: string | null;
            quoteBy: string | null;
            cargo: {
                packages: number | null;
                grossWeightKg: number | null;
                volumeCbm: number | null;
                dangerousGoods: boolean;
                commodity: string | null;
                containers: {
                    type: string;
                    count: number;
                }[];
                packageType?: string | null | undefined;
                hsCode?: string | null | undefined;
            };
            requestedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            cancelReason?: string | null | undefined;
        };
    }>;
    readonly 'freight_quotation.sent': z.ZodObject<{
        freightQuotation: z.ZodObject<{
            enquiryId: z.ZodString;
            number: z.ZodString;
            currency: z.ZodString;
            validUntil: z.ZodNullable<z.ZodString>;
            terms: z.ZodNullable<z.ZodString>;
            options: z.ZodArray<z.ZodObject<{
                index: z.ZodNumber;
                label: z.ZodString;
                mode: z.ZodNullable<z.ZodEnum<["FCL", "LCL", "AIR"]>>;
                transitDays: z.ZodNullable<z.ZodNumber>;
                sections: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    charges: z.ZodArray<z.ZodObject<{
                        description: z.ZodString;
                        basis: z.ZodNullable<z.ZodString>;
                        quantity: z.ZodNullable<z.ZodNumber>;
                        rate: z.ZodNullable<z.ZodObject<{
                            amount: z.ZodString;
                            currency: z.ZodString;
                        }, "strip", z.ZodTypeAny, {
                            amount: string;
                            currency: string;
                        }, {
                            amount: string;
                            currency: string;
                        }>>;
                        amount: z.ZodObject<{
                            amount: z.ZodString;
                            currency: z.ZodString;
                        }, "strip", z.ZodTypeAny, {
                            amount: string;
                            currency: string;
                        }, {
                            amount: string;
                            currency: string;
                        }>;
                    }, "strip", z.ZodTypeAny, {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }, {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }>, "many">;
                    subtotal: z.ZodObject<{
                        amount: z.ZodString;
                        currency: z.ZodString;
                    }, "strip", z.ZodTypeAny, {
                        amount: string;
                        currency: string;
                    }, {
                        amount: string;
                        currency: string;
                    }>;
                }, "strip", z.ZodTypeAny, {
                    name: string;
                    charges: {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }[];
                    subtotal: {
                        amount: string;
                        currency: string;
                    };
                }, {
                    name: string;
                    charges: {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }[];
                    subtotal: {
                        amount: string;
                        currency: string;
                    };
                }>, "many">;
                tax: z.ZodNullable<z.ZodObject<{
                    amount: z.ZodString;
                    currency: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    amount: string;
                    currency: string;
                }, {
                    amount: string;
                    currency: string;
                }>>;
                total: z.ZodObject<{
                    amount: z.ZodString;
                    currency: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    amount: string;
                    currency: string;
                }, {
                    amount: string;
                    currency: string;
                }>;
            }, "strip", z.ZodTypeAny, {
                total: {
                    amount: string;
                    currency: string;
                };
                mode: "FCL" | "LCL" | "AIR" | null;
                index: number;
                label: string;
                transitDays: number | null;
                sections: {
                    name: string;
                    charges: {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }[];
                    subtotal: {
                        amount: string;
                        currency: string;
                    };
                }[];
                tax: {
                    amount: string;
                    currency: string;
                } | null;
            }, {
                total: {
                    amount: string;
                    currency: string;
                };
                mode: "FCL" | "LCL" | "AIR" | null;
                index: number;
                label: string;
                transitDays: number | null;
                sections: {
                    name: string;
                    charges: {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }[];
                    subtotal: {
                        amount: string;
                        currency: string;
                    };
                }[];
                tax: {
                    amount: string;
                    currency: string;
                } | null;
            }>, "many">;
            document: z.ZodNullable<z.ZodObject<{
                fileName: z.ZodString;
                contentType: z.ZodEnum<["application/pdf", "image/png", "image/jpeg"]>;
                base64: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            }, {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            number: string;
            currency: string;
            options: {
                total: {
                    amount: string;
                    currency: string;
                };
                mode: "FCL" | "LCL" | "AIR" | null;
                index: number;
                label: string;
                transitDays: number | null;
                sections: {
                    name: string;
                    charges: {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }[];
                    subtotal: {
                        amount: string;
                        currency: string;
                    };
                }[];
                tax: {
                    amount: string;
                    currency: string;
                } | null;
            }[];
            enquiryId: string;
            validUntil: string | null;
            terms: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            } | null;
        }, {
            number: string;
            currency: string;
            options: {
                total: {
                    amount: string;
                    currency: string;
                };
                mode: "FCL" | "LCL" | "AIR" | null;
                index: number;
                label: string;
                transitDays: number | null;
                sections: {
                    name: string;
                    charges: {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }[];
                    subtotal: {
                        amount: string;
                        currency: string;
                    };
                }[];
                tax: {
                    amount: string;
                    currency: string;
                } | null;
            }[];
            enquiryId: string;
            validUntil: string | null;
            terms: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            } | null;
        }>;
    }, "strip", z.ZodTypeAny, {
        freightQuotation: {
            number: string;
            currency: string;
            options: {
                total: {
                    amount: string;
                    currency: string;
                };
                mode: "FCL" | "LCL" | "AIR" | null;
                index: number;
                label: string;
                transitDays: number | null;
                sections: {
                    name: string;
                    charges: {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }[];
                    subtotal: {
                        amount: string;
                        currency: string;
                    };
                }[];
                tax: {
                    amount: string;
                    currency: string;
                } | null;
            }[];
            enquiryId: string;
            validUntil: string | null;
            terms: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            } | null;
        };
    }, {
        freightQuotation: {
            number: string;
            currency: string;
            options: {
                total: {
                    amount: string;
                    currency: string;
                };
                mode: "FCL" | "LCL" | "AIR" | null;
                index: number;
                label: string;
                transitDays: number | null;
                sections: {
                    name: string;
                    charges: {
                        amount: {
                            amount: string;
                            currency: string;
                        };
                        description: string;
                        quantity: number | null;
                        basis: string | null;
                        rate: {
                            amount: string;
                            currency: string;
                        } | null;
                    }[];
                    subtotal: {
                        amount: string;
                        currency: string;
                    };
                }[];
                tax: {
                    amount: string;
                    currency: string;
                } | null;
            }[];
            enquiryId: string;
            validUntil: string | null;
            terms: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            } | null;
        };
    }>;
    readonly 'freight_quotation.accepted': z.ZodObject<{
        freightQuotation: z.ZodObject<{
            enquiryId: z.ZodString;
            number: z.ZodString;
            option: z.ZodNumber;
            acceptedBy: z.ZodObject<{
                name: z.ZodNullable<z.ZodString>;
                email: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                name: string | null;
                email?: string | null | undefined;
            }, {
                name: string | null;
                email?: string | null | undefined;
            }>;
            note: z.ZodNullable<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            number: string;
            acceptedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            enquiryId: string;
            option: number;
            note: string | null;
        }, {
            number: string;
            acceptedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            enquiryId: string;
            option: number;
            note: string | null;
        }>;
    }, "strip", z.ZodTypeAny, {
        freightQuotation: {
            number: string;
            acceptedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            enquiryId: string;
            option: number;
            note: string | null;
        };
    }, {
        freightQuotation: {
            number: string;
            acceptedBy: {
                name: string | null;
                email?: string | null | undefined;
            };
            enquiryId: string;
            option: number;
            note: string | null;
        };
    }>;
    readonly 'transport_document.issued': z.ZodObject<{
        transportDocument: z.ZodObject<{
            kind: z.ZodEnum<["BL", "AWB"]>;
            number: z.ZodString;
            final: z.ZodBoolean;
            carrier: z.ZodNullable<z.ZodString>;
            vessel: z.ZodNullable<z.ZodString>;
            voyage: z.ZodNullable<z.ZodString>;
            flightNo: z.ZodNullable<z.ZodString>;
            portOfLoading: z.ZodNullable<z.ZodString>;
            portOfDischarge: z.ZodNullable<z.ZodString>;
            etd: z.ZodNullable<z.ZodString>;
            eta: z.ZodNullable<z.ZodString>;
            containerNos: z.ZodArray<z.ZodString, "many">;
            jobRef: z.ZodString;
            enquiryId: z.ZodNullable<z.ZodString>;
            purchaseOrders: z.ZodArray<z.ZodObject<{
                poErpId: z.ZodString;
                poNumber: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                poNumber: string;
                poErpId: string;
            }, {
                poNumber: string;
                poErpId: string;
            }>, "many">;
            document: z.ZodNullable<z.ZodObject<{
                fileName: z.ZodString;
                contentType: z.ZodEnum<["application/pdf", "image/png", "image/jpeg"]>;
                base64: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            }, {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            number: string;
            carrier: string | null;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            enquiryId: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            } | null;
            kind: "BL" | "AWB";
            final: boolean;
            vessel: string | null;
            voyage: string | null;
            flightNo: string | null;
            portOfLoading: string | null;
            portOfDischarge: string | null;
            etd: string | null;
            eta: string | null;
            containerNos: string[];
            jobRef: string;
        }, {
            number: string;
            carrier: string | null;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            enquiryId: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            } | null;
            kind: "BL" | "AWB";
            final: boolean;
            vessel: string | null;
            voyage: string | null;
            flightNo: string | null;
            portOfLoading: string | null;
            portOfDischarge: string | null;
            etd: string | null;
            eta: string | null;
            containerNos: string[];
            jobRef: string;
        }>;
    }, "strip", z.ZodTypeAny, {
        transportDocument: {
            number: string;
            carrier: string | null;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            enquiryId: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            } | null;
            kind: "BL" | "AWB";
            final: boolean;
            vessel: string | null;
            voyage: string | null;
            flightNo: string | null;
            portOfLoading: string | null;
            portOfDischarge: string | null;
            etd: string | null;
            eta: string | null;
            containerNos: string[];
            jobRef: string;
        };
    }, {
        transportDocument: {
            number: string;
            carrier: string | null;
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            enquiryId: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            } | null;
            kind: "BL" | "AWB";
            final: boolean;
            vessel: string | null;
            voyage: string | null;
            flightNo: string | null;
            portOfLoading: string | null;
            portOfDischarge: string | null;
            etd: string | null;
            eta: string | null;
            containerNos: string[];
            jobRef: string;
        };
    }>;
    readonly 'freight_invoice.issued': z.ZodObject<{
        freightInvoice: z.ZodObject<{
            number: z.ZodString;
            invoiceDate: z.ZodString;
            dueDate: z.ZodNullable<z.ZodString>;
            total: z.ZodObject<{
                amount: z.ZodString;
                currency: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                amount: string;
                currency: string;
            }, {
                amount: string;
                currency: string;
            }>;
            jobRef: z.ZodString;
            enquiryId: z.ZodNullable<z.ZodString>;
            transportDocumentNumber: z.ZodNullable<z.ZodString>;
            purchaseOrders: z.ZodArray<z.ZodObject<{
                poErpId: z.ZodString;
                poNumber: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                poNumber: string;
                poErpId: string;
            }, {
                poNumber: string;
                poErpId: string;
            }>, "many">;
            document: z.ZodObject<{
                fileName: z.ZodString;
                contentType: z.ZodEnum<["application/pdf", "image/png", "image/jpeg"]>;
                base64: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            }, {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            }>;
        }, "strip", z.ZodTypeAny, {
            number: string;
            total: {
                amount: string;
                currency: string;
            };
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            enquiryId: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            };
            jobRef: string;
            invoiceDate: string;
            dueDate: string | null;
            transportDocumentNumber: string | null;
        }, {
            number: string;
            total: {
                amount: string;
                currency: string;
            };
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            enquiryId: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            };
            jobRef: string;
            invoiceDate: string;
            dueDate: string | null;
            transportDocumentNumber: string | null;
        }>;
    }, "strip", z.ZodTypeAny, {
        freightInvoice: {
            number: string;
            total: {
                amount: string;
                currency: string;
            };
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            enquiryId: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            };
            jobRef: string;
            invoiceDate: string;
            dueDate: string | null;
            transportDocumentNumber: string | null;
        };
    }, {
        freightInvoice: {
            number: string;
            total: {
                amount: string;
                currency: string;
            };
            purchaseOrders: {
                poNumber: string;
                poErpId: string;
            }[];
            enquiryId: string | null;
            document: {
                fileName: string;
                contentType: "application/pdf" | "image/png" | "image/jpeg";
                base64: string;
            };
            jobRef: string;
            invoiceDate: string;
            dueDate: string | null;
            transportDocumentNumber: string | null;
        };
    }>;
};
export type ContractEvent = keyof typeof EVENT_DATA;
