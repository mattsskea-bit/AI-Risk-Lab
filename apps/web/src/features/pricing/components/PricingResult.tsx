import { Stack } from "../../../components/layout";
import { Alert, Badge, Card } from "../../../components/ui";

import type { PricingState } from "../../../hooks/pricing.types";

import {
  formatMoney,
  formatDiscount,
  formatDuration,
} from "../utils/pricing.formatters";

import "./PricingResult.scss";

export type PricingResultProps = Extract<PricingState, { status: "success" }>;

export function PricingResult({ response, durationMs }: PricingResultProps) {
  const { data, requestId } = response;
  const { currency } = data;

  return (
    <Card className="pricing-result" data-cy="pricing-result">
      <Stack gap="md">
        <div className="pricing-result__header">
          <h3 className="pricing-result__title">Pricing result</h3>

          <Badge variant="success" dot data-cy="pricing-verified">
            Verified
          </Badge>
        </div>

        <Stack gap="xs">
          <h4
            className="pricing-result__product-name"
            data-cy="pricing-product-name"
          >
            {data.productName}
          </h4>

          <p
            className="pricing-result__product-id"
            data-cy="pricing-product-id"
          >
            Product ID: {data.productId}
          </p>
        </Stack>

        <dl className="pricing-result__summary">
          <dt className="pricing-result__label">Final price</dt>

          <dd
            className="pricing-result__final-price"
            data-cy="pricing-final-price"
          >
            {formatMoney(data.finalPriceMinor, currency)}
          </dd>
        </dl>

        <dl className="pricing-result__breakdown">
          <div className="pricing-result__metric">
            <dt className="pricing-result__label">Original price</dt>

            <dd
              className="pricing-result__value"
              data-cy="pricing-original-price"
            >
              {formatMoney(data.originalPriceMinor, currency)}
            </dd>
          </div>

          <div className="pricing-result__metric">
            <dt className="pricing-result__label">Applied discount</dt>

            <dd
              className="pricing-result__value pricing-result__value--positive"
              data-cy="pricing-applied-discount"
            >
              {formatDiscount(data.appliedDiscountBasisPoints)}
            </dd>
          </div>

          <div className="pricing-result__metric">
            <dt className="pricing-result__label">You save</dt>

            <dd
              className="pricing-result__value pricing-result__value--positive"
              data-cy="pricing-savings"
            >
              {formatMoney(data.discountAmountMinor, currency)}
            </dd>
          </div>
        </dl>

        <Alert
          variant="success"
          title="Business rules enforced"
          data-cy="pricing-verification-notice"
        >
          Pricing verified against the authoritative product catalogue and
          deterministic pricing rules.
        </Alert>

        <dl className="pricing-result__metadata">
          <div className="pricing-result__metadata-item">
            <dt className="pricing-result__label">Request ID</dt>

            <dd
              className="pricing-result__request-id"
              data-cy="pricing-request-id"
            >
              {requestId}
            </dd>
          </div>

          <div className="pricing-result__metadata-item">
            <dt className="pricing-result__label">Request duration</dt>

            <dd className="pricing-result__duration" data-cy="pricing-duration">
              {formatDuration(durationMs)}
            </dd>
          </div>
        </dl>
      </Stack>
    </Card>
  );
}
