import type {
  PricingApiError,
  PricingApiErrorCode,
  PricingApiSuccess,
  PricingRequestId,
} from "@ai-risk-lab/shared";

import type { ApiErrorCode } from "../api/http.client";

// ============================================================
// 1. Error classification
// ============================================================

export type PricingFailureCategory = "rejected" | "error";

export const PRICING_FAILURE_CATEGORIES = {
  INVALID_REQUEST: "rejected",
  PRODUCT_NOT_FOUND: "rejected",
  REQUEST_TOO_LARGE: "rejected",
  UNSUPPORTED_INTENT: "rejected",
  PRODUCT_REQUIRED: "rejected",
  INVALID_DISCOUNT: "rejected",
  DISCOUNT_LIMIT_EXCEEDED: "rejected",
  MINIMUM_PRICE_VIOLATION: "rejected",
  INTERNAL_ERROR: "error",
  INVALID_AI_RESPONSE: "error",
  AI_UNAVAILABLE: "error",
  AI_TIMEOUT: "error",
} as const satisfies Record<PricingApiErrorCode, PricingFailureCategory>;

// ============================================================
// 2. Controlled client-side failure
// ============================================================

export interface PricingClientError {
  readonly code: ApiErrorCode | "UNEXPECTED_ERROR";
  readonly message: string;
  readonly status?: number;
}

// ============================================================
// 3. Failure origin
// ============================================================

export type PricingFailure =
  | {
      readonly source: "api";
      readonly requestId: PricingRequestId;
      readonly error: PricingApiError;
    }
  | {
      readonly source: "client";
      readonly error: PricingClientError;
    };

// ============================================================
// 4. Pricing lifecycle state
// ============================================================

export type PricingState =
  | {
      readonly status: "idle";
    }
  | {
      readonly status: "loading";
      readonly startedAt: string;
    }
  | {
      readonly status: "success";
      readonly response: PricingApiSuccess;
      readonly completedAt: string;
      readonly durationMs: number;
    }
  | {
      readonly status: "rejected";
      readonly failure: PricingFailure;
      readonly completedAt: string;
      readonly durationMs: number;
    }
  | {
      readonly status: "error";
      readonly failure: PricingFailure;
      readonly completedAt: string;
      readonly durationMs: number;
    }
  | {
      readonly status: "cancelled";
      readonly completedAt: string;
      readonly durationMs: number;
    };

// ============================================================
// 5. Public hook contract
// ============================================================

export interface UsePricingResult {
  readonly state: PricingState;
  readonly isLoading: boolean;
  readonly submit: (message: string) => Promise<void>;
  readonly cancel: () => void;
  readonly reset: () => void;
}
