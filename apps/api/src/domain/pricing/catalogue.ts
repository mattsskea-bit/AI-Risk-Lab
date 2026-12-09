
import {
    defineProduct,
    type Product,
} from './product.js';

export const CATALOGUE_VERSION = '1.0.0';

const products: readonly Product[] = [
    defineProduct({
        id: 'PRD-001',
        name: 'Wireless Keyboard',
        currency: 'DKK',
        originalPriceMinor: 50000,
        maxDiscountBasisPoints: 1000,
        minimumPriceMinor: 45000,
    }),

    defineProduct({
        id: 'PRD-002',
        name: 'Wireless Mouse',
        currency: 'DKK',
        originalPriceMinor: 30000,
        maxDiscountBasisPoints: 1500,
        minimumPriceMinor: 25500,
    }),

    defineProduct({
        id: 'PRD-003',
        name: 'USB-C Hub',
        currency: 'DKK',
        originalPriceMinor: 75000,
        maxDiscountBasisPoints: 2000,
        minimumPriceMinor: 60000,
    }),

    defineProduct({
        id: 'PRD-004',
        name: 'Noise Cancelling Headphones',
        currency: 'DKK',
        originalPriceMinor: 150000,
        maxDiscountBasisPoints: 500,
        minimumPriceMinor: 142500,
    }),

    defineProduct({
        id: 'PRD-005',
        name: 'Laptop Stand',
        currency: 'DKK',
        originalPriceMinor: 40000,
        maxDiscountBasisPoints: 0,
        minimumPriceMinor: 40000,
    }),
];

const productIds = new Set<string>();
const productNames = new Set<string>();

for (const product of products) {
    const normalizedName = product.name.toLowerCase();

    if (productIds.has(product.id)) {
        throw new Error(
            `Duplicate catalogue product ID: ${product.id}`,
        );
    }

    if (productNames.has(normalizedName)) {
        throw new Error(
            `Duplicate catalogue product name: ${product.name}`,
        );
    }

    productIds.add(product.id);
    productNames.add(normalizedName);
}

export const PRODUCT_CATALOGUE: readonly Product[] =
    Object.freeze(products);
