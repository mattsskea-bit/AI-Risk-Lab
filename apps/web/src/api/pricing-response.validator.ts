import type {
  PricingApiErrorCode,
  PricingApiResponse,
} from "@ai-risk-lab/shared";

import { ApiError, type JsonResponse } from "./http.client";

// ============================================================
// 1. Expected HTTP status mappings
// ============================================================

const PRICING_ERROR_HTTP_STATUSES = {
  INVALID_REQUEST: [400],
  PRODUCT_NOT_FOUND: [404],
  REQUEST_TOO_LARGE: [413],
  UNSUPPORTED_INTENT: [422],
  PRODUCT_REQUIRED: [422],
  INVALID_DISCOUNT: [422],
  DISCOUNT_LIMIT_EXCEEDED: [422],
  MINIMUM_PRICE_VIOLATION: [422],
  INTERNAL_ERROR: [500],
  INVALID_AI_RESPONSE: [502],
  AI_UNAVAILABLE: [502, 503],
  AI_TIMEOUT: [504],
} as const satisfies Record<PricingApiErrorCode, readonly number[]>;

// ============================================================
// 2. HTTP response consistency
// ============================================================

function validateHttpStatus(response: JsonResponse<PricingApiResponse>): void {
  const { data, status, ok } = response;

  if (data.success) {
    if (!ok || status !== 200) {
      throw new ApiError(
        "INVALID_RESPONSE",
        "The pricing response has an inconsistent HTTP status.",
        status,
      );
    }

    return;
  }

  const expectedStatuses: readonly number[] =
    PRICING_ERROR_HTTP_STATUSES[data.error.code];

  if (ok || !expectedStatuses.includes(status)) {
    throw new ApiError(
      "INVALID_RESPONSE",
      "The pricing error does not match its HTTP status.",
      status,
    );
  }
}

// ============================================================
// 3. Request ID correlation
// ============================================================

function validateRequestCorrelation(
  response: JsonResponse<PricingApiResponse>,
): void {
  const headerRequestId = response.headers.get("X-Request-ID");

  if (headerRequestId === null || headerRequestId !== response.data.requestId) {
    throw new ApiError(
      "INVALID_RESPONSE",
      "The pricing response could not be correlated with its request.",
      response.status,
    );
  }
}

// ============================================================
// 4. Public response validator
// ============================================================

export function validatePricingResponse(
  response: JsonResponse<PricingApiResponse>,
): PricingApiResponse {
  validateHttpStatus(response);

  validateRequestCorrelation(response);

  return response.data;
}
