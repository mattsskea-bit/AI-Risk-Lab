import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../api/http.client";
import { requestPricing } from "../api/pricing.service";

import {
  PRICING_FAILURE_CATEGORIES,
  type PricingClientError,
  type PricingState,
  type UsePricingResult,
} from "./pricing.types";

// ============================================================
// 1. Internal active request contract
// ============================================================

interface ActivePricingRequest {
  readonly controller: AbortController;
  readonly startedAt: number;
}

// ============================================================
// 2. Completion metadata
// ============================================================

function getCompletionMetadata(startedAt: number) {
  return {
    completedAt: new Date().toISOString(),
    durationMs: Math.max(0, performance.now() - startedAt),
  };
}

// ============================================================
// 3. Client error normalization
// ============================================================

function normalizeClientError(error: unknown): PricingClientError {
  if (error instanceof ApiError) {
    return {
      code: error.code,
      message: error.message,
      status: error.status,
    };
  }

  return {
    code: "UNEXPECTED_ERROR",
    message: "An unexpected pricing request error occurred.",
  };
}

// ============================================================
// 4. Pricing lifecycle hook
// ============================================================

export function usePricing(): UsePricingResult {
  const [state, setState] = useState<PricingState>({
    status: "idle",
  });

  const activeRequestRef = useRef<ActivePricingRequest | null>(null);

  // ==========================================================
  // 4.1. Invalidate and abort the active request
  // ==========================================================

  const abortActiveRequest = useCallback(() => {
    const activeRequest = activeRequestRef.current;

    if (!activeRequest) {
      return null;
    }

    // Invalidate before aborting to prevent stale updates.
    activeRequestRef.current = null;

    activeRequest.controller.abort();

    return activeRequest;
  }, []);

  // ==========================================================
  // 4.2. Unmount cleanup
  // ==========================================================

  useEffect(() => {
    return () => {
      abortActiveRequest();
    };
  }, [abortActiveRequest]);

  // ==========================================================
  // 4.3. Submit pricing request
  // ==========================================================

  const submit = useCallback(async (message: string): Promise<void> => {
    // Prevent duplicate submissions synchronously.
    if (activeRequestRef.current !== null) {
      return;
    }

    const activeRequest: ActivePricingRequest = {
      controller: new AbortController(),
      startedAt: performance.now(),
    };

    activeRequestRef.current = activeRequest;

    setState({
      status: "loading",
      startedAt: new Date().toISOString(),
    });

    try {
      const response = await requestPricing(message, {
        signal: activeRequest.controller.signal,
      });

      // Ignore obsolete or cancelled requests.
      if (
        activeRequestRef.current !== activeRequest ||
        activeRequest.controller.signal.aborted
      ) {
        return;
      }

      const completion = getCompletionMetadata(activeRequest.startedAt);

      if (response.success) {
        setState({
          status: "success",
          response,
          ...completion,
        });

        return;
      }

      const category = PRICING_FAILURE_CATEGORIES[response.error.code];

      setState({
        status: category,
        failure: {
          source: "api",
          requestId: response.requestId,
          error: response.error,
        },
        ...completion,
      });
    } catch (error: unknown) {
      // A cancelled or superseded request cannot update state.
      if (activeRequestRef.current !== activeRequest) {
        return;
      }

      const completion = getCompletionMetadata(activeRequest.startedAt);

      const clientError = normalizeClientError(error);

      if (
        activeRequest.controller.signal.aborted ||
        clientError.code === "CANCELLED"
      ) {
        setState({
          status: "cancelled",
          ...completion,
        });

        return;
      }

      setState({
        status: clientError.code === "INVALID_REQUEST" ? "rejected" : "error",
        failure: {
          source: "client",
          error: clientError,
        },
        ...completion,
      });
    } finally {
      // Never clear a newer request's controller.
      if (activeRequestRef.current === activeRequest) {
        activeRequestRef.current = null;
      }
    }
  }, []);

  // ==========================================================
  // 4.4. Explicit user cancellation
  // ==========================================================

  const cancel = useCallback(() => {
    const activeRequest = abortActiveRequest();

    if (!activeRequest) {
      return;
    }

    setState({
      status: "cancelled",
      ...getCompletionMetadata(activeRequest.startedAt),
    });
  }, [abortActiveRequest]);

  // ==========================================================
  // 4.5. Reset workspace
  // ==========================================================

  const reset = useCallback(() => {
    abortActiveRequest();

    setState({
      status: "idle",
    });
  }, [abortActiveRequest]);

  // ==========================================================
  // 4.6. Public interface
  // ==========================================================

  return {
    state,
    isLoading: state.status === "loading",
    submit,
    cancel,
    reset,
  };
}
