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

export const EVENT_DATA = {
  'purchase_order.issued': PurchaseOrderData,
  'purchase_order.revised': PurchaseOrderData,
  'purchase_order.accepted': PurchaseOrderAcceptedData,
  'shipment.created': ShipmentData,
  'shipment.cancelled': ShipmentData,
} as const;
