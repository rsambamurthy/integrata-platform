/**
 * The data inside events that one Integrata product sends and another reads (§4.4). One zod schema per event, shared by
 * the sender (VendorGate builds it; its tests check it) and the receiver (Quayly validates with it). Change only by adding
 * optional fields; anything else is a new event name.
 */
import { z } from 'zod';
import { Money } from './values.js';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const code = z.object({ code: z.string(), name: z.string() });

/** purchase_order.issued / purchase_order.revised (VendorGate → e.g. the C&F agent's Quayly). */
export const PurchaseOrderData = z.object({
  poNumber: z.string().min(1).max(100),
  erpId: z.string().min(1).max(100),
  revision: z.number().int().min(0),
  status: z.string(),
  acceptance: z.string().optional(),
  poDate: date.nullable(),
  currency: z.string().length(3),
  total: Money.nullable(),
  incoterms: z.string().nullable(),
  paymentTerms: z.string().nullable().optional(),
  buyer: z.object({ entity: code.nullable(), name: z.string().nullable(), email: z.string().nullable() }),
  supplier: z.object({ code: z.string(), name: z.string().nullable(), country: z.string().nullable(), city: z.string().nullable() }),
  lines: z.array(z.object({
    lineNo: z.number().int(),
    itemCode: z.string().nullable(),
    description: z.string(),
    quantity: z.number().nullable(),
    uom: z.string().nullable(),
    hsn: z.string().nullable().optional(),
    needByDate: date.nullable(),
    promisedDate: date.nullable().optional(),
    shipTo: code.nullable(),
  })).max(2000),
});
export type PurchaseOrderData = z.infer<typeof PurchaseOrderData>;

/** shipment.created / shipment.cancelled: the supplier's shipment notice (ASN) against a purchase order. */
export const ShipmentData = z.object({
  shipment: z.object({
    number: z.string(),
    supplierRef: z.string().nullable().optional(),
    status: z.string(),
    shipDate: date.nullable().optional(),
    expectedDate: date.nullable().optional(),
    carrier: z.string().nullable().optional(),
    trackingNo: z.string().nullable().optional(),
    packages: z.number().nullable().optional(),
    cancelReason: z.string().nullable().optional(),
    poErpId: z.string(),
    poNumber: z.string(),
    lines: z.array(z.object({ lineNo: z.number().int(), itemCode: z.string().nullable().optional(), description: z.string().optional(), uom: z.string().nullable().optional(), quantity: z.number().nullable() }).passthrough()),
  }).passthrough(),
});
export type ShipmentData = z.infer<typeof ShipmentData>;

/** purchase_order.accepted: the supplier accepted (all or some lines). */
export const PurchaseOrderAcceptedData = z.object({
  purchaseOrder: z.object({ erpId: z.string(), poNumber: z.string(), revision: z.number().int(), acceptedBy: z.string().nullable().optional(), auto: z.boolean().optional(),
    lines: z.array(z.object({ lineNo: z.number().int(), acceptance: z.string(), promisedDate: date.nullable().optional() }).passthrough()) }).passthrough(),
});

/* ---------- freight between a buyer (VendorGate) and its C&F agent (Quayly) ---------- */

const text = (max: number) => z.string().max(max);
const place = z.object({ name: text(200).nullable(), port: text(60).nullable().optional(), city: text(100).nullable().optional(), country: text(60).nullable().optional() });
const party = z.object({ name: text(200).nullable(), email: text(200).nullable().optional() });
const poRef = z.object({ poErpId: text(100), poNumber: text(100) });
/** Freight mode, the same codes as Quayly: sea full container, sea part load, air. */
export const FREIGHT_MODES = ['FCL', 'LCL', 'AIR'] as const;
const mode = z.enum(FREIGHT_MODES);

/** A file carried inside an event (PDF or image), at most about 4.5 MB. Receivers check the type again before storing it. */
export const FileData = z.object({
  fileName: text(200).min(1),
  contentType: z.enum(['application/pdf', 'image/png', 'image/jpeg']),
  base64: z.string().min(1).max(6_000_000).regex(/^[A-Za-z0-9+/]+={0,2}$/),
});
export type FileData = z.infer<typeof FileData>;

/** readiness_notice.submitted / readiness_notice.cancelled (VendorGate → Quayly): the supplier says the goods are ready. */
export const ReadinessNoticeData = z.object({
  readinessNotice: z.object({
    number: text(40),
    status: z.enum(['SUBMITTED', 'CANCELLED']),
    poErpId: text(100), poNumber: text(100), revision: z.number().int().min(0).optional(),
    supplier: z.object({ code: text(100), name: text(200).nullable() }),
    readyDate: date,
    pickup: place.nullable(),
    contact: party.extend({ phone: text(40).nullable().optional() }).nullable(),
    packages: z.number().int().min(0).nullable(),
    packageType: text(40).nullable().optional(),
    grossWeightKg: z.number().min(0).nullable(),
    volumeCbm: z.number().min(0).nullable(),
    dangerousGoods: z.boolean().optional(),
    notes: text(2000).nullable(),
    lines: z.array(z.object({ lineNo: z.number().int(), quantity: z.number().min(0), uom: text(30).nullable().optional() })).max(2000),
  }),
});
export type ReadinessNoticeData = z.infer<typeof ReadinessNoticeData>;

