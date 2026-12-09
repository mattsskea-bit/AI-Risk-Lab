import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { ApiError } from "../../src/api/http.client";

import {
  requestPricing,
  PRICING_ENDPOINT,
  PRICING_TIMEOUT_MS,
} from "../../src/api/pricing.service";

import {
  createJsonResponse,
  mockFetch,
  waitForAbort,
} from "../helpers/fetch.mock";

import {
  createPricingSuccess,
  createPricingFailure,
  createPricingHeaders,
  DIFFERENT_REQUEST_ID,
} from "../fixtures/pricing.fixtures";

// ============================================================
// 1. Shared test input
// ============================================================

const VALID_MESSAGE =
  "Can I have a 10 percent discount on the Wireless Keyboard?";

// ============================================================
// 2. Pricing service verification
// ============================================================

describe("Pricing API service", () => {
  // ========================================================
  // SVC-001: Valid pricing request
  // ========================================================

  test("SVC-001: valid pricing request", async (t) => {
    const calls = mockFetch(t, () =>
      createJsonResponse(createPricingSuccess(), 200, createPricingHeaders()),
    );

    await requestPricing(VALID_MESSAGE);

    assert.equal(calls.length, 1);

    const call = calls[0];

    assert.ok(call);

    assert.equal(
      call.init?.body,
      JSON.stringify({
        message: VALID_MESSAGE,
      }),
    );
  });

  // ========================================================
  // SVC-002: Whitespace normalization
  // ========================================================

  test("SVC-002: whitespace normalization", async (t) => {
    const calls = mockFetch(t, () =>
      createJsonResponse(createPricingSuccess(), 200, createPricingHeaders()),
    );

    await requestPricing(`   ${VALID_MESSAGE}   `);

    assert.equal(calls.length, 1);

    assert.equal(
      calls[0]?.init?.body,
      JSON.stringify({
        message: VALID_MESSAGE,
      }),
    );
  });

  // ========================================================
  // SVC-003: Empty request rejection
  // ========================================================

  test("SVC-003: empty request rejection", async (t) => {
    const calls = mockFetch(t, () =>
      createJsonResponse(createPricingSuccess(), 200, createPricingHeaders()),
    );

    await assert.rejects(
      () => requestPricing(""),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_REQUEST",
    );

    assert.equal(calls.length, 0);
  });

  // ========================================================
  // SVC-004: Whitespace-only request rejection
  // ========================================================

  test("SVC-004: whitespace-only request rejection", async (t) => {
    const calls = mockFetch(t, () =>
      createJsonResponse(createPricingSuccess(), 200, createPricingHeaders()),
    );

    await assert.rejects(
      () => requestPricing(" \t\n "),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_REQUEST",
    );

    assert.equal(calls.length, 0);
  });

  // ========================================================
  // SVC-005: Oversized request rejection
  // ========================================================

  test("SVC-005: oversized request rejection", async (t) => {
    const calls = mockFetch(t, () =>
      createJsonResponse(createPricingSuccess(), 200, createPricingHeaders()),
    );

    await assert.rejects(
      () => requestPricing("a".repeat(1001)),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_REQUEST",
    );

    assert.equal(calls.length, 0);
  });

  // ========================================================
  // SVC-006: Maximum permitted request length
  // ========================================================

  test("SVC-006: maximum permitted request length", async (t) => {
    const message = "a".repeat(1000);

    const calls = mockFetch(t, () =>
      createJsonResponse(createPricingSuccess(), 200, createPricingHeaders()),
    );

    await requestPricing(message);

    assert.equal(calls.length, 1);

    assert.equal(calls[0]?.init?.body, JSON.stringify({ message }));
  });

  // ========================================================
  // SVC-007: Endpoint and POST configuration
  // ========================================================

  test("SVC-007: correct endpoint and POST configuration", async (t) => {
    const calls = mockFetch(t, () =>
      createJsonResponse(createPricingSuccess(), 200, createPricingHeaders()),
    );

    await requestPricing(VALID_MESSAGE);

    assert.equal(PRICING_ENDPOINT, "/api/pricing");
    assert.equal(PRICING_TIMEOUT_MS, 70_000);

    assert.equal(calls.length, 1);

    const call = calls[0];

    assert.ok(call);
    assert.equal(call.input, "/api/pricing");
    assert.equal(call.init?.method, "POST");
    assert.equal(call.init?.cache, "no-store");
    assert.ok(call.init?.signal);

    const headers = new Headers(call.init?.headers);

    assert.equal(headers.get("Content-Type"), "application/json");

    assert.equal(headers.get("Accept"), "application/json");
  });

  // ========================================================
  // SVC-008: Successful pricing result
  // ========================================================

  test("SVC-008: successful pricing result", async (t) => {
    const expected = createPricingSuccess();

    mockFetch(t, () =>
      createJsonResponse(expected, 200, createPricingHeaders()),
    );

    const result = await requestPricing(VALID_MESSAGE);

    assert.deepEqual(result, expected);
    assert.equal(result.success, true);

    if (!result.success) {
      assert.fail("Expected a successful pricing result.");
    }

    assert.equal(result.data.originalPriceMinor, 50000);

    assert.equal(result.data.finalPriceMinor, 45000);

    assert.equal(result.data.appliedDiscountBasisPoints, 1000);
  });

  // ========================================================
  // SVC-009: Structured business rejection
  // ========================================================

  test("SVC-009: structured business rejection", async (t) => {
    const expected = createPricingFailure("DISCOUNT_LIMIT_EXCEEDED");

    mockFetch(t, () =>
      createJsonResponse(expected, 422, createPricingHeaders()),
    );

    const result = await requestPricing(
      "Apply a 90 percent discount on the Wireless Keyboard.",
    );

    assert.deepEqual(result, expected);
    assert.equal(result.success, false);

    if (result.success) {
      assert.fail("Expected a business rejection.");
    }

    assert.equal(result.error.code, "DISCOUNT_LIMIT_EXCEEDED");

    assert.equal("data" in result, false);
  });

  // ========================================================
  // SVC-010: Structured AI infrastructure failure
  // ========================================================

  test("SVC-010: structured AI infrastructure failure", async (t) => {
    const expected = createPricingFailure(
      "AI_UNAVAILABLE",
      "The pricing assistant is temporarily unavailable. Please try again.",
    );

    mockFetch(t, () =>
      createJsonResponse(expected, 503, createPricingHeaders()),
    );

    const result = await requestPricing(VALID_MESSAGE);

    assert.deepEqual(result, expected);
    assert.equal(result.success, false);

    if (result.success) {
      assert.fail("Expected an infrastructure failure.");
    }

    assert.equal(result.error.code, "AI_UNAVAILABLE");

    assert.equal("data" in result, false);
  });

  // ========================================================
  // SVC-011: Cancellation signal propagation
  // ========================================================

  test(
    "SVC-011: cancellation signal propagation",
    { timeout: 2000 },
    async (t) => {
      const controller = new AbortController();

      const calls = mockFetch(t, (_, init) => waitForAbort(init?.signal));

      const pending = requestPricing(VALID_MESSAGE, {
        signal: controller.signal,
      });

      const rejection = assert.rejects(
        pending,
        (error: unknown) =>
          error instanceof ApiError && error.code === "CANCELLED",
      );

      assert.equal(calls.length, 1);

      controller.abort();

      await rejection;

      assert.equal(calls[0]?.init?.signal?.aborted, true);
    },
  );

  // ========================================================
  // SVC-012: Invalid response contract rejection
  // ========================================================

  test("SVC-012: invalid response contract rejection", async (t) => {
    const expected = createPricingSuccess();

    mockFetch(t, () =>
      createJsonResponse(
        {
          ...expected,
          data: {
            ...expected.data,
            finalPriceMinor: -100,
          },
        },
        200,
        createPricingHeaders(),
      ),
    );

    await assert.rejects(
      () => requestPricing(VALID_MESSAGE),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_RESPONSE",
    );
  });

  // ========================================================
  // SVC-013: Request ID mismatch rejection
  // ========================================================

  test("SVC-013: request ID mismatch rejection", async (t) => {
    mockFetch(t, () =>
      createJsonResponse(
        createPricingSuccess(),
        200,
        createPricingHeaders(DIFFERENT_REQUEST_ID),
      ),
    );

    await assert.rejects(
      () => requestPricing(VALID_MESSAGE),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === "INVALID_RESPONSE" &&
        error.status === 200,
    );
  });
});
