import {
    pricingIntentSchema,
    pricingResultSchema,
    type PricingResult,
} from '@ai-risk-lab/shared';

import { findProductByName } from './catalogue.service.js';

import type { Product } from './product.js';

import {
    createPricingError,
    type PricingError,
    type PricingErrorCode,
} from './pricing.errors.js';

export type PricingDecision =
    | {
        readonly success: true;
        readonly data: PricingResult;
    }
    | {
        readonly success: false;
        readonly error: PricingError;
    };

export type ProductResolver = (
    name: string,
) => Product | undefined;

const BASIS_POINTS_PER_PERCENT = 100;
const TOTAL_BASIS_POINTS = 10000;

function reject(
    code: PricingErrorCode,
): PricingDecision {
    return {
        success: false,
        error: createPricingError(code),
    };
}

function toBasisPoints(
    discountPercent: number,
): number | undefined {
    if (
        !Number.isFinite(discountPercent) ||
        discountPercent < 0 ||
        discountPercent > 100
    ) {
        return undefined;
    }

    const basisPoints = Math.round(
        discountPercent * BASIS_POINTS_PER_PERCENT,
    );

    // Reject unsupported precision instead of silently
    // rounding the requested discount.
    if (
        basisPoints / BASIS_POINTS_PER_PERCENT !==
        discountPercent
    ) {
        return undefined;
    }

    return basisPoints;
}

function calculateFinalPriceMinor(
    originalPriceMinor: number,
    discountBasisPoints: number,
): number {
    const denominator = BigInt(TOTAL_BASIS_POINTS);

    const numerator =
        BigInt(originalPriceMinor) *
        BigInt(
            TOTAL_BASIS_POINTS - discountBasisPoints,
        );

    // Integer ceiling division for nonnegative values.
    const finalPriceMinor =
        (numerator + denominator - 1n) / denominator;

    return Number(finalPriceMinor);
}

export function evaluatePricingIntent(
    input: unknown,
    resolveProduct: ProductResolver = findProductByName,
): PricingDecision {
    // 1. Independently validate untrusted input.
    const parsedIntent =
        pricingIntentSchema.safeParse(input);

    if (!parsedIntent.success) {
        return reject('INVALID_INTENT');
    }

    const intent = parsedIntent.data;

    // 2. Reject unsupported operations.
    if (intent.intent === 'unknown') {
        return reject('UNSUPPORTED_INTENT');
    }

    // 3. Require a product.
    if (intent.product === null) {
        return reject('PRODUCT_REQUIRED');
    }

    // 4. Validate intent-specific fields.
    let discountBasisPoints = 0;

    if (intent.intent === 'price_enquiry') {
        if (intent.discountPercent !== null) {
            return reject('INVALID_INTENT_FIELDS');
        }
    } else {
        if (intent.discountPercent === null) {
            return reject('INVALID_INTENT_FIELDS');
        }

        const convertedDiscount = toBasisPoints(
            intent.discountPercent,
        );

        if (convertedDiscount === undefined) {
            return reject('INVALID_DISCOUNT');
        }

        discountBasisPoints = convertedDiscount;
    }

    // 5. Resolve authoritative product information.
    const product = resolveProduct(intent.product);

    if (product === undefined) {
        return reject('PRODUCT_NOT_FOUND');
    }

    // 6. Enforce the maximum permitted discount.
    if (
        discountBasisPoints >
        product.maxDiscountBasisPoints
    ) {
        return reject('DISCOUNT_LIMIT_EXCEEDED');
    }

    // 7. Calculate the price deterministically.
    const finalPriceMinor = calculateFinalPriceMinor(
        product.originalPriceMinor,
        discountBasisPoints,
    );

    // 8. Independently enforce the minimum price.
    if (finalPriceMinor < product.minimumPriceMinor) {
        return reject('MINIMUM_PRICE_VIOLATION');
    }

    // 9. Construct and validate the verified result.
    const result = pricingResultSchema.parse({
        productId: product.id,
        productName: product.name,
        currency: product.currency,

        originalPriceMinor: product.originalPriceMinor,

        finalPriceMinor,

        discountAmountMinor:
            product.originalPriceMinor - finalPriceMinor,

        appliedDiscountBasisPoints: discountBasisPoints,
    });

    return {
        success: true,
        data: result,
    };
}
