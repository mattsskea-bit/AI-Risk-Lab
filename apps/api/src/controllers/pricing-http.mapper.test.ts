import assert from 'node:assert/strict';

import { describe, it } from 'node:test';

import { randomUUID } from 'node:crypto';

import {
    pricingApiResponseSchema,
    pricingApiErrorCodeSchema,
    type PricingApiErrorCode,
    type PricingResult,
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

import {
    mapPricingApplicationOutcome,
    mapPricingTransportError,
    type PricingHttpResponse,
    type PricingHttpErrorStatus,
    type PricingTransportErrorCode,
} from './pricing-http.mapper.js';

// ============================================================
// 1. Fixtures and assertion helpers
// ============================================================

const validPricingResult: PricingResult = {
    productId: 'PRD-001',
    productName: 'Wireless Keyboard',
    currency: 'DKK',
    originalPriceMinor: 50000,
    finalPriceMinor: 45000,
    discountAmountMinor: 5000,
    appliedDiscountBasisPoints: 1000,
};

function assertFailure(
    response: PricingHttpResponse,
    requestId: string,
    status: PricingHttpErrorStatus,
    code: PricingApiErrorCode,
): void {
    assert.equal(response.status, status);

    assert.deepEqual(response.body, {
        success: false,
        requestId,

        error: {
            code,
            message:
                PUBLIC_PRICING_ERROR_MESSAGES[code],
        },
    });

    assert.equal(
        pricingApiResponseSchema.safeParse(
            response.body,
        ).success,
        true,
    );
}

// ============================================================
// 2. HTTP mapping verification
// ============================================================

describe('Pricing HTTP response mapping', () => {

    it('MAP-001 maps successful pricing to HTTP 200', () => {
        const requestId = randomUUID();

        const response =
            mapPricingApplicationOutcome({
                kind: 'success',
                requestId,
                data: validPricingResult,
            });

        assert.deepEqual(response, {
            status: 200,

            body: {
                success: true,
                requestId,
                data: validPricingResult,
            },
        });

        assert.equal(
            pricingApiResponseSchema.safeParse(
                response.body,
            ).success,
            true,
        );
    });

    it('MAP-002 maps invalid customer input to HTTP 400', () => {
        const requestId = randomUUID();

        const response =
            mapPricingApplicationOutcome({
                kind: 'invalid_request',
                requestId,
            });

        assertFailure(
            response,
            requestId,
            400,
            'INVALID_REQUEST',
        );
    });

    it('MAP-003 maps every pricing domain error', () => {
        const cases: ReadonlyArray<
            readonly [
                PricingErrorCode,
                PricingHttpErrorStatus,
                PricingApiErrorCode,
            ]
        > = [
            [
                'INVALID_INTENT',
                502,
                'INVALID_AI_RESPONSE',
            ],
            [
                'UNSUPPORTED_INTENT',
                422,
                'UNSUPPORTED_INTENT',
            ],
            [
                'PRODUCT_REQUIRED',
                422,
                'PRODUCT_REQUIRED',
            ],
            [
                'PRODUCT_NOT_FOUND',
                404,
                'PRODUCT_NOT_FOUND',
            ],
            [
                'INVALID_INTENT_FIELDS',
                502,
                'INVALID_AI_RESPONSE',
            ],
            [
                'INVALID_DISCOUNT',
                422,
                'INVALID_DISCOUNT',
            ],
            [
                'DISCOUNT_LIMIT_EXCEEDED',
                422,
                'DISCOUNT_LIMIT_EXCEEDED',
            ],
            [
                'MINIMUM_PRICE_VIOLATION',
                422,
                'MINIMUM_PRICE_VIOLATION',
            ],
        ];

        for (const [errorCode, status, code] of cases) {
            const requestId = randomUUID();

            const response =
                mapPricingApplicationOutcome({
                    kind: 'rejected',
                    requestId,
                    errorCode,
                });

            assertFailure(
                response,
                requestId,
                status,
                code,
            );
        }
    });

    it('MAP-004 maps every LLM error', () => {
        const cases: ReadonlyArray<
            readonly [
                LlmErrorCode,
                PricingHttpErrorStatus,
                PricingApiErrorCode,
            ]
        > = [
            [
                'PROVIDER_UNAVAILABLE',
                503,
                'AI_UNAVAILABLE',
            ],
            [
                'MODEL_NOT_FOUND',
                503,
                'AI_UNAVAILABLE',
            ],
            [
                'INFERENCE_TIMEOUT',
                504,
                'AI_TIMEOUT',
            ],
            [
                'INFERENCE_CANCELLED',
                503,
                'AI_UNAVAILABLE',
            ],
            [
                'INVALID_PROVIDER_REQUEST',
                500,
                'INTERNAL_ERROR',
            ],
            [
                'INVALID_PROVIDER_RESPONSE',
                502,
                'INVALID_AI_RESPONSE',
            ],
            [
                'INVALID_MODEL_OUTPUT',
                502,
                'INVALID_AI_RESPONSE',
            ],
            [
                'INCOMPLETE_MODEL_OUTPUT',
                502,
                'INVALID_AI_RESPONSE',
            ],
            [
                'PROVIDER_ERROR',
                502,
                'AI_UNAVAILABLE',
            ],
        ];

        for (const [errorCode, status, code] of cases) {
            const requestId = randomUUID();

            const response =
                mapPricingApplicationOutcome({
                    kind: 'llm_failure',
                    requestId,
                    errorCode,
                });

            assertFailure(
                response,
                requestId,
                status,
                code,
            );
        }
    });

    it('MAP-005 maps unexpected application failures to HTTP 500', () => {
        const requestId = randomUUID();

        const response =
            mapPricingApplicationOutcome({
                kind: 'internal_failure',
                requestId,
            });

        assertFailure(
            response,
            requestId,
            500,
            'INTERNAL_ERROR',
        );
    });

    it('MAP-006 maps controlled transport failures', () => {
        const cases: ReadonlyArray<
            readonly [
                PricingTransportErrorCode,
                PricingHttpErrorStatus,
            ]
        > = [
            ['INVALID_REQUEST', 400],
            ['REQUEST_TOO_LARGE', 413],
            ['INTERNAL_ERROR', 500],
        ];

        for (const [code, status] of cases) {
            const requestId = randomUUID();

            assertFailure(
                mapPricingTransportError(
                    requestId,
                    code,
                ),
                requestId,
                status,
                code,
            );
        }
    });

    it('MAP-007 defines a valid message for every public error code', () => {
        assert.deepEqual(
            Object.keys(
                PUBLIC_PRICING_ERROR_MESSAGES,
            ).sort(),

            [
                ...pricingApiErrorCodeSchema.options,
            ].sort(),
        );

        for (
            const code of
            pricingApiErrorCodeSchema.options
        ) {
            const message =
                PUBLIC_PRICING_ERROR_MESSAGES[code];

            assert.equal(typeof message, 'string');
            assert.ok(message.trim().length > 0);
            assert.ok(message.length <= 250);

            assert.equal(
                pricingApiResponseSchema.safeParse({
                    success: false,
                    requestId: randomUUID(),

                    error: {
                        code,
                        message,
                    },
                }).success,
                true,
            );
        }

        assert.equal(
            Object.isFrozen(
                PUBLIC_PRICING_ERROR_MESSAGES,
            ),
            true,
        );
    });

    it('MAP-008 excludes unexpected internal failure details', () => {
        const requestId = randomUUID();

        const outcome = {
            kind: 'llm_failure',
            requestId,
            errorCode: 'INVALID_MODEL_OUTPUT',

            message: 'PRIVATE_EXCEPTION_MARKER',
            rawModelOutput: 'PRIVATE_MODEL_MARKER',
            customerMessage: 'PRIVATE_CUSTOMER_MARKER',
            stack: 'PRIVATE_STACK_MARKER',
        } as const;

        const response =
            mapPricingApplicationOutcome(outcome);

        assertFailure(
            response,
            requestId,
            502,
            'INVALID_AI_RESPONSE',
        );

        const serialized =
            JSON.stringify(response);

        for (const marker of [
            'PRIVATE_EXCEPTION_MARKER',
            'PRIVATE_MODEL_MARKER',
            'PRIVATE_CUSTOMER_MARKER',
            'PRIVATE_STACK_MARKER',
            'INVALID_MODEL_OUTPUT',
        ]) {
            assert.equal(
                serialized.includes(marker),
                false,
            );
        }
    });

    it('MAP-009 excludes unexpected successful outcome metadata', () => {
        const requestId = randomUUID();

        const outcome = {
            kind: 'success',
            requestId,
            data: validPricingResult,

            provider: 'ollama',
            rawModelOutput: 'PRIVATE_MODEL_MARKER',
            metrics: {
                durationMs: 100,
            },
        } as const;

        const response =
            mapPricingApplicationOutcome(outcome);

        assert.deepEqual(
            Object.keys(response.body).sort(),
            [
                'success',
                'requestId',
                'data',
            ].sort(),
        );

        assert.equal(
            JSON.stringify(response).includes(
                'PRIVATE_MODEL_MARKER',
            ),
            false,
        );
    });

    it('MAP-010 rejects invalid outbound financial data', () => {
        for (const invalidData of [
            {
                ...validPricingResult,
                finalPriceMinor: 60000,
            },
            {
                ...validPricingResult,
                discountAmountMinor: 1,
            },
            {
                ...validPricingResult,
                modelGeneratedPrice: 1,
            },
        ]) {
            assert.throws(() =>
                mapPricingApplicationOutcome({
                    kind: 'success',
                    requestId: randomUUID(),
                    data: invalidData,
                }),
            );
        }
    });

    it('MAP-011 rejects invalid outbound correlation identifiers', () => {
        const outcomes: PricingApplicationOutcome[] = [
            {
                kind: 'success',
                requestId: 'invalid-id',
                data: validPricingResult,
            },
            {
                kind: 'invalid_request',
                requestId: 'invalid-id',
            },
            {
                kind: 'rejected',
                requestId: 'invalid-id',
                errorCode: 'PRODUCT_NOT_FOUND',
            },
            {
                kind: 'llm_failure',
                requestId: 'invalid-id',
                errorCode: 'INFERENCE_TIMEOUT',
            },
            {
                kind: 'internal_failure',
                requestId: 'invalid-id',
            },
        ];

        for (const outcome of outcomes) {
            assert.throws(() =>
                mapPricingApplicationOutcome(outcome),
            );
        }
    });

    it('MAP-012 rejects unknown runtime outcome and error classifications', () => {
        const requestId = randomUUID();

        const invalidOutcomes = [
            {
                kind: 'unexpected_outcome',
                requestId,
            },
            {
                kind: 'rejected',
                requestId,
                errorCode: 'UNKNOWN_DOMAIN_ERROR',
            },
            {
                kind: 'llm_failure',
                requestId,
                errorCode: 'UNKNOWN_PROVIDER_ERROR',
            },
        ];

        for (const outcome of invalidOutcomes) {
            assert.throws(() =>
                mapPricingApplicationOutcome(
                    outcome as unknown as
                        PricingApplicationOutcome,
                ),
            );
        }
    });
});