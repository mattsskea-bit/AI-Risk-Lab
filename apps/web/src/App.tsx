import { Container, Grid, GridItem, Stack } from "./components/layout";

import { PricingWorkspace } from "./features/pricing";
import { SystemSidebar } from "./features/system";

import "./App.scss";

function App() {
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

            <h2 id="app__section-title" className="app__section-title">
              Pricing assistant
            </h2>

            <p className="app__section-description">
              Natural language requests. Controlled financial decisions.
            </p>
          </Stack>
        </header>

        <Grid className="app__workspace" data-cy="app-grid">
          <GridItem span={12} lg={8} data-cy="pricing-column">
            <PricingWorkspace />
          </GridItem>

          <GridItem span={12} lg={4} data-cy="status-column">
            <SystemSidebar />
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
