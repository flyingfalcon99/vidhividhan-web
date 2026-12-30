import { z } from "zod";
import type {
  AddressSnapshot,
  OrderStatus,
  PaymentProviderName,
  TaxBreakdown,
} from "@/db/schema/commerce";
import type { CatalogArchetype } from "@/db/schema/catalog";
import type { SupportedCurrency } from "@/lib/utils";

import { INDIAN_GSTIN_REGEX, registeredAddressSchema } from "@/modules/invoicing/invoicing.types";
import type { RegisteredAddressSnapshot } from "@/db/schema/invoicing";

export const INDIAN_STATES: ReadonlyArray<{ code: string; name: string }> = [
  { code: "DL", name: "Delhi" },
  { code: "HR", name: "Haryana" },
  { code: "MH", name: "Maharashtra" },
  { code: "KA", name: "Karnataka" },
  { code: "UP", name: "Uttar Pradesh" },
  { code: "GJ", name: "Gujarat" },
  { code: "TN", name: "Tamil Nadu" },
  { code: "TG", name: "Telangana" },
  { code: "WB", name: "West Bengal" },
  { code: "RJ", name: "Rajasthan" },
  { code: "MP", name: "Madhya Pradesh" },
  { code: "PB", name: "Punjab" },
  { code: "KL", name: "Kerala" },
  { code: "BR", name: "Bihar" },
  { code: "UK", name: "Uttarakhand" },
  { code: "OR", name: "Odisha" },
  { code: "AP", name: "Andhra Pradesh" },
  { code: "AS", name: "Assam" },
  { code: "OTHER", name: "Other Indian State / UT" },
];

export const addressSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(24),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  stateCode: z.string().trim().min(2).max(16),
  postalCode: z.string().trim().min(3).max(20),
  countryCode: z.string().trim().length(2).default("IN"),
});

export const createCheckoutSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email(),
  customerPhone: z.string().trim().min(7).max(24).optional(),
  billingStateCode: z.string().trim().min(2).max(16).optional(),
  billingProfileId: z.string().trim().min(1).optional(),
  buyerGstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || INDIAN_GSTIN_REGEX.test(v), {
      message: "Enter a valid 15-character Indian GSTIN.",
    })
    .optional(),
  buyerLegalName: z.string().trim().max(160).optional(),
  buyerRegisteredAddress: registeredAddressSchema.optional(),
  shippingAddress: addressSchema.optional(),
  prasadamAddress: addressSchema.optional(),
});

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  provider: z.enum(["razorpay", "simulated"]),
  providerOrderId: z.string().min(1),
  providerPaymentId: z.string().min(1),
  signature: z.string().min(1),
});

export interface OrderItemDto {
  id: string;
  itemId: string;
  variantId: string;
  archetype: CatalogArchetype;
  title: string;
  variantName: string;
  sku: string;
  hsnSacCode: string | null;
  gstRateBps: number;
  unitPriceMinor: number;
  quantity: number;
  lineTotalMinor: number;
  taxMinor: number;
}

export interface OrderDetailDto {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  currency: SupportedCurrency;
  fxRateScaled: number;
  subtotalMinor: number;
  discountMinor: number;
  shippingMinor: number;
  taxMinor: number;
  totalMinor: number;
  taxBreakdown: TaxBreakdown;
  couponCode: string | null;
  shippingAddress: AddressSnapshot | null;
  prasadamAddress?: AddressSnapshot | null;
  billingProfileId?: string | null;
  buyerGstin?: string | null;
  buyerLegalName?: string | null;
  buyerRegisteredAddress?: RegisteredAddressSnapshot | null;
  billingStateCode: string | null;
  requiresShipping: boolean;
  status: OrderStatus;
  paymentProvider: PaymentProviderName;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  paidAt: string | null;
  createdAt: string;
  items: OrderItemDto[];
}
