import { useHealth } from "./hooks/useHealth";

import "./App.scss";

function App() {
  const { state, refresh } = useHealth();

  const isLoading = state.status === "loading";

  const backendStatus = isLoading
    ? "Checking..."
    : state.status === "success"
      ? "Operational"
      : "Unavailable";

  const backendStatusModifier = isLoading
    ? "loading"
    : state.status === "success"
      ? "online"
      : "offline";

  return (
    <main className="app" data-cy="app">
      <header className="app__header">
        <span className="app__eyebrow">
          AI ENGINEERING &amp; RISK ASSURANCE
        </span>

        <h1 className="app__title">AI Risk Lab</h1>

        <p className="app__description">
          An experimental environment for exploring AI implementation,
          evaluation, observability and technical risk assurance.
        </p>
      </header>

      <section
        className="status-panel"
        aria-labelledby="system-status-title"
        data-cy="system-status"
      >
        <h2 id="system-status-title" className="status-panel__title">
          System status
        </h2>

        <dl className="status-panel__list">
          <div className="status-panel__row">
            <dt className="status-panel__label">Frontend</dt>

            <dd
              className="status-panel__value
                         status-panel__value--online"
              data-cy="frontend-status"
            >
              Operational
            </dd>
          </div>

          <div className="status-panel__row">
            <dt className="status-panel__label">Backend API</dt>

            <dd
              className={`status-panel__value status-panel__value--${backendStatusModifier}`}
              aria-live="polite"
              aria-atomic="true"
              data-cy="backend-status"
            >
              {backendStatus}
            </dd>
          </div>

          <div className="status-panel__row">
            <dt className="status-panel__label">LLM service</dt>

            <dd className="status-panel__value" data-cy="llm-status">
              Configured &mdash; not verified
            </dd>
          </div>

          <div className="status-panel__row">
            <dt className="status-panel__label">Evaluation engine</dt>

            <dd className="status-panel__value" data-cy="evaluation-status">
              Not implemented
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
            <>
              <p className="status-panel__detail">
                Last checked: {new Date(state.checkedAt).toLocaleTimeString()}
              </p>

              <p className="status-panel__detail">
                API uptime: {Math.floor(state.data.uptime)} seconds
              </p>
            </>
          )}

          {state.status === "error" && (
            <>
              <p
                className="status-panel__detail
                           status-panel__detail--error"
                data-cy="health-error"
              >
                {state.error.message}
              </p>

              <p className="status-panel__detail">
                Error code: {state.error.code}
              </p>

              <p className="status-panel__detail">
                Last checked: {new Date(state.checkedAt).toLocaleTimeString()}
              </p>
            </>
          )}
        </div>

        <button
          className="status-panel__refresh"
          type="button"
          disabled={isLoading}
          onClick={refresh}
          data-cy="health-refresh"
        >
          {isLoading ? "Checking status..." : "Refresh status"}
        </button>
      </section>

      <footer className="app__footer">
        AI Risk Lab &mdash; Development environment
      </footer>
    </main>
  );
}

export default App;
