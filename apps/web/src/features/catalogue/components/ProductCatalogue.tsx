import { useId } from "react";

import { Grid, GridItem, Stack } from "../../../components/layout";
import { Alert, Badge, Button, Card, Spinner } from "../../../components/ui";

import type { CatalogueState } from "../../../hooks/catalogue.types";

import { ProductCard } from "./ProductCard";

import "./ProductCatalogue.scss";

interface ProductCatalogueProps {
  state: CatalogueState;
  onRefresh: () => void;
}

export function ProductCatalogue({ state, onRefresh }: ProductCatalogueProps) {
  const titleId = useId();
  const isLoading = state.status === "loading";

  const catalogue =
    state.status === "success" || state.status === "empty" ? state.data : null;

  return (
    <section
      className="product-catalogue"
      aria-labelledby={titleId}
      data-cy="product-catalogue"
      data-state={state.status}
    >
      <Card>
        <Stack gap="md">
          <header className="product-catalogue__header">
            <div className="product-catalogue__heading">
              <h3 id={titleId} className="product-catalogue__title">
                Product catalogue
              </h3>

              <p className="product-catalogue__description">
                Authoritative products and discount limits
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              loading={isLoading}
              loadingLabel="Refreshing..."
              onClick={onRefresh}
              data-cy="catalogue-refresh"
            >
              {state.status === "error" ? "Retry" : "Refresh"}
            </Button>
          </header>

          <div
            className="product-catalogue__status"
            role="status"
            aria-atomic="true"
          >
            {state.status === "loading" && (
              <div
                className="product-catalogue__loading"
                data-cy="catalogue-loading"
              >
                <Spinner size="sm" />
                <span>Retrieving product catalogue...</span>
              </div>
            )}

            {catalogue && (
              <div className="product-catalogue__metadata">
                <Badge variant="neutral" data-cy="catalogue-product-count">
                  {catalogue.products.length}{" "}
                  {catalogue.products.length === 1 ? "product" : "products"}
                </Badge>

                <span data-cy="catalogue-version">
                  Version {catalogue.version}
                </span>
              </div>
            )}

            {state.status === "error" && (
              <span className="u-visually-hidden">
                Product catalogue unavailable.
              </span>
            )}
          </div>

          <div className="product-catalogue__content" aria-busy={isLoading}>
            {state.status === "success" && (
              <Grid className="product-catalogue__grid" gap="compact">
                {state.data.products.map((product) => (
                  <GridItem key={product.id} span={12} sm={6} xl={4}>
                    <ProductCard product={product} />
                  </GridItem>
                ))}
              </Grid>
            )}

            {state.status === "empty" && (
              <Alert
                variant="info"
                title="No products available"
                announcement="off"
                data-cy="catalogue-empty"
              >
                The catalogue currently contains no products.
              </Alert>
            )}

            {state.status === "error" && (
              <Stack gap="xs">
                <Alert
                  variant="error"
                  title="Catalogue unavailable"
                  announcement="off"
                  data-cy="catalogue-error"
                >
                  {state.error.message}
                </Alert>

                <p
                  className="product-catalogue__error-code"
                  data-cy="catalogue-error-code"
                >
                  Error code: {state.error.code}
                </p>
              </Stack>
            )}
          </div>

          <p className="product-catalogue__notice" data-cy="catalogue-notice">
            Displayed discount limits are informational. All pricing decisions
            are independently enforced by the backend.
          </p>
        </Stack>
      </Card>
    </section>
  );
}
