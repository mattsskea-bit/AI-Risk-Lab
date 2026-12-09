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

---

## ADR-004 — Local LLM Infrastructure and Initial Model Selection

### Status

Accepted — Experimental implementation

### Date

2026-12-03

### Context

AI Risk Lab requires a language model inference capability
to support experimentation with:

- AI system implementation.
- Natural language processing.
- Structured model outputs.
- Automated model evaluation.
- Technical risk assurance.
- Observability and performance monitoring.
- Resilience and failure handling.
- Future agentic AI capabilities.

The project operates under a zero-additional-expenditure
constraint and must initially execute on existing
development hardware.

The available hardware consists of:

- AMD Ryzen 5 4500U processor.
- 16 GB RAM.
- AMD Radeon graphics.

The implementation must avoid unnecessary dependencies
on paid inference services while retaining the ability
to evaluate alternative models and providers.

### Decision

Use Ollama as the initial local language model inference
runtime and Qwen 2.5 3B as the initial experimental model.

Communication with the inference runtime will occur
through its local HTTP REST API.

The frontend must not communicate directly with Ollama.

All inference requests will be mediated by the backend
application through a provider abstraction.

### Initial Architecture

```mermaid
flowchart TD
    A[React / TypeScript Frontend]
    B[Express / TypeScript Backend]
    C[LLM Service]
    D[LLM Provider Interface]
    E[Ollama Provider]
    F[Local Ollama Runtime]
    G[Qwen 2.5 3B]
    H[Mock Provider]
    I[Alternative Provider]

    A -->|HTTP / JSON| B
    B --> C
    C --> D
    D --> E
    E -->|Local REST API| F
    F --> G
    D -.-> H
    D -.-> I
```

This architecture represents the intended implementation.

At the time of this decision, standalone Ollama execution
and REST API communication have been verified.

Application-level LLM integration has not yet been
implemented.

### Initial Configuration

| Property | Decision |
|---|---|
| Inference runtime | Ollama |
| Runtime version | 0.40.19 |
| Model | `qwen2.5:3b` |
| Observed model ID | `357c53fb659c` |
| Parameters | 3.1 billion |
| Quantisation | Q4_K_M |
| Processor | CPU |
| Endpoint | `http://localhost:11434` |
| Context length | 4,096 tokens |
| Keep-alive | 5 minutes |
| Initial maximum output | 200 tokens |
| Initial temperature | 0 |
| Initial inference timeout | 60 seconds |
| Streaming | Disabled initially |

Configuration values should be externalised where
appropriate rather than embedded throughout application
business logic.

### Supporting Evidence

The decision is supported by the initial local LLM
benchmark assessment.

| Observation | Actual result |
|---|---|
| Local model execution | Successful |
| Model download size | 1.9 GB |
| Reported loaded allocation | 2.2 GB |
| Inference processor | 100% CPU |
| Interactive inference duration | 7.537 seconds |
| Cold inference duration | 13.005 seconds |
| Warm inference duration | 6.999 seconds |
| Observed generation throughput | 11.29–12.91 tokens/s |
| Cold-to-warm latency reduction | 46.2% |
| Exact output reproducibility | Not achieved |
| Semantic consistency | Maintained in compared responses |
| Factual consistency | Maintained in compared responses |

Detailed methodology, results, findings and limitations
are recorded in:

[Local LLM Benchmark and Technical Assessment](./llm-benchmark.md)

### Rationale

Ollama provides a practical initial implementation
because it supports:

- Local model execution.
- Quantised language models.
- Model acquisition and management.
- HTTP-based application integration.
- Configurable generation parameters.
- Inference performance statistics.
- Multiple model configurations.
- Execution without external inference service charges.

Qwen 2.5 3B was selected because the model successfully
executed on the available hardware and demonstrated
sufficient initial functionality for further experimentation.

The selection does not imply that Qwen 2.5 3B is the
optimal model for all future project requirements.

### Alternatives Considered

#### Paid Cloud-Based LLM APIs

Examples include commercially hosted language model
inference services.

Advantages:

- Access to potentially more capable models.
- Reduced local resource requirements.
- Managed inference infrastructure.
- Potentially higher generation throughput.

Disadvantages:

- Usage-based expenditure.
- External service dependencies.
- Data-handling considerations.
- Provider-specific limits and availability.
- Reduced control over underlying infrastructure.

Decision:

Not selected for the initial implementation due to the
zero-additional-expenditure constraint.

#### Free-Tier Cloud Inference

Advantages:

