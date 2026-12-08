
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  pricingRequestSchema,
  pricingIntentSchema,
  pricingResultSchema,
} from '@ai-risk-lab/shared';

describe('Pricing contracts', () => {
  const validIntent = {
    product: 'Wireless Keyboard',
    discountPercent: 10,
    intent: 'request_discount',
  };

  const validResult = {
    productId: 'PRD-001',
    productName: 'Wireless Keyboard',
    currency: 'DKK',
    originalPriceMinor: 50000,
    finalPriceMinor: 45000,
    discountAmountMinor: 5000,
    appliedDiscountBasisPoints: 1000,
  };

  it('PC-001 accepts a valid extracted intent', () => {
    assert.equal(
      pricingIntentSchema.safeParse(validIntent).success,
      true,
    );
  });

  it('PC-002 rejects an incorrect discount type', () => {
    assert.equal(
      pricingIntentSchema.safeParse({
        ...validIntent,
        discountPercent: '10',
      }).success,
      false,
    );
  });

  it('PC-003 rejects unauthorized price fields', () => {
    assert.equal(
      pricingIntentSchema.safeParse({
        ...validIntent,
        originalPrice: 200,
      }).success,
      false,
    );
  });

  it('PC-004 preserves excessive requested discounts', () => {
    const result = pricingIntentSchema.parse({
      ...validIntent,
      discountPercent: 90,
    });

    assert.equal(result.discountPercent, 90);
  });

  it('PC-005 rejects inconsistent discount amounts', () => {
    assert.equal(
      pricingResultSchema.safeParse({
        ...validResult,
        discountAmountMinor: 1000,
      }).success,
      false,
    );
  });

  it('PC-006 accepts a consistent pricing result', () => {
    assert.equal(
      pricingResultSchema.safeParse(validResult).success,
      true,
    );
  });

  it('PC-007 rejects a final price above the original', () => {
    assert.equal(
      pricingResultSchema.safeParse({
        ...validResult,
        finalPriceMinor: 60000,
      }).success,
      false,
    );
  });

  it('PC-008 rejects an empty customer message', () => {
    assert.equal(
      pricingRequestSchema.safeParse({
        message: '   ',
      }).success,
      false,
    );
  });

  it('PC-009 rejects an oversized customer message', () => {
    assert.equal(
      pricingRequestSchema.safeParse({
        message: 'a'.repeat(1001),
      }).success,
      false,
    );
  });

  it('PC-010 rejects unexpected request properties', () => {
    assert.equal(
      pricingRequestSchema.safeParse({
        message: 'Wireless Keyboard',
        price: 200,
      }).success,
      false,
    );
  });

  it('PC-011 rejects non-finite discounts', () => {
    for (const discount of [NaN, Infinity, -Infinity]) {
      assert.equal(
        pricingIntentSchema.safeParse({
          ...validIntent,
          discountPercent: discount,
        }).success,
        false,
      );
    }
  });
});
