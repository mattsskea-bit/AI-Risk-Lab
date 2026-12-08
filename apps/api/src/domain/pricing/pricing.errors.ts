
export const PRICING_ERROR_MESSAGES = Object.freeze({
  INVALID_INTENT:
    'The extracted pricing intent is invalid.',

  UNSUPPORTED_INTENT:
    'The request is not a supported pricing operation.',

  PRODUCT_REQUIRED:
    'A product name is required.',

  PRODUCT_NOT_FOUND:
    'The requested product does not exist in the catalogue.',

  INVALID_INTENT_FIELDS:
    'The extracted fields are inconsistent with the pricing intent.',

  INVALID_DISCOUNT:
    'The discount must be between 0 and 100 percent with no more than two decimal places.',

  DISCOUNT_LIMIT_EXCEEDED:
    'The requested discount exceeds the permitted maximum.',

  MINIMUM_PRICE_VIOLATION:
    'The requested discount would violate the minimum permitted price.',
});

export type PricingErrorCode =
  keyof typeof PRICING_ERROR_MESSAGES;

export interface PricingError {
  readonly code: PricingErrorCode;
  readonly message: string;
}

export function createPricingError(
  code: PricingErrorCode,
): PricingError {
  return {
    code,
    message: PRICING_ERROR_MESSAGES[code],
  };
}