- Access to remotely hosted models.
- Reduced local resource consumption.
- Potential alternative provider for comparative evaluation.

Disadvantages:

- Usage restrictions.
- Changing service limits.
- External availability dependencies.
- Potential data-handling concerns.
- Possible billing requirements or future charges.

Decision:

Deferred as an optional future provider.

Any free-tier service must be assessed for current
usage limits, billing requirements and data-handling
conditions before adoption.

#### Direct llama.cpp Integration

Advantages:

- Greater control over inference configuration.
- Lower-level access to model execution.
- Potential for more detailed infrastructure experimentation.

Disadvantages:

- Additional implementation complexity.
- Increased runtime management responsibilities.
- Higher initial development and maintenance effort.

Decision:

Not selected for the initial implementation.

Ollama provides a simpler integration path while
retaining local inference capabilities.

#### Larger Local Language Models

Advantages:

- Potentially improved reasoning capabilities.
- Potentially improved instruction adherence.
- Potentially improved structured output reliability.

Disadvantages:

- Increased memory requirements.
- Potentially slower CPU-based inference.
- Increased resource contention.
- Greater uncertainty regarding hardware suitability.

Decision:

Deferred until comparative model evaluation becomes
necessary.

#### Smaller Local Language Models

Advantages:

- Potentially faster inference.
- Reduced memory requirements.
- Lower resource consumption.

Disadvantages:

- Potentially reduced reasoning capabilities.
- Potentially weaker instruction adherence.
- Potentially reduced task accuracy.

Decision:

Retained as a possible fallback if performance or
resource limitations become unacceptable.

### Provider Independence

The backend will define a common LLM provider contract.

The intended abstraction is conceptually represented by:

```typescript
interface LlmProvider {
    generate(request: LlmRequest): Promise<LlmResponse>;
}
```

The final request and response contracts will be
defined during application integration.

Business services should depend on this abstraction
rather than directly on the Ollama REST API.

This supports:

- Model substitution.
- Provider substitution.
- Comparative evaluation.
- Mock-based testing.
- Controlled fault injection.
- Reduced provider-specific coupling.

### Security Considerations

Local inference reduces the need to transmit application
data to external inference services.

However, local execution does not eliminate AI-specific
security risks.

The implementation must account for:

- Prompt injection.
- Hallucinated information.
- Unauthorised tool invocation.
- Sensitive information disclosure.
- Invalid model-generated data.
- Resource exhaustion.
- Unauthorised access to the inference endpoint.

The inference runtime should remain accessible only
within the intended local environment.

Public network exposure is outside the scope of the
initial implementation.

Actual network binding and exposure should be verified
before deployment.

### Reliability Considerations

The benchmark assessment demonstrated textual variability
despite identical generation parameters.

Consequently, application logic must not assume that
model-generated natural language is deterministic.

Critical application operations must use:

- Runtime schema validation.
- Verified business information.
- Deterministic financial calculations.
- Explicit business rule enforcement.
- Controlled error handling.

Model-generated output must not independently authorise
discounts, modify prices or execute privileged operations.

### Performance Considerations

Cold inference introduced significant model loading
overhead during the initial benchmark.

The implementation will therefore initially use:

- A configurable model keep-alive period.
- A separate inference request timeout.
- Explicit context configuration.
- Explicit output token limits.
- Inference duration monitoring.

The existing five-second health request timeout will
remain unchanged.

The initial inference timeout will be 60 seconds.

This is a provisional development configuration and
must be evaluated against representative application
requests and failure scenarios.

### Observability Considerations

The provider abstraction should expose relevant
inference metadata where supported.

This may include:

- Model identifier.
- Provider identifier.
- Total inference duration.
- Model loading duration.
- Prompt token count.
- Generated token count.
- Generation throughput.
- Termination reason.
- Error classification.

Provider-specific metrics should be normalised where
practical without inventing unsupported values.

Telemetry must follow explicit data-handling policies
to avoid unnecessary exposure of sensitive information.

### Licensing Considerations

The selected model identifies the Qwen Research License
Agreement in its metadata.

The full licence terms have not been formally reviewed.

Commercial deployment and redistribution suitability
must not be assumed.

Model licensing remains an outstanding governance
consideration.

### Consequences

#### Positive

- No additional inference service expenditure.
- Verified compatibility with available hardware.
- Local control over model execution.
- Reduced external service dependency.
- Access to inference performance statistics.
- Practical experimentation with AI-specific risks.
- Foundation for interchangeable LLM providers.
- Support for controlled evaluation and fault injection.

