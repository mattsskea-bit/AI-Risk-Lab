import { Stack } from "../../../components/layout";
import { Alert, Badge, Button, Card } from "../../../components/ui";
import type { BadgeVariant } from "../../../components/ui";
import type { HealthState } from "../../../hooks/useHealth";

import "./SystemStatus.scss";

interface SystemStatusProps {
  state: HealthState;
  onRefresh: () => void;
}

const BACKEND_STATUS = {
  loading: { label: "Checking...", variant: "info" },
  success: { label: "Operational", variant: "success" },
  error: { label: "Unavailable", variant: "error" },
} as const satisfies Record<
  HealthState["status"],
  { label: string; variant: BadgeVariant }
>;

function formatUptime(uptime: number): string {
  const totalSeconds = Math.floor(uptime);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    days > 0 && `${days}d`,
    hours > 0 && `${hours}h`,
    minutes > 0 && `${minutes}m`,
    `${seconds}s`,
  ]
    .filter(Boolean)
    .join(" ");
}

export function SystemStatus({ state, onRefresh }: SystemStatusProps) {
  const isLoading = state.status === "loading";
  const backend = BACKEND_STATUS[state.status];

  return (
    <section
      className="system-status"
      aria-labelledby="system-status-title"
      data-cy="system-status"
    >
      <Card>
        <Stack gap="md">
          <header className="system-status__header">
            <h2 id="system-status-title" className="system-status__title">
              System status
            </h2>
            <p className="system-status__description">
              Application and service availability
            </p>
          </header>

          <dl className="system-status__list">
            <div className="system-status__row">
              <dt className="system-status__label">Frontend</dt>
              <dd className="system-status__value">
                <Badge
                  variant="success"
                  size="sm"
                  dot
                  data-cy="frontend-status"
                >
                  Operational
                </Badge>
              </dd>
            </div>

            <div className="system-status__row">
              <dt className="system-status__label">Backend API</dt>
              <dd
                className="system-status__value"
                aria-live="polite"
                aria-atomic="true"
              >
                <Badge
                  variant={backend.variant}
                  size="sm"
                  dot
                  data-cy="backend-status"
                >
                  {backend.label}
                </Badge>
              </dd>
            </div>

            <div className="system-status__row">
              <dt className="system-status__label">LLM provider</dt>
              <dd className="system-status__value">
                <Badge variant="neutral" size="sm" data-cy="llm-status">
                  Not verified
                </Badge>
              </dd>
            </div>

            <div className="system-status__row">
              <dt className="system-status__label">AI evaluation</dt>
              <dd className="system-status__value">
                <Badge variant="warning" size="sm" data-cy="evaluation-status">
                  Pending
                </Badge>
              </dd>
            </div>
          </dl>

          <div className="system-status__details" data-cy="status-details">
            {state.status === "error" && (
              <Stack gap="xs">
                <Alert
                  variant="error"
                  title="Backend unavailable"
                  announcement="off"
                  data-cy="health-error"
                >
                  {state.error.message}
                </Alert>

                <p
                  className="system-status__detail"
                  data-cy="health-error-code"
                >
                  Error code: {state.error.code}
                </p>
              </Stack>
            )}

            {state.status !== "loading" && (
              <dl className="system-status__metadata">
                <div className="system-status__metadata-row">
                  <dt>Last checked</dt>
                  <dd data-cy="health-last-checked">
                    <time dateTime={state.checkedAt}>
                      {new Date(state.checkedAt).toLocaleTimeString()}
                    </time>
                  </dd>
                </div>

                {state.status === "success" && (
                  <div className="system-status__metadata-row">
                    <dt>Backend uptime</dt>
                    <dd data-cy="health-uptime">
                      {formatUptime(state.data.uptime)}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>

          <Button
            variant="secondary"
            size="md"
            loading={isLoading}
            loadingLabel="Checking status..."
            fullWidth
            onClick={onRefresh}
            data-cy="health-refresh"
          >
            Refresh status
          </Button>

          <p className="system-status__notice">
            Backend liveness does not establish AI provider availability.
          </p>
        </Stack>
      </Card>
    </section>
  );
}
