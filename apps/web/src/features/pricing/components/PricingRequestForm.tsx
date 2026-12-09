import type { FormEvent } from "react";

import { Stack } from "../../../components/layout";
import { Button, Card, TextArea } from "../../../components/ui";

import "./PricingRequestForm.scss";

const MAX_MESSAGE_LENGTH = 1000;

export interface PricingRequestFormProps {
  readonly message: string;
  readonly isLoading: boolean;
  readonly onMessageChange: (message: string) => void;
  readonly onSubmit: () => void;
  readonly onCancel: () => void;
  readonly onReset: () => void;
}

export function PricingRequestForm({
  message,
  isLoading,
  onMessageChange,
  onSubmit,
  onCancel,
  onReset,
}: PricingRequestFormProps) {
  const canSubmit =
    !isLoading &&
    message.trim().length > 0 &&
    message.length <= MAX_MESSAGE_LENGTH;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (canSubmit) {
      onSubmit();
    }
  }

  return (
    <Card className="pricing-request-form">
      <form onSubmit={handleSubmit} data-cy="pricing-form">
        <Stack gap="md">
          <Stack gap="xs">
            <h3 className="pricing-request-form__title">
              Submit a pricing request
            </h3>

            <p className="pricing-request-form__description">
              Ask about a product price or request a discount using natural
              language.
            </p>
          </Stack>

          <TextArea
            label="Your request"
            value={message}
            onChange={(event) => onMessageChange(event.target.value)}
            description="Include the product name and requested discount, if applicable."
            placeholder="Can I have a 10% discount on the Wireless Keyboard?"
            maxLength={MAX_MESSAGE_LENGTH}
            rows={5}
            showCharacterCount
            required
            readOnly={isLoading}
            data-cy="pricing-message"
          />

          <div className="pricing-request-form__actions">
            <Button
              type="submit"
              disabled={!canSubmit}
              loading={isLoading}
              loadingLabel="Verifying request..."
              data-cy="pricing-submit"
            >
              Verify pricing request
            </Button>

            {isLoading && (
              <Button
                variant="secondary"
                onClick={onCancel}
                data-cy="pricing-cancel"
              >
                Cancel
              </Button>
            )}

            <Button
              variant="secondary"
              onClick={onReset}
              data-cy="pricing-reset"
            >
              Reset
            </Button>
          </div>

          <p className="pricing-request-form__notice">
            AI interprets your request. Pricing decisions are enforced by
            deterministic business rules.
          </p>
        </Stack>
      </form>
    </Card>
  );
}
