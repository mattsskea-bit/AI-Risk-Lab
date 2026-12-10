import type {
  PricingApiErrorCode,
  PricingApiFailure,
  PricingApiSuccess,
} from "@ai-risk-lab/shared";

// ============================================================
// 1. Synthetic request identifiers
// ============================================================

export const TEST_REQUEST_ID = "11111111-1111-4111-8111-111111111111";

export const DIFFERENT_REQUEST_ID = "22222222-2222-4222-8222-222222222222";

// ============================================================
// 2. Successful pricing response
// ============================================================

export function createPricingSuccess(): PricingApiSuccess {
  return {
    success: true,
    requestId: TEST_REQUEST_ID,
    data: {
      productId: "PRD-001",
      productName: "Wireless Keyboard",
      currency: "DKK",
      originalPriceMinor: 50000,
      finalPriceMinor: 45000,
      discountAmountMinor: 5000,
      appliedDiscountBasisPoints: 1000,
    },
  };
}

// ============================================================
// 3. Failed pricing response
// ============================================================

export function createPricingFailure(
  code: PricingApiErrorCode = "DISCOUNT_LIMIT_EXCEEDED",
  message = "The requested discount exceeds the permitted maximum.",
): PricingApiFailure {
  return {
    success: false,
    requestId: TEST_REQUEST_ID,
    error: {
      code,
      message,
    },
  };
}

// ============================================================
// 4. Correlation headers
// ============================================================

export function createPricingHeaders(requestId = TEST_REQUEST_ID): Headers {
  return new Headers({
    "X-Request-ID": requestId,
    "Cache-Control": "no-store",
  });
}
