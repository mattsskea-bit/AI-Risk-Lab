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


## ADR-002: Express TypeScript backend

### Status

Accepted

### Context

The application requires a server-side boundary
for AI integration, business logic, validation,
security controls and observability.

### Decision

Use Express 5 with TypeScript and native
Node.js ECMAScript modules.

Separate application configuration from
server startup, routing and controllers.

### Rationale

- Explicit control over the HTTP request lifecycle.
- Clear separation of responsibilities.
- Independent backend deployment.
- Improved application testability.
- Minimal framework abstraction.
- Server-side enforcement of business rules.

### Trade-offs

- Architectural conventions must be maintained manually.
- Additional middleware is required for advanced controls.
- Runtime validation must be implemented explicitly.
- Operational concerns require dedicated implementation.

### Alternatives considered

- NestJS.
- Fastify.
- Next.js server-side capabilities.

### Initial security controls

- Localhost binding by default.
- Security-related HTTP headers.
- JSON request body size limit.
- Framework identification header disabled.
- Fail-fast port configuration validation.

### Known limitations

- No authentication or authorisation.
- No rate limiting.
- No structured logging or distributed tracing.
- No centralised error-handling middleware.
- No external dependency readiness checks.
- No AI-specific risk controls.

The initial health endpoint represents liveness,
not full system readiness or functional correctness.
