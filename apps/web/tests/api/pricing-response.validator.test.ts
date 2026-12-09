import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type {
  PricingApiErrorCode,
  PricingApiResponse,
} from "@ai-risk-lab/shared";

import { ApiError, type JsonResponse } from "../../src/api/http.client";

import { validatePricingResponse } from "../../src/api/pricing-response.validator";

import {
  createPricingSuccess,
  createPricingFailure,
  createPricingHeaders,
  DIFFERENT_REQUEST_ID,
} from "../fixtures/pricing.fixtures";

// ============================================================
// 1. Test response factory
// ============================================================

function createResponse(
  data: PricingApiResponse,
  status = 200,
  headers = createPricingHeaders(),
  ok = status >= 200 && status < 300,
): JsonResponse<PricingApiResponse> {
  return {
    data,
    status,
    ok,
    headers,
  };
}

// ============================================================
// 2. Expected public HTTP contract
// ============================================================

const expectedErrorStatuses = {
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
// 3. Assertion helper
// ============================================================

function assertInvalidResponse(
  response: JsonResponse<PricingApiResponse>,
): void {
  assert.throws(
    () => validatePricingResponse(response),
    (error: unknown) =>
      error instanceof ApiError &&
      error.code === "INVALID_RESPONSE" &&
      error.status === response.status,
  );
}

// ============================================================
// 4. Response consistency verification
// ============================================================

describe("Pricing response consistency", () => {
  test("COR-001: valid successful response", () => {
    const expected = createPricingSuccess();

    const result = validatePricingResponse(createResponse(expected));

    assert.deepEqual(result, expected);
  });

  test("COR-002: valid discount rejection", () => {
    const expected = createPricingFailure("DISCOUNT_LIMIT_EXCEEDED");

    const result = validatePricingResponse(createResponse(expected, 422));

    assert.deepEqual(result, expected);
  });

  test("COR-003: all supported public error mappings", () => {
    const codes = Object.keys(expectedErrorStatuses) as PricingApiErrorCode[];

    for (const code of codes) {
      for (const status of expectedErrorStatuses[code]) {
        const expected = createPricingFailure(code, "Synthetic test error.");

        const result = validatePricingResponse(
          createResponse(expected, status),
        );

        assert.deepEqual(
          result,
          expected,
          `${code} must accept HTTP ${status}`,
        );
      }
    }
  });

  test("COR-004: AI_UNAVAILABLE accepts HTTP 502", () => {
    const expected = createPricingFailure("AI_UNAVAILABLE");

    const result = validatePricingResponse(createResponse(expected, 502));

    assert.deepEqual(result, expected);
  });

  test("COR-005: AI_UNAVAILABLE accepts HTTP 503", () => {
    const expected = createPricingFailure("AI_UNAVAILABLE");

    const result = validatePricingResponse(createResponse(expected, 503));

    assert.deepEqual(result, expected);
  });

  test("COR-006: success envelope with incorrect HTTP status", () => {
    const expected = createPricingSuccess();

    for (const status of [201, 202, 400, 422, 500]) {
      assertInvalidResponse(createResponse(expected, status));
    }
  });

  test("COR-007: failure envelope with HTTP 200", () => {
    assertInvalidResponse(createResponse(createPricingFailure(), 200));
  });

  test("COR-008: incorrect error-code/status combination", () => {
    assertInvalidResponse(
      createResponse(createPricingFailure("AI_TIMEOUT"), 404),
    );

    assertInvalidResponse(
      createResponse(createPricingFailure("PRODUCT_NOT_FOUND"), 503),
    );

    assertInvalidResponse(
      createResponse(createPricingFailure("DISCOUNT_LIMIT_EXCEEDED"), 500),
    );
  });

  test("COR-009: missing request ID header", () => {
    assertInvalidResponse(
      createResponse(createPricingSuccess(), 200, new Headers()),
    );

    assertInvalidResponse(
      createResponse(createPricingFailure(), 422, new Headers()),
    );
  });

  test("COR-010: mismatched request ID", () => {
    const headers = createPricingHeaders(DIFFERENT_REQUEST_ID);

    assertInvalidResponse(createResponse(createPricingSuccess(), 200, headers));

    assertInvalidResponse(createResponse(createPricingFailure(), 422, headers));
  });

  test("COR-011: inconsistent HTTP ok flag", () => {
    assertInvalidResponse(
      createResponse(
        createPricingSuccess(),
        200,
        createPricingHeaders(),
        false,
      ),
    );

    assertInvalidResponse(
      createResponse(createPricingFailure(), 422, createPricingHeaders(), true),
    );
  });
});
