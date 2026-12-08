
import {
    currencySchema,
    moneyMinorSchema,
    discountBasisPointsSchema,
    type Currency,
} from '@ai-risk-lab/shared';

export interface Product {
    readonly id: string;
    readonly name: string;
    readonly currency: Currency;
    readonly originalPriceMinor: number;
    readonly maxDiscountBasisPoints: number;
    readonly minimumPriceMinor: number;
}

export function defineProduct(product: Product): Product {
    if (!/^PRD-\d{3}$/.test(product.id)) {
        throw new Error('Invalid product identifier.');
    }

    if (
        product.name.trim().length === 0 ||
        product.name.length > 100 ||
        product.name !== product.name.trim()
    ) {
        throw new Error('Invalid product name.');
    }

    currencySchema.parse(product.currency);

    moneyMinorSchema.parse(product.originalPriceMinor);

    moneyMinorSchema.parse(product.minimumPriceMinor);

    discountBasisPointsSchema.parse(
        product.maxDiscountBasisPoints,
    );

    if (product.originalPriceMinor <= 0) {
        throw new Error('Original price must be positive.');
    }

    if (product.minimumPriceMinor > product.originalPriceMinor) {
        throw new Error(
            'Minimum price cannot exceed original price.',
        );
    }

    return Object.freeze({ ...product });
}
