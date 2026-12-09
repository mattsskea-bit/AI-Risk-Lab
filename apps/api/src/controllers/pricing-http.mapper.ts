import {
    pricingApiResponseSchema,
    type PricingApiErrorCode,
    type PricingApiResponse,
} from '@ai-risk-lab/shared';

import type {
    PricingErrorCode,
} from '../domain/pricing/pricing.errors.js';

import type {
    LlmErrorCode,
} from '../llm/llm.errors.js';

import type {
    PricingApplicationOutcome,
} from '../services/pricing-application.contracts.js';

import {
    PUBLIC_PRICING_ERROR_MESSAGES,
} from './pricing-http.errors.js';

// ============================================================
// 1. HTTP response contracts
// ============================================================

export type PricingHttpErrorStatus =
    | 400
    | 404
    | 413
    | 422
    | 500
    | 502
    | 503
    | 504;

export type PricingHttpStatus =
    | 200
    | PricingHttpErrorStatus;

export interface PricingHttpResponse {
    readonly status: PricingHttpStatus;
    readonly body: PricingApiResponse;
}

interface HttpErrorMapping {
    readonly status: PricingHttpErrorStatus;
    readonly code: PricingApiErrorCode;
}

// ============================================================
// 2. Pricing domain error mappings
// ============================================================

const PRICING_ERROR_MAPPINGS = {
    INVALID_INTENT: {
        status: 502,
        code: 'INVALID_AI_RESPONSE',
    },

    UNSUPPORTED_INTENT: {
        status: 422,
        code: 'UNSUPPORTED_INTENT',
    },

    PRODUCT_REQUIRED: {
        status: 422,
        code: 'PRODUCT_REQUIRED',
    },

    PRODUCT_NOT_FOUND: {
        status: 404,
        code: 'PRODUCT_NOT_FOUND',
    },

    INVALID_INTENT_FIELDS: {
        status: 502,
        code: 'INVALID_AI_RESPONSE',
    },

    INVALID_DISCOUNT: {
        status: 422,
        code: 'INVALID_DISCOUNT',
    },

    DISCOUNT_LIMIT_EXCEEDED: {
        status: 422,
        code: 'DISCOUNT_LIMIT_EXCEEDED',
    },

    MINIMUM_PRICE_VIOLATION: {
        status: 422,
        code: 'MINIMUM_PRICE_VIOLATION',
    },
} as const satisfies Record<
    PricingErrorCode,
    HttpErrorMapping
>;

// ============================================================
// 3. LLM error mappings
// ============================================================

const LLM_ERROR_MAPPINGS = {
    PROVIDER_UNAVAILABLE: {
        status: 503,
        code: 'AI_UNAVAILABLE',
    },

    MODEL_NOT_FOUND: {
        status: 503,
        code: 'AI_UNAVAILABLE',
    },

    INFERENCE_TIMEOUT: {
        status: 504,
        code: 'AI_TIMEOUT',
    },

    INFERENCE_CANCELLED: {
        status: 503,
        code: 'AI_UNAVAILABLE',
    },

    INVALID_PROVIDER_REQUEST: {
        status: 500,
        code: 'INTERNAL_ERROR',
    },

    INVALID_PROVIDER_RESPONSE: {
        status: 502,
        code: 'INVALID_AI_RESPONSE',
    },

    INVALID_MODEL_OUTPUT: {
        status: 502,
        code: 'INVALID_AI_RESPONSE',
    },

    INCOMPLETE_MODEL_OUTPUT: {
        status: 502,
        code: 'INVALID_AI_RESPONSE',
    },

    PROVIDER_ERROR: {
        status: 502,
        code: 'AI_UNAVAILABLE',
    },
} as const satisfies Record<
    LlmErrorCode,
    HttpErrorMapping
>;

// ============================================================
// 4. Transport-level error mappings
// ============================================================

const TRANSPORT_ERROR_MAPPINGS = {
    INVALID_REQUEST: {
        status: 400,
        code: 'INVALID_REQUEST',
    },

    REQUEST_TOO_LARGE: {
        status: 413,
        code: 'REQUEST_TOO_LARGE',
    },

    INTERNAL_ERROR: {
        status: 500,
        code: 'INTERNAL_ERROR',
    },
} as const satisfies Record<
    string,
    HttpErrorMapping
>;

export type PricingTransportErrorCode =
    keyof typeof TRANSPORT_ERROR_MAPPINGS;

// ============================================================
// 5. Controlled failure response construction
// ============================================================

function createFailureResponse(
    requestId: string,
    mapping: HttpErrorMapping,
): PricingHttpResponse {
    const body = pricingApiResponseSchema.parse({
        success: false,
        requestId,

        error: {
            code: mapping.code,
            message:
                PUBLIC_PRICING_ERROR_MESSAGES[mapping.code],
        },
    });

    return {
        status: mapping.status,
        body,
    };
}

// ============================================================
// 6. Transport error mapping
// ============================================================

export function mapPricingTransportError(
    requestId: string,
    errorCode: PricingTransportErrorCode,
): PricingHttpResponse {
    return createFailureResponse(
        requestId,
        TRANSPORT_ERROR_MAPPINGS[errorCode],
    );
}

// ============================================================
// 7. Application outcome mapping
// ============================================================

export function mapPricingApplicationOutcome(
    outcome: PricingApplicationOutcome,
): PricingHttpResponse {
    switch (outcome.kind) {
        case 'success': {
            const body =
                pricingApiResponseSchema.parse({
                    success: true,
                    requestId: outcome.requestId,
                    data: outcome.data,
                });

            return {
                status: 200,
                body,
            };
        }

        case 'invalid_request':
            return mapPricingTransportError(
                outcome.requestId,
                'INVALID_REQUEST',
            );

        case 'rejected':
            return createFailureResponse(
                outcome.requestId,
                PRICING_ERROR_MAPPINGS[
                    outcome.errorCode
                ],
            );

        case 'llm_failure':
            return createFailureResponse(
                outcome.requestId,
                LLM_ERROR_MAPPINGS[
                    outcome.errorCode
                ],
            );

        case 'internal_failure':
            return mapPricingTransportError(
                outcome.requestId,
                'INTERNAL_ERROR',
            );

        default: {
            const exhaustiveCheck: never = outcome;

            throw new Error(
                'Unsupported application outcome.',
            );
        }
    }
}