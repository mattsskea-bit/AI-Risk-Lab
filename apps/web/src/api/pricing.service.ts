import {
  pricingRequestSchema,
  pricingApiResponseSchema,
  type PricingApiResponse,
} from "@ai-risk-lab/shared";

import { ApiError, postJson } from "./http.client";

import { validatePricingResponse } from "./pricing-response.validator";

// ============================================================
// 1. Pricing endpoint configuration
// ============================================================

export const PRICING_ENDPOINT = "/api/pricing";

export const PRICING_TIMEOUT_MS = 70_000;

// ============================================================
// 2. Pricing service options
// ============================================================

export interface PricingRequestOptions {
  readonly signal?: AbortSignal;
}

// ============================================================
// 3. Pricing API service
// ============================================================

export async function requestPricing(
  message: string,
  options: PricingRequestOptions = {},
): Promise<PricingApiResponse> {
  const request = pricingRequestSchema.safeParse({
    message,
  });

  if (!request.success) {
    throw new ApiError(
      "INVALID_REQUEST",
      "Please enter a pricing request between 1 and 1000 characters.",
    );
  }

  const response = await postJson(
    PRICING_ENDPOINT,
    request.data,
    pricingApiResponseSchema,
    {
      signal: options.signal,
      timeoutMs: PRICING_TIMEOUT_MS,
    },
  );

  return validatePricingResponse(response);
}
