import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  pricingApiErrorCodeSchema,
  type PricingApiErrorCode,
} from "@ai-risk-lab/shared";

import { PRICING_FAILURE_CATEGORIES } from "../../src/hooks/pricing.types";

const REJECTION_CODES = [
  "INVALID_REQUEST",
  "PRODUCT_NOT_FOUND",
  "REQUEST_TOO_LARGE",
  "UNSUPPORTED_INTENT",
  "PRODUCT_REQUIRED",
  "INVALID_DISCOUNT",
  "DISCOUNT_LIMIT_EXCEEDED",
  "MINIMUM_PRICE_VIOLATION",
] as const satisfies readonly PricingApiErrorCode[];

const SYSTEM_ERROR_CODES = [
  "INTERNAL_ERROR",
  "INVALID_AI_RESPONSE",
  "AI_UNAVAILABLE",
  "AI_TIMEOUT",
] as const satisfies readonly PricingApiErrorCode[];

describe("Pricing lifecycle classification", () => {
  test("LFC-001: classifies all public API error codes", () => {
    assert.deepEqual(
      Object.keys(PRICING_FAILURE_CATEGORIES).sort(),
      [...pricingApiErrorCodeSchema.options].sort(),
    );
  });

  test("LFC-002: classifies input and business rejections", () => {
    for (const code of REJECTION_CODES) {
      assert.equal(
        PRICING_FAILURE_CATEGORIES[code],
        "rejected",
        `Incorrect classification for ${code}`,
      );
    }
  });

  test("LFC-003: classifies infrastructure failures", () => {
    for (const code of SYSTEM_ERROR_CODES) {
      assert.equal(
        PRICING_FAILURE_CATEGORIES[code],
        "error",
        `Incorrect classification for ${code}`,
      );
    }
  });

  test("LFC-004: classification groups are mutually exclusive", () => {
    const rejectionCodes = new Set<PricingApiErrorCode>(
      REJECTION_CODES,
    );

    for (const code of SYSTEM_ERROR_CODES) {
      assert.equal(rejectionCodes.has(code), false);
    }
  });

  test("LFC-005: classification groups cover the complete contract", () => {
    const classifiedCodes = new Set([
      ...REJECTION_CODES,
      ...SYSTEM_ERROR_CODES,
    ]);

    assert.deepEqual(
      [...classifiedCodes].sort(),
      [...pricingApiErrorCodeSchema.options].sort(),
    );
  });
});
