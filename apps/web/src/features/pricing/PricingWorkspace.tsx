import { useState } from "react";

import { Stack } from "../../components/layout";
import { usePricing } from "../../hooks/usePricing";

import { PricingRequestForm } from "./components/PricingRequestForm";
import { PricingResult } from "./components/PricingResult";
import { PricingFeedback } from "./components/PricingFeedback";

import "./PricingWorkspace.scss";

export function PricingWorkspace() {
  const [message, setMessage] = useState("");
  const { state, isLoading, submit, cancel, reset } = usePricing();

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
        <header className="pricing-workspace__header">
          <h2 id="pricing-workspace-title" className="pricing-workspace__title">
            Pricing assistant
          </h2>

          <p className="pricing-workspace__description">
            Natural language requests. Controlled financial decisions.
          </p>
        </header>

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
