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

## ADR-003 — Shared API contracts and frontend/backend communication

**Status:** Accepted

### Context

AI Risk Lab consists of a React frontend and an Express backend that communicate through HTTP and JSON. Independently maintained API definitions could introduce contract inconsistencies, while TypeScript alone cannot guarantee the validity of external runtime data.

### Decision

Introduce an internal shared workspace package containing API contracts and runtime validation schemas using Zod.

Use the Vite development proxy to forward relative `/api` requests to the Express backend.

Separate frontend communication into transport, service, state management and presentation layers.

### Rationale

- Establish a single source of truth for API contracts.
- Detect incompatible or malformed runtime responses.
- Decouple frontend code from backend host configuration.
- Avoid unnecessary cross-origin configuration during local development.
- Enable reusable HTTP communication and error handling.
- Support future LLM response validation and technical risk assessment.

### Initial resilience controls

- Explicit HTTP status validation.
- Runtime JSON response validation.
- Five-second timeout for health requests.
- Request cancellation during component cleanup.
- Cancellation of superseded requests.
- Explicit loading, success and failure states.
- Manual recovery through status refresh.

### Trade-offs

- The shared package must be compiled before dependent applications.
- Changes to shared contracts may require rebuilding or restarting consuming applications.
- Runtime validation introduces an additional dependency and processing overhead.
- The Vite development proxy does not provide production routing.
- Modern browser cancellation APIs may require compatibility measures for older environments.

### Known limitations

- No automatic retry or periodic health polling.
- No production reverse proxy configuration.
- No automated integration or resilience tests.
- No structured request logging or distributed tracing.
- Client-side cancellation does not guarantee cancellation of backend processing.
- Health endpoint indicates backend liveness rather than dependency readiness or AI correctness.

### Verification approach

Manually verify successful communication, backend unavailability, recovery, contract violations, HTTP failures, request timeouts and loading behaviour. Record actual outcomes separately from expected outcomes.