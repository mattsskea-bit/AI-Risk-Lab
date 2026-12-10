import { Stack } from "../../../components/layout";
import { Alert, Card, Spinner } from "../../../components/ui";

import type { PricingState } from "../../../hooks/pricing.types";

import { formatDuration } from "../utils/pricing.formatters";

import "./PricingFeedback.scss";

export interface PricingFeedbackProps {
  readonly state: Exclude<PricingState, { status: "success" }>;
}

export function PricingFeedback({ state }: PricingFeedbackProps) {
  switch (state.status) {
    case "idle":
      return (
        <Card className="pricing-feedback" data-cy="pricing-idle">
          <Alert variant="info" title="Ready for verification">
            Submit a pricing request to receive a verified result.
          </Alert>
        </Card>
      );

    case "loading":
      return (
        <Card className="pricing-feedback" data-cy="pricing-loading">
          <div
            className="pricing-feedback__loading"
            role="status"
            aria-atomic="true"
          >
            <Spinner size="lg" />

            <Stack gap="xs">
              <h3 className="pricing-feedback__title">
                Verifying your request
              </h3>

              <p className="pricing-feedback__description">
                Interpreting your request and applying pricing controls.
              </p>

              <p className="pricing-feedback__hint">
                This may take a moment while the local AI model processes your
                request.
              </p>
            </Stack>
          </div>
        </Card>
      );

    case "rejected":
    case "error": {
      const isRejection = state.status === "rejected";
      const { failure, durationMs } = state;

      return (
        <Card className="pricing-feedback" data-cy={`pricing-${state.status}`}>
          <Stack gap="sm">
            <Alert
              variant={isRejection ? "warning" : "error"}
              title={
                isRejection ? "Request rejected" : "Verification unavailable"
              }
              announcement={isRejection ? "polite" : "assertive"}
            >
              {failure.error.message}
            </Alert>

            <dl className="pricing-feedback__metadata">
              <div className="pricing-feedback__metadata-item">
                <dt>Error code</dt>
                <dd data-cy="pricing-error-code">{failure.error.code}</dd>
              </div>

              {failure.source === "api" && (
                <div className="pricing-feedback__metadata-item">
                  <dt>Request ID</dt>
                  <dd data-cy="pricing-error-request-id">
                    {failure.requestId}
                  </dd>
                </div>
              )}

              <div className="pricing-feedback__metadata-item">
                <dt>Request duration</dt>
                <dd>{formatDuration(durationMs)}</dd>
              </div>
            </dl>
          </Stack>
        </Card>
      );
    }

    case "cancelled":
      return (
        <Card className="pricing-feedback" data-cy="pricing-cancelled">
          <Stack gap="sm">
            <Alert
              variant="info"
              title="Request cancelled"
              announcement="polite"
            >
              No pricing result was accepted. You can submit another request.
            </Alert>

            <p className="pricing-feedback__hint">
              Request duration: {formatDuration(state.durationMs)}
            </p>
          </Stack>
        </Card>
      );
  }
}