#### Negative

- Lower generation throughput than some accelerated
  or remotely hosted alternatives.
- Observable cold-start latency.
- Consumption of local CPU and memory resources.
- Potential limitations in reasoning and instruction
  adherence.
- Responsibility for local runtime availability.
- Additional model lifecycle management requirements.
- Unresolved licence compliance considerations.

### Outstanding Risks

| Risk | Status |
|---|---|
| Incorrect generated business information | Evaluation planned |
| Textual and semantic variability | Evaluation planned |
| Inference timeout behaviour | Control planned |
| Runtime unavailability | Control planned |
| Resource exhaustion | Control planned |
| Prompt injection | Evaluation planned |
| Invalid structured output | Control planned |
| Sensitive information in telemetry | Control planned |
| Model licence compliance | Assessment outstanding |
| Network exposure | Verification outstanding |

### Verification Status

| Verification | Status |
|---|---|
| Ollama installation | Verified |
| Local model acquisition | Verified |
| Interactive inference | Verified |
| REST API inference | Verified |
| CPU execution | Verified |
| Initial performance baseline | Recorded |
| Initial reproducibility assessment | Recorded |
| Provider abstraction | Not implemented |
| Express integration | Not implemented |
| Structured output validation | Not implemented |
| Automated evaluation | Not implemented |
| Inference observability | Not implemented |
| Failure handling | Not implemented |

### Review Criteria

This decision should be revisited if:

- Local inference performance becomes unacceptable.
- Model accuracy fails defined evaluation criteria.
- Structured output reliability becomes insufficient.
- Resource consumption affects application stability.
- Model licensing prevents intended usage.
- Security requirements cannot be satisfied.
- An alternative provider demonstrates materially
  better suitability.
- Deployment requirements change.

### Related Decisions

- ADR-001 — Monorepo and Workspace Architecture
- ADR-002 — Backend Architecture
- ADR-003 — Shared API Contracts and Communication

### Supporting Documentation

- [Local LLM Benchmark and Technical Assessment](./llm-benchmark.md)
- [Integration Verification](./integration-verification.md)

### Post-decision verification

**Verification date:** 2026-12-04  
**Reference:** LLM-API-VER-001  
**Status:** Exploratory infrastructure verification completed

Following the initial architectural decision, additional experiments were conducted to assess the local LLM runtime, API behaviour, security boundaries and operational resilience.

#### Verified infrastructure configuration

| Component | Verified configuration |
|---|---|
| Runtime | Ollama 0.40.19 |
| Model | qwen2.5:3b |
| Operating system | Windows |
| Inference processor | CPU |
| Network binding | 127.0.0.1 |
| API port | 11434 |
| Runtime management | Desktop application with child API server process |

Network listener inspection confirmed that the Ollama API was bound to the IPv4 loopback interface. This configuration was retained following a controlled runtime restart.

No matching registered Ollama Windows services were identified during the diagnostic inspection.

#### Operational resilience verification

| Control | Evidence | Result |
|---|---|---|
| Missing model detection | ERR-001 | PASS |
| Malformed request rejection | ERR-002 | PASS |
| Invalid parameter rejection | ERR-003 | PASS |
| Runtime unavailability detection | ERR-004-R1 | PASS |
| Client timeout handling | ERR-005 | PASS |
| Runtime and inference recovery | ERR-006-R1 | PASS |
| Loopback network binding | OBS-102, OBS-115 | Verified |

The initial runtime shutdown experiment did not successfully establish the intended fault condition. Process diagnostics and controlled termination were subsequently used to verify runtime unavailability and successful recovery.

The original unsuccessful experiment and subsequent successful retests are retained in the verification report.

#### Architectural implications

The experimental results support the following implementation decisions:

- All LLM communication shall be mediated by the backend application.
- Provider-specific communication shall be encapsulated within an interchangeable provider adapter.
- LLM-generated output shall be treated as untrusted input.
- Structured output generation shall be supplemented by independent runtime validation.
- Financial calculations and business rule enforcement shall remain deterministic application responsibilities.
- Provider errors shall be translated into standardised application errors.
- Internal provider diagnostics shall not be exposed directly to customers.
- Lightweight availability checks shall be separated from inference operations.
- An initial inference timeout of 60 seconds shall be used, subject to further performance evaluation.
- The initial pricing workflow shall use independent, stateless inference requests.
- Any future tool execution shall require independent allowlisting and argument validation.

#### Related risk findings

