import type { CatalogueProduct, CatalogueResponse } from "@ai-risk-lab/shared";

export function createCatalogueProduct(): CatalogueProduct {
  return {
    id: "PRD-001",
    name: "Wireless Keyboard",
    currency: "DKK",
    originalPriceMinor: 50000,
    maxDiscountBasisPoints: 1000,
  };
}

export function createCatalogueResponse(): CatalogueResponse {
  return {
    version: "1.0.0",
    products: [
      createCatalogueProduct(),
      {
        id: "PRD-002",
        name: "Wireless Mouse",
        currency: "DKK",
        originalPriceMinor: 30000,
        maxDiscountBasisPoints: 1500,
      },
    ],
  };
}
