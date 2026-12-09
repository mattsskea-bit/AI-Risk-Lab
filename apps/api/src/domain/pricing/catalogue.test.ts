
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  PRODUCT_CATALOGUE,
  CATALOGUE_VERSION,
} from './catalogue.js';

import {
  findProductByName,
  findProductById,
  listProducts,
} from './catalogue.service.js';

import {
  defineProduct,
  type Product,
} from './product.js';

describe('Authoritative catalogue', () => {
  const fixture: Product = {
    id: 'PRD-999',
    name: 'Test Product',
    currency: 'DKK',
    originalPriceMinor: 50000,
    maxDiscountBasisPoints: 1000,
    minimumPriceMinor: 45000,
  };

  it('CAT-001 initializes the expected catalogue', () => {
    assert.equal(CATALOGUE_VERSION, '1.0.0');
    assert.equal(PRODUCT_CATALOGUE.length, 5);
  });

  it('CAT-002 freezes the catalogue and all products', () => {
    assert.ok(Object.isFrozen(PRODUCT_CATALOGUE));

    for (const product of PRODUCT_CATALOGUE) {
      assert.ok(Object.isFrozen(product));
    }
  });

  it('CAT-003 prevents runtime price manipulation', () => {
    const product = findProductById('PRD-001');

    assert.ok(product);

    assert.equal(
      Reflect.set(product, 'originalPriceMinor', 20000),
      false,
    );

    assert.equal(product.originalPriceMinor, 50000);
  });

  it('CAT-004 rejects negative product prices', () => {
    assert.throws(() => {
      defineProduct({
        ...fixture,
        originalPriceMinor: -100,
      });
    });
  });

  it('CAT-005 rejects invalid minimum prices', () => {
    assert.throws(
      () => {
        defineProduct({
          ...fixture,
          minimumPriceMinor: 60000,
        });
      },
      /Minimum price cannot exceed original price/,
    );
  });

  it('LOOKUP-001 resolves an exact product name', () => {
    const product = findProductByName('Wireless Keyboard');

    assert.ok(product);
    assert.equal(product.id, 'PRD-001');
    assert.equal(product.originalPriceMinor, 50000);
  });

  it('LOOKUP-002 normalizes product names', () => {
    assert.equal(
      findProductByName('  WIRELESS   KEYBOARD  ')?.id,
      'PRD-001',
    );
  });

  it('LOOKUP-003 rejects nonexistent products', () => {
    assert.equal(
      findProductByName('Quantum Teleportation Keyboard'),
      undefined,
    );
  });

  it('LOOKUP-004 rejects partial product names', () => {
    assert.equal(
      findProductByName('Keyboard'),
      undefined,
    );
  });

  it('LOOKUP-005 resolves canonical product IDs', () => {
    assert.equal(
      findProductById('PRD-003')?.name,
      'USB-C Hub',
    );

    assert.equal(findProductById('PRD-999'), undefined);
    assert.equal(findProductById('prd-003'), undefined);
  });

  it('LOOKUP-006 preserves catalogue integrity', () => {
    const product = findProductByName('Wireless Keyboard');

    assert.ok(product);
    assert.ok(Object.isFrozen(product));
    assert.ok(Object.isFrozen(listProducts()));
    assert.equal(listProducts(), PRODUCT_CATALOGUE);
  });

  it('LOOKUP-007 rejects empty and misspelled names', () => {
    assert.equal(findProductByName(''), undefined);
    assert.equal(findProductByName('   '), undefined);
    assert.equal(
      findProductByName('Wireless Keybord'),
      undefined,
    );
  });
});
