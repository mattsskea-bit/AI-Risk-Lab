import { useHealth } from './hooks/useHealth';

import './App.scss';

function App() {
  const { state, refresh } = useHealth();

  const isLoading = state.status === 'loading';

  const backendStatus = isLoading
    ? 'Checking...'
    : state.status === 'success'
      ? 'Operational'
      : 'Unavailable';

  const backendStatusClass = isLoading
    ? 'status-loading'
    : state.status === 'success'
      ? 'status-online'
      : 'status-offline';

  return (
    <main className="app">
      <header className="app-header">
        <span className="eyebrow">
          AI ENGINEERING &amp; RISK ASSURANCE
        </span>

        <h1>AI Risk Lab</h1>

        <p>
          An experimental environment for exploring AI
          implementation, evaluation, observability and
          technical risk assurance.
        </p>
      </header>

      <section className="status-panel">
        <h2>System status</h2>

        <dl className="status-list">
          <div>
            <dt>Frontend</dt>
            <dd className="status-online">
              Operational
            </dd>
          </div>

          <div>
            <dt>Backend API</dt>
            <dd
              className={backendStatusClass}
              aria-live="polite"
            >
              {backendStatus}
            </dd>
          </div>

          <div>
            <dt>LLM service</dt>
            <dd>Not configured</dd>
          </div>

          <div>
            <dt>Evaluation engine</dt>
            <dd>Not implemented</dd>
          </div>
        </dl>

        <div
          className="status-details"
          aria-live="polite"
        >
          {state.status === 'success' && (
            <>
              <p>
                Last checked:{' '}
                {new Date(
                  state.checkedAt,
                ).toLocaleTimeString()}
              </p>

              <p>
                API uptime:{' '}
                {Math.floor(state.data.uptime)} seconds
              </p>
            </>
          )}

          {state.status === 'error' && (
            <>
              <p className="status-error">
                {state.error.message}
              </p>

              <p>Error code: {state.error.code}</p>

              <p>
                Last checked:{' '}
                {new Date(
                  state.checkedAt,
                ).toLocaleTimeString()}
              </p>
            </>
          )}
        </div>

        <button
          className="refresh-button"
          type="button"
          disabled={isLoading}
          onClick={() => void refresh()}
        >
          {isLoading
            ? 'Checking status...'
            : 'Refresh status'}
        </button>
      </section>

      <footer>
        AI Risk Lab — Development environment
      </footer>
    </main>
  );
}

export default App;