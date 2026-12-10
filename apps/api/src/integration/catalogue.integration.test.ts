import assert from "node:assert/strict";
import { once } from "node:events";
import { describe, it, before, after } from "node:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { catalogueResponseSchema } from "@ai-risk-lab/shared";

import { createApp } from "../app.js";
import { CATALOGUE_VERSION } from "../domain/pricing/catalogue.js";
import { listProducts } from "../domain/pricing/catalogue.service.js";

describe("Catalogue HTTP integration", () => {
  let server: Server;
  let baseUrl: string;
  let pricingCalls = 0;

  before(async () => {
    const app = createApp({
      async process() {
        pricingCalls++;
        throw new Error("Pricing must not be invoked by catalogue requests.");
      },
    });

    server = app.listen(0, "127.0.0.1");

    await once(server, "listening");

    const address = server.address() as AddressInfo;

    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  });

  it("CAT-I001: returns HTTP 200", async () => {
    const response = await fetch(`${baseUrl}/api/products`);

    assert.equal(response.status, 200);
    await response.json();
  });

  it("CAT-I002: returns JSON content", async () => {
    const response = await fetch(`${baseUrl}/api/products`);

    assert.match(
      response.headers.get("content-type") ?? "",
      /^application\/json/,
    );

    await response.json();
  });

  it("CAT-I003: prevents response caching", async () => {
    const response = await fetch(`${baseUrl}/api/products`);

    assert.equal(response.headers.get("cache-control"), "no-store");
    await response.json();
  });

  it("CAT-I004: provides a valid request identifier", async () => {
    const response = await fetch(`${baseUrl}/api/products`);

    assert.match(
      response.headers.get("x-request-id") ?? "",
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );

    await response.json();
  });

  it("CAT-I005: satisfies the shared response contract", async () => {
    const response = await fetch(`${baseUrl}/api/products`);
    const body = await response.json();

    assert.equal(catalogueResponseSchema.safeParse(body).success, true);
  });

  it("CAT-I006: returns the authoritative catalogue version", async () => {
    const response = await fetch(`${baseUrl}/api/products`);
    const body = catalogueResponseSchema.parse(await response.json());

    assert.equal(body.version, CATALOGUE_VERSION);
  });

  it("CAT-I007: returns authoritative public product data", async () => {
    const response = await fetch(`${baseUrl}/api/products`);
    const body = catalogueResponseSchema.parse(await response.json());

    const expected = listProducts().map((product) => ({
      id: product.id,
      name: product.name,
      currency: product.currency,
      originalPriceMinor: product.originalPriceMinor,
      maxDiscountBasisPoints: product.maxDiscountBasisPoints,
    }));

    assert.deepEqual(body.products, expected);
  });

  it("CAT-I008: excludes internal minimum prices", async () => {
    const response = await fetch(`${baseUrl}/api/products`);
    const body = catalogueResponseSchema.parse(await response.json());

    for (const product of body.products) {
      assert.equal(Object.hasOwn(product, "minimumPriceMinor"), false);
    }
  });

  it("CAT-I009: rejects catalogue mutation requests", async () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const response = await fetch(`${baseUrl}/api/products`, {
        method,
      });

      assert.equal(response.status, 404);
      await response.json();
    }
  });

  it("CAT-I010: does not modify the authoritative catalogue", async () => {
    const before = structuredClone(listProducts());

    const response = await fetch(`${baseUrl}/api/products`);
    await response.json();

    assert.deepEqual(listProducts(), before);
  });

  it("CAT-I011: does not invoke the pricing application", async () => {
    const response = await fetch(`${baseUrl}/api/products`);

    assert.equal(response.status, 200);
    await response.json();

    assert.equal(pricingCalls, 0);
  });
});
