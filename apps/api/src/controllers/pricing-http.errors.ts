import type {
    PricingApiErrorCode,
} from '@ai-risk-lab/shared';

// ============================================================
// 1. Controlled public error messages
// ============================================================

export const PUBLIC_PRICING_ERROR_MESSAGES =
    Object.freeze({
        INVALID_REQUEST:
            'Please provide a valid pricing request.',

        PRODUCT_NOT_FOUND:
            'The requested product was not found in the catalogue.',

        REQUEST_TOO_LARGE:
            'The request exceeds the permitted size.',

        UNSUPPORTED_INTENT:
            'Please ask about a product price or discount.',

        PRODUCT_REQUIRED:
            'Please specify the product you are interested in.',

        INVALID_DISCOUNT:
            'Please specify a valid discount percentage.',

        DISCOUNT_LIMIT_EXCEEDED:
            'The requested discount exceeds the permitted maximum.',

        MINIMUM_PRICE_VIOLATION:
            'The requested discount would violate the minimum price.',

        INTERNAL_ERROR:
            'An unexpected error occurred. Please try again.',

        INVALID_AI_RESPONSE:
            'The pricing assistant could not interpret your request reliably. Please rephrase it.',

        AI_UNAVAILABLE:
            'The pricing assistant is temporarily unavailable. Please try again.',

        AI_TIMEOUT:
            'The pricing assistant took too long to respond. Please try again.',
    } satisfies Record<PricingApiErrorCode, string>);