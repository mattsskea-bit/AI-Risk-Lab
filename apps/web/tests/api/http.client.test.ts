import assert from "node:assert/strict";

import { describe, test } from "node:test";

import {
  healthResponseSchema,
  pricingApiResponseSchema,
  type HealthResponse,
} from "@ai-risk-lab/shared";

import { ApiError, getJson, postJson } from "../../src/api/http.client";

import {
  createJsonResponse,
  mockFetch,
  waitForAbort,
} from "../helpers/fetch.mock";

import {
  createPricingSuccess,
  createPricingFailure,
  createPricingHeaders,
} from "../fixtures/pricing.fixtures";

// ============================================================
// HTTP transport verification
// ============================================================

const healthResponse = {
  status: "ok",
  service: "ai-risk-lab-api",
  timestamp: "2026-12-09T12:00:00.000Z",
  uptime: 120,
} as const satisfies HealthResponse;

describe("HTTP transport", () => {
  // ========================================================
  // HTTP-001: Successful GET request
  // ========================================================

  test("HTTP-001: successful GET request", async (t) => {
    const calls = mockFetch(t, () => createJsonResponse(healthResponse));

    const result = await getJson("/api/health", healthResponseSchema);

    assert.deepEqual(result, healthResponse);
    assert.equal(calls.length, 1);

    const call = calls[0];

    assert.ok(call);
    assert.equal(call.input, "/api/health");
    assert.equal(call.init?.method, "GET");
    assert.equal(call.init?.cache, "no-store");

    const headers = new Headers(call.init?.headers);

    assert.equal(headers.get("Accept"), "application/json");
  });

  // ========================================================
  // HTTP-002: Non-success HTTP response
  // ========================================================

  test("HTTP-002: GET rejects non-2xx response", async (t) => {
    const calls = mockFetch(t, () =>
      createJsonResponse({ error: "Unavailable" }, 503),
    );

    await assert.rejects(
      () => getJson("/api/health", healthResponseSchema),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === "HTTP_ERROR" &&
        error.status === 503,
    );

    assert.equal(calls.length, 1);
  });

  // ========================================================
  // HTTP-003: Malformed JSON
  // ========================================================

  test("HTTP-003: GET rejects malformed JSON", async (t) => {
    mockFetch(
      t,
      () =>
        new Response("{ invalid json", {
          status: 200,
          headers: {
            "Content-Type": "application/json",
          },
        }),
    );

    await assert.rejects(
      () => getJson("/api/health", healthResponseSchema),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_RESPONSE",
    );
  });

  // ========================================================
  // HTTP-004: Invalid response contract
  // ========================================================

  test("HTTP-004: GET rejects invalid response schema", async (t) => {
    mockFetch(t, () =>
      createJsonResponse({
        ...healthResponse,
        uptime: -1,
      }),
    );

    await assert.rejects(
      () => getJson("/api/health", healthResponseSchema),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_RESPONSE",
    );
  });

  // ========================================================
  // HTTP-005: Successful JSON POST request
  // ========================================================

  test("HTTP-005: successful JSON POST request", async (t) => {
    const expected = createPricingSuccess();

    const calls = mockFetch(t, () =>
      createJsonResponse(expected, 200, createPricingHeaders()),
    );

    const request = {
      message: "Can I have a 10 percent discount on the Wireless Keyboard?",
    };

    const response = await postJson(
      "/api/pricing",
      request,
      pricingApiResponseSchema,
    );

    assert.deepEqual(response.data, expected);
    assert.equal(response.status, 200);
    assert.equal(response.ok, true);

    assert.equal(response.headers.get("X-Request-ID"), expected.requestId);

    assert.equal(calls.length, 1);

    const call = calls[0];

    assert.ok(call);
    assert.equal(call.input, "/api/pricing");
    assert.equal(call.init?.method, "POST");
    assert.equal(call.init?.cache, "no-store");

    assert.equal(call.init?.body, JSON.stringify(request));

    const headers = new Headers(call.init?.headers);

    assert.equal(headers.get("Content-Type"), "application/json");

    assert.equal(headers.get("Accept"), "application/json");
  });
});

// ========================================================
// HTTP-006: Structured application failure
// ========================================================

test("HTTP-006: POST preserves structured error response", async (t) => {
  const expected = createPricingFailure();

  const calls = mockFetch(t, () =>
    createJsonResponse(expected, 422, createPricingHeaders()),
  );

  const response = await postJson(
    "/api/pricing",
    { message: "Apply a 90 percent discount." },
    pricingApiResponseSchema,
  );

  assert.deepEqual(response.data, expected);
  assert.equal(response.status, 422);
  assert.equal(response.ok, false);
  assert.equal(calls.length, 1);
});

// ========================================================
// HTTP-007: Non-JSON proxy error
// ========================================================

test("HTTP-007: POST rejects non-JSON proxy error", async (t) => {
  mockFetch(
    t,
    () =>
      new Response("<html>Bad Gateway</html>", {
        status: 502,
        headers: {
          "Content-Type": "text/html",
        },
      }),
  );

  await assert.rejects(
    () =>
      postJson(
        "/api/pricing",
        { message: "Keyboard price" },
        pricingApiResponseSchema,
      ),
    (error: unknown) =>
      error instanceof ApiError &&
      error.code === "HTTP_ERROR" &&
      error.status === 502,
  );
});

// ========================================================
// HTTP-008: Malformed successful response
// ========================================================

