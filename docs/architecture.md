# AI Risk Lab — Architecture

## Project objective

Explore AI system implementation, evaluation,
observability, resilience and technical risk assurance.

## ADR-001: Monorepo architecture

### Status

Accepted

### Context

The project requires a frontend, backend, shared
contracts, evaluation tooling and documentation.

### Decision

Use a monorepo managed through npm workspaces.

### Rationale

- Centralised dependency management.
- Shared TypeScript contracts.
- Coordinated application changes.
- Consistent version control.
- Minimal additional tooling.

### Trade-offs

- Increased repository-level coupling.
- Potential build complexity as the project grows.
- Requires clearly defined package boundaries.

### Alternatives considered

- Separate repositories.
- Nx.
- Turborepo.