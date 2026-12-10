import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { ApiError } from "../../src/api/http.client";

import {
  getCatalogue,
  CATALOGUE_ENDPOINT,
  CATALOGUE_TIMEOUT_MS,
} from "../../src/api/catalogue.service";

import {
  createJsonResponse,
  mockFetch,
  waitForAbort,
} from "../helpers/fetch.mock";

import {
  createCatalogueProduct,
  createCatalogueResponse,
} from "../fixtures/catalogue.fixtures";

// ============================================================
// 1. Catalogue API service verification
// ============================================================

describe("Catalogue API service", () => {
  test("CAT-S001: retrieves a valid catalogue", async (t) => {
    const expected = createCatalogueResponse();

    mockFetch(t, () => createJsonResponse(expected));

    assert.deepEqual(await getCatalogue(), expected);
  });

  test("CAT-S002: uses the correct GET configuration", async (t) => {
    const calls = mockFetch(t, () =>
      createJsonResponse(createCatalogueResponse()),
    );

    await getCatalogue();

    assert.equal(CATALOGUE_ENDPOINT, "/api/products");
    assert.equal(calls.length, 1);

    const call = calls[0];

    assert.ok(call);
    assert.equal(call.input, "/api/products");
    assert.equal(call.init?.method, "GET");
    assert.equal(call.init?.cache, "no-store");
    assert.equal(call.init?.body, undefined);
    assert.ok(call.init?.signal);

    const headers = new Headers(call.init?.headers);

    assert.equal(headers.get("Accept"), "application/json");
  });

  test("CAT-S003: accepts an empty catalogue", async (t) => {
    const expected = {
      version: "1.0.0",
      products: [],
    };

    mockFetch(t, () => createJsonResponse(expected));

    assert.deepEqual(await getCatalogue(), expected);
  });

  test("CAT-S004: rejects malformed response structures", async (t) => {
    mockFetch(t, () =>
      createJsonResponse({
        version: "1.0.0",
        products: null,
      }),
    );

    await assert.rejects(
      () => getCatalogue(),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_RESPONSE",
    );
  });

  test("CAT-S005: rejects invalid financial values", async (t) => {
    mockFetch(t, () =>
      createJsonResponse({
        version: "1.0.0",
        products: [
          {
            ...createCatalogueProduct(),
            originalPriceMinor: -100,
          },
        ],
      }),
    );

    await assert.rejects(
      () => getCatalogue(),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_RESPONSE",
    );
  });

  test("CAT-S006: rejects duplicate products", async (t) => {
    mockFetch(t, () =>
      createJsonResponse({
        version: "1.0.0",
        products: [createCatalogueProduct(), createCatalogueProduct()],
      }),
    );

    await assert.rejects(
      () => getCatalogue(),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_RESPONSE",
    );
  });

  test("CAT-S007: handles HTTP failures", async (t) => {
    mockFetch(t, () => createJsonResponse({ error: "Unavailable" }, 503));

    await assert.rejects(
      () => getCatalogue(),
      (error: unknown) =>
        error instanceof ApiError &&
        error.code === "HTTP_ERROR" &&
        error.status === 503,
    );
  });

  test("CAT-S008: handles network failures", async (t) => {
    mockFetch(t, () => {
      throw new TypeError("Failed to fetch");
    });

    await assert.rejects(
      () => getCatalogue(),
      (error: unknown) =>
        error instanceof ApiError && error.code === "NETWORK_ERROR",
    );
  });

  test("CAT-S009: supports pre-cancelled requests", async (t) => {
    const controller = new AbortController();

    controller.abort();

    const calls = mockFetch(t, () =>
      createJsonResponse(createCatalogueResponse()),
    );

    await assert.rejects(
      () => getCatalogue({ signal: controller.signal }),
      (error: unknown) =>
        error instanceof ApiError && error.code === "CANCELLED",
    );

    assert.equal(calls.length, 0);
  });

  test(
    "CAT-S010: supports cancellation during retrieval",
    { timeout: 2000 },
    async (t) => {
      const controller = new AbortController();

      const calls = mockFetch(t, (_, init) => waitForAbort(init?.signal));

      const pending = getCatalogue({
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

  test("CAT-S011: uses the configured catalogue timeout", async (t) => {
    const timeout = t.mock.method(AbortSignal, "timeout", () =>
      AbortSignal.abort(new DOMException("Request timed out", "TimeoutError")),
    );

    mockFetch(t, (_, init) => waitForAbort(init?.signal));

    await assert.rejects(
      () => getCatalogue(),
      (error: unknown) => error instanceof ApiError && error.code === "TIMEOUT",
    );

    assert.equal(CATALOGUE_TIMEOUT_MS, 5000);
    assert.equal(timeout.mock.callCount(), 1);
    assert.deepEqual(timeout.mock.calls[0]?.arguments, [5000]);
  });

  test("CAT-S012: rejects unexpected internal properties", async (t) => {
    mockFetch(t, () =>
      createJsonResponse({
        version: "1.0.0",
        products: [
          {
            ...createCatalogueProduct(),
            minimumPriceMinor: 45000,
          },
        ],
      }),
    );

    await assert.rejects(
      () => getCatalogue(),
      (error: unknown) =>
        error instanceof ApiError && error.code === "INVALID_RESPONSE",
    );
  });
});
