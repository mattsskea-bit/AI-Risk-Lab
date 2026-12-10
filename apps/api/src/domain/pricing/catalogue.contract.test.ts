import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  catalogueProductSchema,
  catalogueResponseSchema,
} from "@ai-risk-lab/shared";

const product = {
  id: "PRD-001",
  name: "Wireless Keyboard",
  currency: "DKK",
  originalPriceMinor: 50000,
  maxDiscountBasisPoints: 1000,
};

const catalogue = {
  version: "1.0.0",
  products: [product],
};

describe("Catalogue contracts", () => {
  it("CAT-C001: accepts a valid product", () => {
    assert.equal(catalogueProductSchema.safeParse(product).success, true);
  });

  it("CAT-C002: accepts a valid catalogue", () => {
    assert.equal(catalogueResponseSchema.safeParse(catalogue).success, true);
  });

  it("CAT-C003: accepts an empty catalogue", () => {
    assert.equal(
      catalogueResponseSchema.safeParse({
        ...catalogue,
        products: [],
      }).success,
      true,
    );
  });

  const invalidProducts = [
    ["CAT-C004: invalid product identifier", { id: "INVALID" }],
    ["CAT-C005: empty product name", { name: "" }],
    ["CAT-C006: unsupported currency", { currency: "USD" }],
    ["CAT-C007: negative price", { originalPriceMinor: -1 }],
    ["CAT-C008: zero price", { originalPriceMinor: 0 }],
    ["CAT-C009: fractional minor units", { originalPriceMinor: 500.5 }],
    [
      "CAT-C010: unsafe integer price",
      {
        originalPriceMinor: Number.MAX_SAFE_INTEGER + 1,
      },
    ],
    ["CAT-C011: negative discount", { maxDiscountBasisPoints: -1 }],
    ["CAT-C012: excessive discount", { maxDiscountBasisPoints: 10001 }],
    ["CAT-C013: fractional basis points", { maxDiscountBasisPoints: 100.5 }],
    ["CAT-C014: internal property exposure", { minimumPriceMinor: 45000 }],
  ] as const;

  for (const [name, overrides] of invalidProducts) {
    it(`${name} is rejected`, () => {
      assert.equal(
        catalogueProductSchema.safeParse({
          ...product,
          ...overrides,
        }).success,
        false,
      );
    });
  }

  it("CAT-C015: rejects duplicate product identifiers", () => {
    assert.equal(
      catalogueResponseSchema.safeParse({
        ...catalogue,
        products: [product, { ...product, name: "Another Keyboard" }],
      }).success,
      false,
    );
  });

  it("CAT-C016: rejects duplicate normalized product names", () => {
    assert.equal(
      catalogueResponseSchema.safeParse({
        ...catalogue,
        products: [
          product,
          { ...product, id: "PRD-002", name: "wireless  keyboard" },
        ],
      }).success,
      false,
    );
  });

  it("CAT-C017: rejects an invalid catalogue version", () => {
    assert.equal(
      catalogueResponseSchema.safeParse({
        ...catalogue,
        version: "invalid",
      }).success,
      false,
    );
  });

  it("CAT-C018: rejects unexpected response properties", () => {
    assert.equal(
      catalogueResponseSchema.safeParse({
        ...catalogue,
        internalMetadata: "private",
      }).success,
      false,
    );
  });

  it("CAT-C019: accepts a zero maximum discount", () => {
    assert.equal(
      catalogueProductSchema.safeParse({
        ...product,
        maxDiscountBasisPoints: 0,
      }).success,
      true,
    );
  });
});
