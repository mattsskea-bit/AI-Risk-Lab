import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  formatMoney,
  formatDiscount,
  formatDuration,
} from "../../../src/features/pricing/utils/pricing.formatters";

describe("Pricing presentation formatters", () => {
  test("FMT-001: formats original price", () => {
    assert.equal(formatMoney(50_000, "DKK"), "500.00 DKK");
  });

  test("FMT-002: formats final price", () => {
    assert.equal(formatMoney(45_000, "DKK"), "450.00 DKK");
  });

  test("FMT-003: formats zero monetary value", () => {
    assert.equal(formatMoney(0, "DKK"), "0.00 DKK");
  });

  test("FMT-004: preserves minor currency units", () => {
    assert.equal(formatMoney(1, "DKK"), "0.01 DKK");
    assert.equal(formatMoney(999, "DKK"), "9.99 DKK");
  });

  test("FMT-005: formats thousands separators", () => {
    assert.equal(formatMoney(150_000, "DKK"), "1,500.00 DKK");
  });

  test("FMT-006: preserves maximum safe monetary value", () => {
    assert.equal(
      formatMoney(Number.MAX_SAFE_INTEGER, "DKK"),
      "90,071,992,547,409.91 DKK",
    );
  });

  test("FMT-007: formats whole percentage discount", () => {
    assert.equal(formatDiscount(1000), "10%");
  });

  test("FMT-008: formats fractional percentage discount", () => {
    assert.equal(formatDiscount(1255), "12.55%");
    assert.equal(formatDiscount(1), "0.01%");
  });

  test("FMT-009: formats discount boundaries", () => {
    assert.equal(formatDiscount(0), "0%");
    assert.equal(formatDiscount(10_000), "100%");
  });

  test("FMT-010: formats request duration", () => {
    assert.equal(formatDuration(2430), "2.43 s");
  });

  test("FMT-011: formats subsecond duration", () => {
    assert.equal(formatDuration(125), "0.13 s");
  });

  test("FMT-012: formats zero duration", () => {
    assert.equal(formatDuration(0), "0.00 s");
  });
});
