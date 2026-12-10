import { useState } from "react";

import { Stack } from "../../components/layout";
import { usePricing } from "../../hooks/usePricing";
import { useCatalogue } from "../../hooks/useCatalogue";

import { ProductCatalogue } from "../catalogue";

import { PricingRequestForm } from "./components/PricingRequestForm";
import { PricingResult } from "./components/PricingResult";
import { PricingFeedback } from "./components/PricingFeedback";

import "./PricingWorkspace.scss";

export function PricingWorkspace() {
  const [message, setMessage] = useState("");
  const { state, isLoading, submit, cancel, reset } = usePricing();
  const { state: catalogueState, refresh: refreshCatalogue } = useCatalogue();

  function handleMessageChange(value: string) {
    if (isLoading || value === message) {
      return;
    }

    setMessage(value);

    if (state.status !== "idle") {
      reset();
    }
  }

  function handleSubmit() {
    void submit(message);
  }

  function handleReset() {
    reset();
    setMessage("");
  }

  return (
    <section
      className="pricing-workspace"
      aria-labelledby="pricing-workspace-title"
      data-cy="pricing-workspace"
    >
      <Stack gap="md">
        <ProductCatalogue state={catalogueState} onRefresh={refreshCatalogue} />

        <PricingRequestForm
          message={message}
          isLoading={isLoading}
          onMessageChange={handleMessageChange}
          onSubmit={handleSubmit}
          onCancel={cancel}
          onReset={handleReset}
        />

        <div
          className="pricing-workspace__outcome"
          data-cy="pricing-outcome"
          data-state={state.status}
        >
          <p className="u-visually-hidden" role="status" aria-atomic="true">
            {state.status === "success"
              ? "Pricing verification complete. Result available."
              : ""}
          </p>

          {state.status === "success" ? (
            <PricingResult {...state} />
          ) : (
            <PricingFeedback state={state} />
          )}
        </div>
      </Stack>
    </section>
  );
}
