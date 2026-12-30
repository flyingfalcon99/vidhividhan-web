import { z } from "zod";
import type {
  InvoiceLineItemSnapshot,
  InvoiceTaxMode,
  InvoiceType,
  RegisteredAddressSnapshot,
} from "@/db/schema/invoicing";
import type { SupportedCurrency } from "@/lib/utils";

/**
 * Standard Indian 15-character GSTIN regex:
 * 2-digit state code + 10-char PAN + 1 entity code + Z + 1 checksum char
 */
export const INDIAN_GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const registeredAddressSchema = z.object({
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(20),
});

export const billingProfileInputSchema = z.object({
  label: z.string().trim().min(2).max(80),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((val) => val === "" || INDIAN_GSTIN_REGEX.test(val), {
      message: "Enter a valid 15-character Indian GSTIN (e.g. 06AAECE1234F1Z5).",
    })
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  legalName: z.string().trim().min(2).max(160),
  registeredAddress: registeredAddressSchema,
  stateCode: z.string().trim().min(2).max(16),
  countryCode: z.string().trim().length(2).default("IN"),
  isDefault: z.boolean().optional().default(false),
});

export type BillingProfileInput = z.infer<typeof billingProfileInputSchema>;

export interface BillingProfileDto {
  id: string;
  label: string;
  gstin: string | null;
  legalName: string;
  registeredAddress: RegisteredAddressSnapshot;
  stateCode: string;
  countryCode: string;
  isDefault: boolean;
  createdAt: string;
}

export interface InvoiceDto {
  id: string;
  invoiceNumber: string;
  financialYear: string;
  orderId: string;
  orderNumber: string;
  invoiceType: InvoiceType;
  taxMode: InvoiceTaxMode;
  sellerGstin: string;
  sellerLegalName: string;
  sellerAddress: string;
  sellerStateCode: string;
  buyerName: string;
  buyerEmail: string;
  buyerGstin: string | null;
  buyerLegalName: string | null;
  buyerRegisteredAddressSnapshot: RegisteredAddressSnapshot | null;
  buyerStateCode: string | null;
  currency: SupportedCurrency;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalMinor: number;
  lineItemsSnapshot: InvoiceLineItemSnapshot[];
  pdfR2Key: string | null;
  issuedAt: string;
  emailedAt: string | null;
}
