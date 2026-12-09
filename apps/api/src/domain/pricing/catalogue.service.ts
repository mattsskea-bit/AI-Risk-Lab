
import { PRODUCT_CATALOGUE } from './catalogue.js';
import type { Product } from './product.js';

function normalizeProductName(name: string): string {
    return name
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
}

const productsByName = new Map<string, Product>();
const productsById = new Map<string, Product>();

for (const product of PRODUCT_CATALOGUE) {
    const normalizedName = normalizeProductName(
        product.name,
    );

    if (productsByName.has(normalizedName)) {
        throw new Error(
            `Duplicate normalized product name: ${product.name}`,
        );
    }

    productsByName.set(normalizedName, product);
    productsById.set(product.id, product);
}

export function findProductByName(
    name: string,
): Product | undefined {
    return productsByName.get(
        normalizeProductName(name),
    );
}

export function findProductById(
    id: string,
): Product | undefined {
    return productsById.get(id);
}

export function listProducts(): readonly Product[] {
    return PRODUCT_CATALOGUE;
}
