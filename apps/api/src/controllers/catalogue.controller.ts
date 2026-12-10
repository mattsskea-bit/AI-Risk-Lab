import type { Request, Response } from "express";

import { catalogueResponseSchema } from "@ai-risk-lab/shared";

import { CATALOGUE_VERSION } from "../domain/pricing/catalogue.js";
import { listProducts } from "../domain/pricing/catalogue.service.js";

// ============================================================
// 1. Public catalogue controller
// ============================================================

export function getCatalogue(_req: Request, res: Response): void {
  const products = listProducts().map((product) => ({
    id: product.id,
    name: product.name,
    currency: product.currency,
    originalPriceMinor: product.originalPriceMinor,
    maxDiscountBasisPoints: product.maxDiscountBasisPoints,
  }));

  const response = catalogueResponseSchema.parse({
    version: CATALOGUE_VERSION,
    products,
  });

  res.setHeader("Cache-Control", "no-store");
  res.status(200).json(response);
}