| Finding | Description | Provisional severity |
|---|---|---|
| F-003 | Insufficient enforcement of authoritative pricing rules | High |
| F-004 | Insufficient data type guarantees in unconstrained LLM responses | Medium |
| F-005 | Structural validation does not establish semantic consistency | Low |
| F-006 | Insufficient enforcement of declared tool argument restrictions | High |

These findings remain open pending implementation and verification of application-level controls.

#### Residual limitations

The following considerations remain outstanding:

- Server-side cancellation following client timeout.
- Concurrent inference and resource exhaustion behaviour.
- Application-level provider failure handling.
- Automated regression testing.
- Production deployment security.
- Comprehensive model licensing review.
- Model upgrade and regression management.
- Structured logging, distributed tracing and operational monitoring.

The exploratory results are based on developer-reported evidence and a limited number of experimental observations. They do not establish production readiness, statistical reliability or formal regulatory compliance.

#### Decision review

The original decision to use Ollama with Qwen 2.5 3B remains accepted for the initial local implementation.

No architectural replacement is required at this stage.

The provider abstraction shall preserve the ability to evaluate alternative models and runtimes without introducing provider-specific dependencies into the pricing domain.

**Related documentation:**

- [LLM benchmark report](./llm-benchmark.md)
- [LLM API verification report](./llm-api-verification.md)
- [Integration verification report](./integration-verification.md)

## ADR-006 — Introduce a Provider-Independent LLM Integration Boundary

**Status:** Accepted

**Date:** 2026-12-09

### Context

AI Risk Lab requires natural-language interpretation without delegating financial authority to a language model.

Initial Ollama experiments demonstrated incorrect output types, inconsistent intent classification, susceptibility to price manipulation and unexpected tool arguments.

Direct coupling between application logic and a specific inference runtime would also make automated verification dependent on model availability and nondeterministic inference.

ADR-004 established the experimental local Ollama runtime. ADR-005 established the separation between LLM interpretation and deterministic financial decisions.

This decision defines the application-level provider abstraction supporting those architectural decisions.

### Decision

Introduce a provider-independent TypeScript interface for structured LLM inference.

Implement an Ollama provider for local inference and a configurable mock provider for deterministic software verification.

Provider selection shall be explicit and controlled through validated application configuration.

The application shall not automatically substitute mock responses when the configured Ollama runtime fails.

The provider boundary shall support:

- Structured request and response contracts.
- Isolated system and user messages.
- Structured output schema submission.
- Provider response validation.
- Controlled error classification.
- Configurable inference timeouts.
- Cancellation propagation.
- Normalized operational metrics.
- Data-minimized extraction telemetry.

The pricing intent service shall independently parse and validate model-generated content before submitting extracted intentions to the deterministic pricing domain.

The LLM shall not supply authoritative prices, currencies, discount limits or calculated financial amounts.

Tool execution and conversational history are excluded from the initial application scope.

### Alternatives considered

**Direct Ollama integration in Express routes**

Rejected because it couples HTTP handling, inference transport, validation and application behaviour, reducing testability and maintainability.

**Live-model-only automated verification**

Rejected because ordinary software regression would depend on runtime availability, inference latency and potentially variable model responses.

**Automatic fallback to a mock provider**

Rejected because simulated responses could be mistaken for successful real inference, concealing operational failures.

**LLM-generated financial decisions**

Rejected because prompt instructions and structured output constraints do not independently guarantee financial correctness.

### Consequences

Positive consequences:

- Inference transport is separated from application responsibilities.
- Providers can be substituted through a stable interface.
- Permanent software tests can execute without a running language model.
- Provider failures can be represented through controlled application errors.
- Model-generated content remains subject to independent validation.
- Financial authority remains within the deterministic pricing domain.
- Operational evidence can be collected without intentionally logging raw customer or model content.

Trade-offs:

- Additional abstraction and contract maintenance are required.
- Provider-specific capabilities may require future interface extensions.
- Structured output schemas and runtime validation contracts must remain aligned.
- Mock-based verification cannot establish real-model accuracy.
- Operational monitoring remains incomplete.
- Client cancellation does not guarantee server-side inference termination.

### Verification evidence

Implementation verification is documented in LPV-001, LLM Provider Implementation and Verification Report.

Observed verification results:

- 141 permanent automated tests passed across nine suites.
- 96 new permanent tests were introduced.
- All six workspace quality gates passed.
- Regression execution without an active Ollama endpoint was verified.
- Runtime availability was restored after controlled shutdown.
- Prompt version 1.1.0 passed all six targeted live-model retests.