/** freight_enquiry.requested / freight_enquiry.cancelled (VendorGate → the chosen forwarder's Quayly). */
export const FreightEnquiryData = z.object({
  freightEnquiry: z.object({
    id: text(100), number: text(40),
    status: z.enum(['REQUESTED', 'CANCELLED']),
    purchaseOrders: z.array(poRef).max(50),
    mode: mode.nullable(),
    incoterms: text(60).nullable(),
    origin: place, destination: place,
    readyDate: date.nullable(), deliverBy: date.nullable(), quoteBy: z.string().datetime({ offset: true }).nullable(),
    cargo: z.object({
      commodity: text(300).nullable(), hsCode: text(20).nullable().optional(),
      packages: z.number().int().min(0).nullable(), packageType: text(40).nullable().optional(),
      grossWeightKg: z.number().min(0).nullable(), volumeCbm: z.number().min(0).nullable(),
      containers: z.array(z.object({ type: text(20), count: z.number().int().min(1).max(999) })).max(20),
      dangerousGoods: z.boolean(),
    }),
    notes: text(2000).nullable(),
    requestedBy: party,
    cancelReason: text(500).nullable().optional(),
  }),
});
export type FreightEnquiryData = z.infer<typeof FreightEnquiryData>;

/**
 * freight_quotation.sent (Quayly → the buyer's VendorGate): the agent's quotation for an enquiry. Sell prices only —
 * never the agent's buy prices, partner agents or margins.
 */
export const FreightQuotationData = z.object({
  freightQuotation: z.object({
    enquiryId: text(100), number: text(60),
    currency: z.string().length(3),
    validUntil: date.nullable(),
    terms: text(4000).nullable(),
    options: z.array(z.object({
      index: z.number().int().min(0), label: text(100), mode: mode.nullable(), transitDays: z.number().int().min(0).nullable(),
      sections: z.array(z.object({ name: text(100), charges: z.array(z.object({ description: text(300), basis: text(40).nullable(), quantity: z.number().nullable(), rate: Money.nullable(), amount: Money })).max(100), subtotal: Money })).max(10),
      tax: Money.nullable(), total: Money,
    })).min(1).max(10),
    document: FileData.nullable(),
  }),
});
export type FreightQuotationData = z.infer<typeof FreightQuotationData>;

/** freight_quotation.accepted (VendorGate → Quayly): the buyer accepts one option; Quayly opens the job. */
export const FreightQuotationAcceptedData = z.object({
  freightQuotation: z.object({ enquiryId: text(100), number: text(60), option: z.number().int().min(0), acceptedBy: party, note: text(1000).nullable() }),
});
export type FreightQuotationAcceptedData = z.infer<typeof FreightQuotationAcceptedData>;

/** transport_document.issued (Quayly → VendorGate): the BL or AWB the goods travel on. */
export const TransportDocumentData = z.object({
  transportDocument: z.object({
    kind: z.enum(['BL', 'AWB']), number: text(60), final: z.boolean(),
    carrier: text(120).nullable(), vessel: text(120).nullable(), voyage: text(60).nullable(), flightNo: text(40).nullable(),
    portOfLoading: text(120).nullable(), portOfDischarge: text(120).nullable(), etd: date.nullable(), eta: date.nullable(),
    containerNos: z.array(text(20)).max(200),
    jobRef: text(60), enquiryId: text(100).nullable(),
    purchaseOrders: z.array(poRef).max(50),
    document: FileData.nullable(),
  }),
});
export type TransportDocumentData = z.infer<typeof TransportDocumentData>;

/** freight_invoice.issued (Quayly → VendorGate): the agent's invoice for a job, with its PDF. */
export const FreightInvoiceData = z.object({
  freightInvoice: z.object({
    number: text(60), invoiceDate: date, dueDate: date.nullable(), total: Money,
    jobRef: text(60), enquiryId: text(100).nullable(), transportDocumentNumber: text(60).nullable(),
    purchaseOrders: z.array(poRef).max(50),
    document: FileData,
  }),
});
export type FreightInvoiceData = z.infer<typeof FreightInvoiceData>;

/** Every event with a shared contract: senders build to it, receivers check with it. */
export const EVENT_DATA = {
  'purchase_order.issued': PurchaseOrderData,
  'purchase_order.revised': PurchaseOrderData,
  'purchase_order.accepted': PurchaseOrderAcceptedData,
  'shipment.created': ShipmentData,
  'shipment.cancelled': ShipmentData,
  'readiness_notice.submitted': ReadinessNoticeData,
  'readiness_notice.cancelled': ReadinessNoticeData,
  'freight_enquiry.requested': FreightEnquiryData,
  'freight_enquiry.cancelled': FreightEnquiryData,
  'freight_quotation.sent': FreightQuotationData,
  'freight_quotation.accepted': FreightQuotationAcceptedData,
  'transport_document.issued': TransportDocumentData,
  'freight_invoice.issued': FreightInvoiceData,
} as const;
export type ContractEvent = keyof typeof EVENT_DATA;
