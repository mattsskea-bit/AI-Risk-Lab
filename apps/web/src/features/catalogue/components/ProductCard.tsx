import type { CatalogueProduct } from "@ai-risk-lab/shared";

import { Stack } from "../../../components/layout";
import { Card } from "../../../components/ui";

import {
  formatMoney,
  formatDiscount,
} from "../../pricing/utils/pricing.formatters";

import "./ProductCard.scss";

interface ProductCardProps {
  product: CatalogueProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { id, name, currency, originalPriceMinor, maxDiscountBasisPoints } =
    product;

  return (
    <Card
      className="product-card"
      padding="sm"
      data-cy="product-card"
      data-product-id={id}
    >
      <Stack gap="sm">
        <header className="product-card__header">
          <p className="product-card__id" data-cy="product-card-id">
            {id}
          </p>

          <h4 className="product-card__name" data-cy="product-card-name">
            {name}
          </h4>
        </header>

        <dl className="product-card__details">
          <div className="product-card__price">
            <dt className="product-card__label">Original price</dt>

            <dd
              className="product-card__price-value"
              data-cy="product-card-price"
            >
              {formatMoney(originalPriceMinor, currency)}
            </dd>
          </div>

          <div className="product-card__discount">
            <dt className="product-card__label">Maximum discount</dt>

            <dd
              className={`product-card__discount-value${
                maxDiscountBasisPoints > 0
                  ? " product-card__discount-value--available"
                  : ""
              }`}
              data-cy="product-card-max-discount"
            >
              {formatDiscount(maxDiscountBasisPoints)}
            </dd>
          </div>
        </dl>
      </Stack>
    </Card>
  );
}
