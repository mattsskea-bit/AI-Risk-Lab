import { Grid, GridItem } from "../../components/layout";
import { useHealth } from "../../hooks/useHealth";

import { SystemStatus } from "./components/SystemStatus";
import { RiskControls } from "./components/RiskControls";

import "./SystemSidebar.scss";

export function SystemSidebar() {
  const { state, refresh } = useHealth();

  return (
    <aside
      className="system-sidebar"
      aria-label="System status and risk controls"
      data-cy="system-sidebar"
    >
      <Grid className="system-sidebar__grid">
        <GridItem span={12} md={6} lg={12}>
          <SystemStatus state={state} onRefresh={refresh} />
        </GridItem>

        <GridItem span={12} md={6} lg={12}>
          <RiskControls />
        </GridItem>
      </Grid>
    </aside>
  );
}
