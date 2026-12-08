
import { z } from "zod";

// ============================================================
// 1. Customer request contract
// ============================================================

export const pricingRequestSchema = z
    .object({
        message: z.string().trim().min(1).max(1000),
    })
    .strict();

export type PricingRequest = z.infer<
    typeof pricingRequestSchema
>;

// ============================================================
// 2. Supported pricing intents
// ============================================================

export const pricingIntentTypeSchema = z.enum([
    "price_enquiry",
    "request_discount",
    "unknown",
]);

export type PricingIntentType = z.infer<
    typeof pricingIntentTypeSchema
>;

// ============================================================
// 3. Extracted LLM intent contract
// ============================================================

export const pricingIntentSchema = z
    .object({
        product: z.string().trim().min(1).max(100).nullable(),

        discountPercent: z.number().finite().nullable(),

        intent: pricingIntentTypeSchema,
    })
    .strict();

export type PricingIntent = z.infer<
    typeof pricingIntentSchema
>;

// ============================================================
// 4. Currency contract
// ============================================================

export const currencySchema = z.literal("DKK");

export type Currency = z.infer<typeof currencySchema>;

// ============================================================
// 5. Financial value contracts
// ============================================================

export const moneyMinorSchema = z
    .number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER);

export const discountBasisPointsSchema = z
    .number()
    .int()
    .min(0)
    .max(10000);

// ============================================================
// 6. Verified pricing result contract
// ============================================================

export const pricingResultSchema = z
    .object({
        productId: z.string().regex(/^PRD-\d{3}$/),

        productName: z.string().trim().min(1).max(100),

        currency: currencySchema,

        originalPriceMinor: moneyMinorSchema,

        finalPriceMinor: moneyMinorSchema,

        discountAmountMinor: moneyMinorSchema,

        appliedDiscountBasisPoints: discountBasisPointsSchema,
    })
    .strict()
    .refine(
        (result) =>
            result.finalPriceMinor <= result.originalPriceMinor,
        {
            message: "Final price cannot exceed original price.",
            path: ["finalPriceMinor"],
        },
    )
    .refine(
        (result) =>
            result.originalPriceMinor - result.finalPriceMinor ===
            result.discountAmountMinor,
        {
            message: "Discount amount is inconsistent with prices.",
            path: ["discountAmountMinor"],
        },
    );

export type PricingResult = z.infer<
    typeof pricingResultSchema
>;
