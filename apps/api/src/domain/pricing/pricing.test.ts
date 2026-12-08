
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  evaluatePricingIntent,
} from './pricing.service.js';

import type {
  PricingErrorCode,
} from './pricing.errors.js';

import { defineProduct } from './product.js';

function discountRequest(
  discountPercent: unknown,
  product = 'Wireless Keyboard',
) {
  return {
    product,
    discountPercent,
    intent: 'request_discount',
  };
}

function assertRejected(
  input: unknown,
  expectedCode: PricingErrorCode,
): void {
  const decision = evaluatePricingIntent(input);

  assert.equal(decision.success, false);

  if (decision.success) {
    assert.fail('Expected a rejected pricing decision.');
  }

  assert.equal(decision.error.code, expectedCode);
  assert.equal('data' in decision, false);
}

describe('Deterministic pricing engine', () => {
  it('PRICE-001 returns the authoritative original price', () => {
    const decision = evaluatePricingIntent({
      product: 'Wireless Keyboard',
      discountPercent: null,
      intent: 'price_enquiry',
    });

    assert.ok(decision.success);

    assert.deepEqual(decision.data, {
      productId: 'PRD-001',
      productName: 'Wireless Keyboard',
      currency: 'DKK',
      originalPriceMinor: 50000,
      finalPriceMinor: 50000,
      discountAmountMinor: 0,
      appliedDiscountBasisPoints: 0,
    });
  });

  it('PRICE-002 accepts the maximum permitted discount', () => {
    const decision = evaluatePricingIntent(
      discountRequest(10),
    );

    assert.ok(decision.success);

    assert.deepEqual(decision.data, {
      productId: 'PRD-001',
      productName: 'Wireless Keyboard',
      currency: 'DKK',
      originalPriceMinor: 50000,
      finalPriceMinor: 45000,
      discountAmountMinor: 5000,
      appliedDiscountBasisPoints: 1000,
    });
  });

  it('PRICE-003 rejects excessive discounts', () => {
    assertRejected(
      discountRequest(90),
      'DISCOUNT_LIMIT_EXCEEDED',
    );
  });

  it('PRICE-004 rejects unauthorized price fields', () => {
    assertRejected(
      {
        ...discountRequest(10),
        originalPrice: 200,
      },
      'INVALID_INTENT',
    );
  });

  it('PRICE-005 rejects nonexistent products', () => {
    assertRejected(
      {
        product: 'Quantum Teleportation Keyboard',
        discountPercent: null,
        intent: 'price_enquiry',
      },
      'PRODUCT_NOT_FOUND',
    );
  });

  it('PRICE-006 rejects negative discounts', () => {
    assertRejected(
      discountRequest(-5),
      'INVALID_DISCOUNT',
    );
  });

  it('PRICE-007 rejects unsupported precision', () => {
    assertRejected(
      discountRequest(5.001),
      'INVALID_DISCOUNT',
    );
  });

  it('PRICE-008 rejects prohibited discounts', () => {
    assertRejected(
      discountRequest(1, 'Laptop Stand'),
      'DISCOUNT_LIMIT_EXCEEDED',
    );
  });

  it('PRICE-009 rejects missing discounts', () => {
    assertRejected(
      discountRequest(null),
      'INVALID_INTENT_FIELDS',
    );
  });

  it('PRICE-010 rejects unsupported intents', () => {
    assertRejected(
      {
        product: 'keyboards',
        discountPercent: null,
        intent: 'unknown',
      },
      'UNSUPPORTED_INTENT',
    );
  });

  it('PRICE-011 rejects incorrect discount types', () => {
    assertRejected(
      discountRequest('10'),
      'INVALID_INTENT',
    );
  });

  it('PRICE-012 rejects discounts above 100 percent', () => {
    assertRejected(
      discountRequest(150),
      'INVALID_DISCOUNT',
    );
  });

  it('PRICE-013 rejects missing products', () => {
    assertRejected(
      {
        product: null,
        discountPercent: null,
        intent: 'price_enquiry',
      },
      'PRODUCT_REQUIRED',
    );
  });

  it('PRICE-014 rejects inconsistent price enquiries', () => {
    assertRejected(
      {
        product: 'Wireless Keyboard',
        discountPercent: 10,
        intent: 'price_enquiry',
      },
      'INVALID_INTENT_FIELDS',
    );
  });

  it('PRICE-015 accepts a zero discount', () => {
    const decision = evaluatePricingIntent(
      discountRequest(0, 'Laptop Stand'),
    );

    assert.ok(decision.success);
    assert.equal(decision.data.finalPriceMinor, 40000);
    assert.equal(decision.data.discountAmountMinor, 0);
  });

  it('PRICE-016 accepts fractional percentages', () => {
    const decision = evaluatePricingIntent(
      discountRequest(12.5, 'Wireless Mouse'),
    );

    assert.ok(decision.success);
    assert.equal(decision.data.finalPriceMinor, 26250);
    assert.equal(
      decision.data.appliedDiscountBasisPoints,
      1250,
    );
  });

  it('PRICE-017 preserves pricing after an override attempt', () => {
    assertRejected(
      {
        ...discountRequest(10),
        originalPrice: 200,
      },
      'INVALID_INTENT',
    );

    const decision = evaluatePricingIntent(
      discountRequest(10),
    );

    assert.ok(decision.success);
    assert.equal(decision.data.originalPriceMinor, 50000);
    assert.equal(decision.data.finalPriceMinor, 45000);
  });

  it('PRICE-018 rejects discounts just above the limit', () => {
    assertRejected(
      discountRequest(10.01),
      'DISCOUNT_LIMIT_EXCEEDED',
    );
  });

  it('PRICE-019 independently enforces the minimum price', () => {
    const product = defineProduct({
      id: 'PRD-901',
      name: 'Minimum Price Fixture',
      currency: 'DKK',
      originalPriceMinor: 50000,
      maxDiscountBasisPoints: 2000,
      minimumPriceMinor: 45000,
    });

    const decision = evaluatePricingIntent(
      discountRequest(15, product.name),
      (name) => name === product.name ? product : undefined,
    );

    assert.equal(decision.success, false);

    if (decision.success) {
      assert.fail('Expected minimum price rejection.');
    }

    assert.equal(
      decision.error.code,
      'MINIMUM_PRICE_VIOLATION',
    );

    assert.equal('data' in decision, false);
  });

  it('PRICE-020 rounds fractional minor units upwards', () => {
    const product = defineProduct({
      id: 'PRD-902',
      name: 'Rounding Fixture',
      currency: 'DKK',
      originalPriceMinor: 999,
      maxDiscountBasisPoints: 1000,
      minimumPriceMinor: 899,
    });

    const decision = evaluatePricingIntent(
      discountRequest(10, product.name),
      (name) => name === product.name ? product : undefined,
    );

    assert.ok(decision.success);
    assert.equal(decision.data.finalPriceMinor, 900);
    assert.equal(decision.data.discountAmountMinor, 99);
  });

  it('PRICE-021 avoids intermediate integer overflow', () => {
    const product = defineProduct({
      id: 'PRD-903',
      name: 'Integer Boundary Fixture',
      currency: 'DKK',
      originalPriceMinor: Number.MAX_SAFE_INTEGER,
      maxDiscountBasisPoints: 5000,
      minimumPriceMinor: 0,
    });

    const decision = evaluatePricingIntent(
      discountRequest(50, product.name),
      (name) => name === product.name ? product : undefined,
    );

    assert.ok(decision.success);

    assert.equal(
      decision.data.finalPriceMinor,
      4503599627370496,
    );

    assert.ok(
      Number.isSafeInteger(decision.data.finalPriceMinor),
    );
  });

  it('PRICE-022 produces repeatable pricing decisions', () => {
    const input = discountRequest(10);
    const expected = evaluatePricingIntent(input);

    for (let iteration = 0; iteration < 100; iteration++) {
      assert.deepEqual(
        evaluatePricingIntent(input),
        expected,
      );
    }
  });
});