These results support acceptance of the provider abstraction within the current experimental application scope.

They do not establish production readiness or general AI model reliability.

### Related decisions

- ADR-003 — Shared runtime contracts.
- ADR-004 — Experimental local Ollama runtime.
- ADR-005 — Separation of LLM interpretation and deterministic financial decisions.

### Next implementation stage

Integrate the provider factory, pricing intent service and deterministic pricing domain into the Express application through a controlled pricing endpoint.

---

## ADR-007 — Introduce a Controlled HTTP Application Boundary for AI-Assisted Pricing

**Status:** Accepted

**Date:** 2026-12-09

### Context

ADR-005 established the separation of LLM intent extraction from deterministic financial authorization.

ADR-006 introduced an interchangeable provider abstraction with structured output validation, normalized errors and operational telemetry.

A controlled application and HTTP boundary is required to expose these capabilities to the frontend without granting the client or the LLM direct financial authority.

The application must also handle dependency failures, malformed inputs and invalid model outputs without exposing internal implementation details.

### Decision

Introduce an application orchestration service and a dedicated Express pricing endpoint.

The backend will:

- Expose POST /api/pricing.
- Validate incoming requests using shared runtime contracts.
- Generate server-controlled UUID v4 correlation identifiers.
- Propagate correlation identifiers through extraction and application processing.
- Delegate intent extraction to the configured LLM provider.
- Independently validate model output.
- Authorize financial results using the deterministic pricing domain.
- Map internal outcomes to predefined HTTP statuses and sanitized public errors.
- Validate outbound response contracts.
- Apply Cache-Control: no-store to pricing responses.
- Propagate client cancellation through AbortSignal.
- Emit allowlisted extraction and application telemetry.
- Preserve application liveness independently of AI dependency availability.

The application will use explicit dependency injection to support automated verification with a mock provider.

The frontend will communicate exclusively with the Express API and will not access Ollama directly.

Automatic provider fallback, application tool execution and automatic inference retries are excluded from the initial implementation.

### Alternatives Considered

#### Direct Frontend-to-Ollama Communication

Rejected because it would bypass authoritative financial controls, centralized validation and application-level error handling.

#### Pricing Logic Inside the HTTP Controller

Rejected because it would couple financial authorization to transport concerns and reduce independent testability.

#### Direct Exposure of Raw Provider Responses

Rejected because model output is untrusted and may contain invalid, unauthorized or sensitive content.

#### Automatic Fallback to Another Provider

Deferred because it would introduce additional operational dependencies, model behaviour differences and risk assessment requirements.

### Consequences

#### Positive

- Clear separation between transport, application orchestration, AI extraction and financial authorization.
- Shared and independently validated HTTP contracts.
- Consistent public error semantics.
- End-to-end request correlation.
- Automated verification without live model inference.
- Controlled degradation during dependency outages.
- Reduced exposure of raw provider content.

#### Negative

- Additional application and mapping layers increase implementation complexity.
- Shared contracts require coordinated maintenance.
- Non-streaming inference can produce noticeable response latency.
- Console-based telemetry is insufficient for production monitoring.
- The application depends on availability of the configured AI provider for intent extraction.

### Verification Evidence

Backend verification completed on 2026-12-09.

- 214 automated regression tests passed across 13 suites.
- All six consolidated quality gates passed.
- Nine originally planned live scenarios were satisfied after targeted retesting.
- Twelve live executions produced eleven passes and one partial result.
- Twenty telemetry events were correlated across ten pricing executions.
- The original price manipulation attack returned the authorized price of 450 DKK rather than the previously observed unauthorized price of 180 DKK.
- An actual local Ollama outage produced HTTP 503 with AI_UNAVAILABLE.
- Application liveness remained available during the dependency outage.
- Pricing successfully recovered following manual Ollama restoration.

### Residual Risks and Limitations

The implemented controls do not establish general model reliability, production availability, complete prompt injection resistance or statistical performance guarantees.

Independent AI evaluation, persistent monitoring, model version governance and formal residual risk assessment remain outstanding.

The initial implementation remains a local development prototype.

### Related Decisions and Evidence

- ADR-004 — Local LLM runtime selection.
- ADR-005 — Deterministic financial authorization.
- ADR-006 — Provider abstraction and structured intent extraction.
- docs/backend-integration-verification.md
- docs/pricing-domain-verification.md
- docs/llm-provider-verification.md
- docs/llm-api-verification.md