import './App.scss';


function App() {
  return (
    <main className="app">
      <header className="app-header">
        <span className="eyebrow">
          AI ENGINEERING & RISK ASSURANCE
        </span>

        <h1>AI Risk Lab</h1>

        <p>
          An experimental environment for exploring
          AI implementation, evaluation, observability
          and technical risk assurance.
        </p>
      </header>

      <section className="status-panel">
        <h2>System status</h2>

        <dl className="status-list">
          <div>
            <dt>Frontend</dt>
            <dd className="status-online">Operational</dd>
          </div>

          <div>
            <dt>Backend API</dt>
            <dd>Not connected</dd>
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
      </section>

      <footer>
        AI Risk Lab — Development environment
      </footer>
    </main>
  );
}

export default App;