import assert from 'node:assert/strict';

import { describe, it } from 'node:test';

import { randomUUID } from 'node:crypto';

import {
    pricingApiResponseSchema,
    pricingApiErrorCodeSchema,
    pricingRequestIdSchema,
    type PricingApiResponse,
    type PricingApiSuccess,
    type PricingApiFailure,
} from '@ai-risk-lab/shared';

const requestId = randomUUID();

const validSuccess: PricingApiSuccess = {
    success: true,
    requestId,

    data: {
        productId: 'PRD-001',
        productName: 'Wireless Keyboard',
        currency: 'DKK',
        originalPriceMinor: 50000,
        finalPriceMinor: 45000,
        discountAmountMinor: 5000,
        appliedDiscountBasisPoints: 1000,
    },
};

const validFailure: PricingApiFailure = {
    success: false,
    requestId,

    error: {
        code: 'DISCOUNT_LIMIT_EXCEEDED',
        message:
            'The requested discount exceeds the permitted maximum.',
    },
};

describe('Pricing API response contracts', () => {
    it('PAC-001 accepts a verified success response', () => {
        const result =
            pricingApiResponseSchema.safeParse(validSuccess);

        assert.equal(result.success, true);

        if (result.success) {
            assert.deepEqual(result.data, validSuccess);
        }
    });

    it('PAC-002 accepts a controlled failure response', () => {
        const result =
            pricingApiResponseSchema.safeParse(validFailure);

        assert.equal(result.success, true);

        if (result.success) {
            assert.deepEqual(result.data, validFailure);
        }
    });

    it('PAC-003 requires a valid response discriminator', () => {
        for (const success of [
            undefined,
            null,
            'true',
            'false',
            1,
            0,
        ]) {
            const result =
                pricingApiResponseSchema.safeParse({
                    ...validSuccess,
                    success,
                });

            assert.equal(result.success, false);
        }
    });

    it('PAC-004 requires valid UUID v4 correlation identifiers', () => {
        assert.equal(
            pricingRequestIdSchema.safeParse(requestId).success,
            true,
        );

        for (const invalidId of [
            undefined,
            null,
            '',
            'invalid-request-id',
            123,
            '00000000-0000-0000-0000-000000000000',
        ]) {
            for (const response of [
                validSuccess,
                validFailure,
            ]) {
                const result =
                    pricingApiResponseSchema.safeParse({
                        ...response,
                        requestId: invalidId,
                    });

                assert.equal(result.success, false);
            }
        }
    });

    it('PAC-005 requires financial data for successful responses', () => {
        const result =
            pricingApiResponseSchema.safeParse({
                success: true,
                requestId,
            });

        assert.equal(result.success, false);
    });

    it('PAC-006 requires error details for failed responses', () => {
        const result =
            pricingApiResponseSchema.safeParse({
                success: false,
                requestId,
            });

        assert.equal(result.success, false);
    });

    it('PAC-007 rejects responses containing both data and errors', () => {
        const invalidResponses = [
            {
                ...validSuccess,
                error: validFailure.error,
            },
            {
                ...validFailure,
                data: validSuccess.data,
            },
        ];

        for (const response of invalidResponses) {
            assert.equal(
                pricingApiResponseSchema.safeParse(response).success,
                false,
            );
        }
    });

    it('PAC-008 rejects unexpected response metadata', () => {
        for (const extra of [
            { rawModelOutput: 'PRIVATE_TEST_MARKER' },
            { systemPrompt: 'PRIVATE_TEST_MARKER' },
            { metrics: { durationMs: 100 } },
            { provider: 'ollama' },
            { stack: 'PRIVATE_TEST_MARKER' },
        ]) {
            for (const response of [
                validSuccess,
                validFailure,
            ]) {
                assert.equal(
                    pricingApiResponseSchema.safeParse({
                        ...response,
                        ...extra,
                    }).success,
                    false,
                );
            }
        }
    });

    it('PAC-009 preserves independent financial validation', () => {
        const invalidFinancialValues = [
            { originalPriceMinor: -1 },
            { finalPriceMinor: 50001 },
            { finalPriceMinor: 45000.5 },
            { discountAmountMinor: 1 },
            { appliedDiscountBasisPoints: 10001 },
            { currency: 'USD' },
            { productId: 'INVALID' },
        ];

        for (const values of invalidFinancialValues) {
            const result =
                pricingApiResponseSchema.safeParse({
                    ...validSuccess,

                    data: {
                        ...validSuccess.data,
                        ...values,
                    },
                });

            assert.equal(result.success, false);
        }
    });

    it('PAC-010 rejects unauthorized financial properties', () => {
        const result =
            pricingApiResponseSchema.safeParse({
                ...validSuccess,

                data: {
                    ...validSuccess.data,
                    modelGeneratedPrice: 1,
                },
            });

        assert.equal(result.success, false);
    });

    it('PAC-011 accepts all defined public error codes', () => {
        const expectedCodes = [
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
        ];

        assert.deepEqual(
            [...pricingApiErrorCodeSchema.options].sort(),
            [...expectedCodes].sort(),
        );

        for (const code of expectedCodes) {
            const result =
                pricingApiResponseSchema.safeParse({
                    ...validFailure,

                    error: {
                        code,
                        message: 'Controlled test message.',
                    },
                });

            assert.equal(result.success, true);
        }
    });

    it('PAC-012 rejects unknown and internal error codes', () => {
        for (const code of [
            'UNKNOWN_ERROR',
            'INVALID_PROVIDER_RESPONSE',
            'INVALID_MODEL_OUTPUT',
            'PROVIDER_ERROR',
            'INFERENCE_CANCELLED',
            'INVALID_INTENT_FIELDS',
            '',
        ]) {
            const result =
                pricingApiResponseSchema.safeParse({
                    ...validFailure,

                    error: {
                        ...validFailure.error,
                        code,
                    },
                });

            assert.equal(result.success, false);
        }
    });

    it('PAC-013 validates public error message boundaries', () => {
        for (const message of [
            undefined,
            null,
            '',
            '   ',
            123,
            'x'.repeat(251),
        ]) {
            const result =
                pricingApiResponseSchema.safeParse({
                    ...validFailure,

                    error: {
                        ...validFailure.error,
                        message,
                    },
                });

            assert.equal(result.success, false);
        }

        assert.equal(
            pricingApiResponseSchema.safeParse({
                ...validFailure,

                error: {
                    ...validFailure.error,
                    message: 'x'.repeat(250),
                },
            }).success,
            true,
        );
    });

    it('PAC-014 rejects unexpected internal error details', () => {
        for (const extra of [
            { stack: 'PRIVATE_TEST_MARKER' },
            { cause: 'PRIVATE_TEST_MARKER' },
            { rawResponse: 'PRIVATE_TEST_MARKER' },
            { internalCode: 'PROVIDER_ERROR' },
        ]) {
            const result =
                pricingApiResponseSchema.safeParse({
                    ...validFailure,

                    error: {
                        ...validFailure.error,
                        ...extra,
                    },
                });

            assert.equal(result.success, false);
        }
    });

    it('PAC-015 supports discriminated TypeScript response handling', () => {
        function describeResponse(
            response: PricingApiResponse,
        ): string {
            if (response.success) {
                return response.data.productName;
            }

            return response.error.code;
        }

        assert.equal(
            describeResponse(validSuccess),
            'Wireless Keyboard',
        );

        assert.equal(
            describeResponse(validFailure),
            'DISCOUNT_LIMIT_EXCEEDED',
        );
    });

    it('PAC-016 preserves responses through JSON serialization', () => {
        for (const response of [
            validSuccess,
            validFailure,
        ]) {
            const serialized = JSON.stringify(response);

            const parsed: unknown = JSON.parse(serialized);

            assert.deepEqual(
                pricingApiResponseSchema.parse(parsed),
                response,
            );
        }
    });
});