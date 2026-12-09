import { Container, Grid, GridItem, Stack } from "./components/layout";

import { Alert, Badge, Button, Card } from "./components/ui";

import type { BadgeVariant } from "./components/ui";

import { useHealth } from "./hooks/useHealth";

import "./App.scss";

function App() {
  const { state, refresh } = useHealth();

  const isLoading = state.status === "loading";

  const backendStatus =
    state.status === "loading"
      ? "Checking..."
      : state.status === "success"
        ? "Operational"
        : "Unavailable";

  const backendVariant: BadgeVariant =
    state.status === "loading"
      ? "info"
      : state.status === "success"
        ? "success"
        : "error";

  return (
    <main className="app" data-cy="app">
      <Container data-cy="app-container">
        <header className="app__header">
          <Stack gap="md">
            <span className="app__eyebrow">
              AI ENGINEERING &amp; RISK ASSURANCE
            </span>

            <h1 className="app__title">AI Risk Lab</h1>

            <p className="app__description">
              An experimental environment for exploring AI implementation,
              evaluation, observability and technical risk assurance.
            </p>
          </Stack>
        </header>

        <Grid className="app__workspace" data-cy="app-grid">
          <GridItem span={12} lg={8} data-cy="pricing-column">
            <section aria-labelledby="workspace-title">
              <Card variant="outlined" className="workspace-placeholder">
                <Stack gap="md">
                  <h2
                    id="workspace-title"
                    className="workspace-placeholder__title"
                  >
                    Pricing assistant
                  </h2>

                  <p className="workspace-placeholder__description">
                    The controlled AI pricing workspace is currently under
                    development.
                  </p>
                </Stack>
              </Card>
            </section>
          </GridItem>

          <GridItem span={12} lg={4} data-cy="status-column">
            <section
              aria-labelledby="system-status-title"
              data-cy="system-status"
            >
              <Card hoverable>
                <Stack gap="md">
                  <h2 id="system-status-title" className="status-panel__title">
                    System status
                  </h2>

                  <dl className="status-panel__list">
                    <div className="status-panel__row">
                      <dt className="status-panel__label">Frontend</dt>

                      <dd className="status-panel__value">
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

                    <div className="status-panel__row">
                      <dt className="status-panel__label">Backend API</dt>

                      <dd
                        className="status-panel__value"
                        aria-live="polite"
                        aria-atomic="true"
                      >
                        <Badge
                          variant={backendVariant}
                          size="sm"
                          dot
                          data-cy="backend-status"
                        >
                          {backendStatus}
                        </Badge>
                      </dd>
                    </div>

                    <div className="status-panel__row">
                      <dt className="status-panel__label">LLM service</dt>

                      <dd className="status-panel__value">
                        <Badge variant="neutral" size="sm" data-cy="llm-status">
                          Configured &mdash; not verified
                        </Badge>
                      </dd>
                    </div>

                    <div className="status-panel__row">
                      <dt className="status-panel__label">Evaluation engine</dt>

                      <dd className="status-panel__value">
                        <Badge
                          variant="neutral"
                          size="sm"
                          data-cy="evaluation-status"
                        >
                          Not implemented
                        </Badge>
                      </dd>
                    </div>
                  </dl>

                  <div
                    className="status-panel__details"
                    aria-live="polite"
                    aria-atomic="true"
                    data-cy="status-details"
                  >
                    {state.status === "success" && (
                      <Stack gap="xs">
                        <p className="status-panel__detail">
                          Last checked:{" "}
                          {new Date(state.checkedAt).toLocaleTimeString()}
                        </p>

                        <p className="status-panel__detail">
                          API uptime: {Math.floor(state.data.uptime)} seconds
                        </p>
                      </Stack>
                    )}

                    {state.status === "error" && (
                      <Stack gap="xs">
                        <Alert
                          variant="error"
                          title="Backend unavailable"
                          data-cy="health-error"
                        >
                          {state.error.message}
                        </Alert>

                        <p className="status-panel__detail">
                          Error code: {state.error.code}
                        </p>

                        <p className="status-panel__detail">
                          Last checked:{" "}
                          {new Date(state.checkedAt).toLocaleTimeString()}
                        </p>
                      </Stack>
                    )}
                  </div>

                  <Button
                    variant="secondary"
                    size="md"
                    loading={isLoading}
                    loadingLabel="Checking status..."
                    fullWidth
                    onClick={refresh}
                    data-cy="health-refresh"
                  >
                    Refresh status
                  </Button>
                </Stack>
              </Card>
            </section>
          </GridItem>
        </Grid>

        <footer className="app__footer">
          AI Risk Lab &mdash; Development environment
        </footer>
      </Container>
    </main>
  );
}

export default App;
