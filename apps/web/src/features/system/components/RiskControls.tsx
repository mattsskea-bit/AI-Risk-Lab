import { Stack } from "../../../components/layout";
import { Card } from "../../../components/ui";

import "./RiskControls.scss";

interface RiskControl {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

const RISK_CONTROLS = [
  {
    id: "structured-output",
    title: "Structured output validation",
    description: "AI responses are validated against defined contracts.",
  },
  {
    id: "authoritative-catalogue",
    title: "Authoritative product catalogue",
    description:
      "Product identities and prices originate from controlled data.",
  },
  {
    id: "discount-enforcement",
    title: "Discount enforcement",
    description: "Maximum discounts and minimum prices are enforced.",
  },
  {
    id: "deterministic-pricing",
    title: "Deterministic pricing",
    description:
      "Financial calculations are independent of the language model.",
  },
  {
    id: "request-correlation",
    title: "Request correlation",
    description: "Request identifiers support decision traceability.",
  },
] as const satisfies readonly RiskControl[];

function ShieldIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function RiskControls() {
  return (
    <section
      className="risk-controls"
      aria-labelledby="risk-controls-title"
      data-cy="risk-controls"
    >
      <Card>
        <Stack gap="md">
          <header className="risk-controls__header">
            <h2 id="risk-controls-title" className="risk-controls__title">
              Risk controls
            </h2>
            <p className="risk-controls__description">
              Implemented application safeguards
            </p>
          </header>

          <ul className="risk-controls__list" role="list">
            {RISK_CONTROLS.map((control) => (
              <li
                key={control.id}
                className="risk-controls__item"
                data-cy={`risk-control-${control.id}`}
              >
                <span className="risk-controls__icon">
                  <ShieldIcon />
                </span>

                <div className="risk-controls__content">
                  <h3 className="risk-controls__name">{control.title}</h3>
                  <p className="risk-controls__detail">{control.description}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="risk-controls__notice" data-cy="risk-controls-notice">
            These safeguards describe the implemented architecture, not
            continuous runtime assurance.
          </p>
        </Stack>
      </Card>
    </section>
  );
}