test("HTTP-008: POST rejects malformed successful response", async (t) => {
  mockFetch(
    t,
    () =>
      new Response('{"success":', {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      }),
  );

  await assert.rejects(
    () =>
      postJson(
        "/api/pricing",
        { message: "Keyboard price" },
        pricingApiResponseSchema,
      ),
    (error: unknown) =>
      error instanceof ApiError &&
      error.code === "INVALID_RESPONSE" &&
      error.status === 200,
  );
});

// ========================================================
// HTTP-009: Invalid pricing response schema
// ========================================================

test("HTTP-009: POST rejects invalid response schema", async (t) => {
  const expected = createPricingSuccess();

  mockFetch(t, () =>
    createJsonResponse({
      ...expected,
      data: {
        ...expected.data,
        finalPriceMinor: -100,
      },
    }),
  );

  await assert.rejects(
    () =>
      postJson(
        "/api/pricing",
        { message: "Keyboard price" },
        pricingApiResponseSchema,
      ),
    (error: unknown) =>
      error instanceof ApiError && error.code === "INVALID_RESPONSE",
  );
});

// ========================================================
// HTTP-010: Network failure normalization
// ========================================================

test("HTTP-010: network failure normalization", async (t) => {
  const calls = mockFetch(t, () => {
    throw new TypeError("Simulated network failure");
  });

  await assert.rejects(
    () => getJson("/api/health", healthResponseSchema),
    (error: unknown) =>
      error instanceof ApiError && error.code === "NETWORK_ERROR",
  );

  assert.equal(calls.length, 1);
});

// ========================================================
// HTTP-011: Request timeout
// ========================================================

test("HTTP-011: request timeout", { timeout: 2000 }, async (t) => {
  const calls = mockFetch(t, (_, init) => waitForAbort(init?.signal));

  await assert.rejects(
    () => getJson("/api/health", healthResponseSchema, { timeoutMs: 25 }),
    (error: unknown) => error instanceof ApiError && error.code === "TIMEOUT",
  );

  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.init?.signal?.aborted, true);
});

// ========================================================
// HTTP-012: Pre-aborted request
// ========================================================

test("HTTP-012: pre-aborted request", async (t) => {
  const controller = new AbortController();

  controller.abort();

  const calls = mockFetch(t, () => createJsonResponse(healthResponse));

  await assert.rejects(
    () =>
      getJson("/api/health", healthResponseSchema, {
        signal: controller.signal,
      }),
    (error: unknown) => error instanceof ApiError && error.code === "CANCELLED",
  );

  assert.equal(calls.length, 0);
});

// ========================================================
// HTTP-013: Cancellation during request
// ========================================================

test("HTTP-013: cancellation during request", { timeout: 2000 }, async (t) => {
  const controller = new AbortController();

  const calls = mockFetch(t, (_, init) => waitForAbort(init?.signal));

  const pending = postJson(
    "/api/pricing",
    { message: "Keyboard price" },
    pricingApiResponseSchema,
    { signal: controller.signal },
  );

  const rejection = assert.rejects(
    pending,
    (error: unknown) => error instanceof ApiError && error.code === "CANCELLED",
  );

  assert.equal(calls.length, 1);

  controller.abort();

  await rejection;

  assert.equal(calls[0]?.init?.signal?.aborted, true);
});

// ========================================================
// HTTP-014: Cancellation during response body reading
// ========================================================

test(
  "HTTP-014: cancellation during response body reading",
  { timeout: 2000 },
  async (t) => {
    const controller = new AbortController();

    let notifyBodyStarted!: () => void;

    const bodyStarted = new Promise<void>((resolve) => {
      notifyBodyStarted = resolve;
    });

    mockFetch(t, (_, init) => {
      const response = createJsonResponse(createPricingSuccess());

      t.mock.method(response, "json", () => {
        notifyBodyStarted();

        return waitForAbort(init?.signal);
      });

      return response;
    });

    const pending = postJson(
      "/api/pricing",
      { message: "Keyboard price" },
      pricingApiResponseSchema,
      { signal: controller.signal },
    );

    const rejection = assert.rejects(
      pending,
      (error: unknown) =>
        error instanceof ApiError && error.code === "CANCELLED",
    );

    await bodyStarted;

    controller.abort();

    await rejection;
  },
);

// ========================================================
// HTTP-015: Request serialization failure
// ========================================================

test("HTTP-015: request serialization failure", async (t) => {
  const calls = mockFetch(t, () => createJsonResponse(createPricingSuccess()));

  const circular: Record<string, unknown> = {};

  circular.self = circular;

  await assert.rejects(
    () => postJson("/api/pricing", circular, pricingApiResponseSchema),
    (error: unknown) =>
      error instanceof ApiError && error.code === "INVALID_REQUEST",
  );

  await assert.rejects(
    () => postJson("/api/pricing", undefined, pricingApiResponseSchema),
    (error: unknown) =>
      error instanceof ApiError && error.code === "INVALID_REQUEST",
  );

  assert.equal(calls.length, 0);
});

// ========================================================
// HTTP-016: No automatic retries
// ========================================================

test("HTTP-016: no automatic retries", async (t) => {
  const calls = mockFetch(t, () => {
    throw new TypeError("Simulated connection failure");
  });

  await assert.rejects(
    () =>
      postJson(
        "/api/pricing",
        { message: "Keyboard price" },
        pricingApiResponseSchema,
      ),
    (error: unknown) =>
      error instanceof ApiError && error.code === "NETWORK_ERROR",
  );

  assert.equal(calls.length, 1);
});
