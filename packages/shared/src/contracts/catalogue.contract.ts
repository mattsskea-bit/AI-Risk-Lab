import { z } from "zod";

import {
  currencySchema,
  moneyMinorSchema,
  discountBasisPointsSchema,
} from "./pricing.contract.js";

// ============================================================
// 1. Public catalogue product contract
// ============================================================

export const catalogueProductSchema = z
  .object({
    id: z.string().regex(/^PRD-\d{3}$/),
    name: z.string().trim().min(1).max(100),
    currency: currencySchema,
    originalPriceMinor: moneyMinorSchema.positive(),
    maxDiscountBasisPoints: discountBasisPointsSchema,
  })
  .strict();

export type CatalogueProduct = z.infer<typeof catalogueProductSchema>;

// ============================================================
// 2. Public catalogue response contract
// ============================================================

export const catalogueResponseSchema = z
  .object({
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    products: z.array(catalogueProductSchema),
  })
  .strict()
  .refine(
    ({ products }) =>
      new Set(products.map((product) => product.id)).size === products.length,
    {
      message: "Catalogue contains duplicate product identifiers.",
      path: ["products"],
    },
  )
  .refine(
    ({ products }) =>
      new Set(
        products.map((product) =>
          product.name.trim().replace(/\s+/g, " ").toLowerCase(),
        ),
      ).size === products.length,
    {
      message: "Catalogue contains duplicate product names.",
      path: ["products"],
    },
  );

export type CatalogueResponse = z.infer<typeof catalogueResponseSchema>;
