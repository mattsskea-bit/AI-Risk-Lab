import { z } from 'zod';

import {
    pricingResultSchema,
} from './pricing.contract.js';

// ============================================================
// 1. Request correlation contract
// ============================================================

export const pricingRequestIdSchema = z.uuidv4();

export type PricingRequestId = z.infer<
    typeof pricingRequestIdSchema
>;

// ============================================================
// 2. Public API error codes
// ============================================================

export const pricingApiErrorCodeSchema = z.enum([
    'INVALID_REQUEST',
    'PRODUCT_NOT_FOUND',
    'REQUEST_TOO_LARGE',
    'UNSUPPORTED_INTENT',
    'PRODUCT_REQUIRED',
    'INVALID_DISCOUNT',
    'DISCOUNT_LIMIT_EXCEEDED',
    'MINIMUM_PRICE_VIOLATION',
    'INTERNAL_ERROR',
    'INVALID_AI_RESPONSE',
    'AI_UNAVAILABLE',
    'AI_TIMEOUT',
]);

export type PricingApiErrorCode = z.infer<
    typeof pricingApiErrorCodeSchema
>;

// ============================================================
// 3. Public API error contract
// ============================================================

export const pricingApiErrorSchema = z
    .object({
        code: pricingApiErrorCodeSchema,

        message: z.string()
            .trim()
            .min(1)
            .max(250),
    })
    .strict();

export type PricingApiError = z.infer<
    typeof pricingApiErrorSchema
>;

// ============================================================
// 4. Successful pricing response
// ============================================================

export const pricingApiSuccessSchema = z
    .object({
        success: z.literal(true),

        requestId: pricingRequestIdSchema,

        data: pricingResultSchema,
    })
    .strict();

export type PricingApiSuccess = z.infer<
    typeof pricingApiSuccessSchema
>;

// ============================================================
// 5. Failed pricing response
// ============================================================

export const pricingApiFailureSchema = z
    .object({
        success: z.literal(false),

        requestId: pricingRequestIdSchema,

        error: pricingApiErrorSchema,
    })
    .strict();

export type PricingApiFailure = z.infer<
    typeof pricingApiFailureSchema
>;

// ============================================================
// 6. Unified pricing API response
// ============================================================

export const pricingApiResponseSchema =
    z.discriminatedUnion('success', [
        pricingApiSuccessSchema,
        pricingApiFailureSchema,
    ]);

export type PricingApiResponse = z.infer<
    typeof pricingApiResponseSchema
>;