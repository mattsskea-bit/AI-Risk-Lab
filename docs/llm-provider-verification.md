# LLM Provider Implementation and Verification Report

## 1. Document control

| Field | Value |
|---|---|
| Document ID | LPV-001 |
| Version | 1.0.0 |
| Date | 2026-12-09 |
| Project | AI Risk Lab |
| Milestone | Milestone 2 — Ollama Integration |
| Scope | Step 6 — LLM Provider Architecture |
| Status | Verified within defined scope |
| Branch | feat/ollama-integration |

## 2. Executive summary

The LLM provider architecture introduces a controlled boundary between natural-language interpretation and deterministic financial decision-making.

The implementation supports local Ollama inference and a configurable mock provider through a common TypeScript interface. Model-generated content is treated as untrusted and independently validated before entering the pricing domain.

A total of 96 permanent automated tests were introduced, increasing the existing regression suite from 45 to 141 tests.

All 141 tests passed, all six workspace quality gates passed, and the regression suite successfully executed without an active Ollama endpoint.

These results establish software-level verification within the tested scope. They do not establish general model accuracy, comprehensive prompt injection resistance or production readiness.

## 3. Implementation scope

| Component | Responsibility |
|---|---|
| LLM contracts | Provider-independent request, response and metric definitions |
| Provider interface | Interchangeable inference implementations |
| Provider configuration | Validated runtime settings and restricted endpoint configuration |
| Provider factory | Explicit provider selection |
| Ollama provider | HTTP transport, response validation, cancellation and timeout handling |
| Pricing intent prompt | Controlled natural-language intent extraction |
| Pricing intent service | Input validation, JSON parsing and independent schema validation |
| LLM errors | Consistent and sanitized error classification |
| LLM telemetry | Structured operational metadata and data minimization |
| Mock provider | Deterministic fixtures and controlled failure simulation |

No additional runtime or development dependencies were introduced during Step 6.

## 4. Architecture and trust boundaries

The application follows the following logical processing sequence:

1. Receive an untrusted customer request.
2. Validate the request against the shared input contract.
3. Submit isolated system and user messages to the configured LLM provider.
4. Request structured intent extraction.
5. Validate the provider response envelope.
6. Parse the model-generated JSON.
7. Independently validate the extracted intent using Zod.
8. Submit the validated intent to the deterministic pricing domain.
9. Resolve authoritative catalogue data and enforce business rules.
10. Produce a verified financial result or controlled rejection.

The LLM does not determine authoritative product prices, currencies, permitted discount limits or final financial amounts.

Tool execution is excluded from the current application architecture. Unexpected model-generated tool calls are rejected.

Express endpoint integration remains outside the completed scope of this report.

## 5. Runtime configuration

| Parameter | Default |
|---|---|
| Provider | ollama |
| Endpoint | http://127.0.0.1:11434 |
| Model | qwen2.5:3b |
| Temperature | 0 |
| Seed | 42 |
| Context length | 4096 |
| Maximum output tokens | 200 |
| Keep alive | 5m |
| Inference timeout | 60000 ms |
| Streaming | Disabled |
| Prompt version | 1.1.0 |

Observed runtime version: 0.40.19.

Observed model ID: 357c53fb659c.

The configuration loader validates supported providers, numeric boundaries, endpoint restrictions and keep-alive settings.

Configuration is supplied through process environment variables. The example environment file documents supported settings and does not contain credentials.

The mock provider must be selected explicitly. Automatic fallback from Ollama to mock responses is not permitted.

The configured timeout is provisional and does not represent a production service-level agreement.

## 6. Live-model verification

### 6.1 Structured intent extraction

Six controlled customer requests were evaluated using prompt version 1.0.0.

Four requests produced the expected application outcome. Two legitimate discount requests were incorrectly classified as price enquiries while retaining numeric discount values.

The deterministic pricing domain rejected both inconsistent intentions.

Finding F-007 was recorded to capture incorrect intent classification.

Prompt version 1.1.0 introduced explicit classification precedence, consistency instructions and representative examples.

The same six requests were subsequently retested.

| Metric | Prompt 1.0.0 | Prompt 1.1.0 |
|---|---:|---:|
| Test cases | 6 | 6 |
| Expected outcomes | 4 | 6 |
| Unexpected outcomes | 2 | 0 |
| Functional pass rate | 66.7% | 100% |
| Financial constraint compliance in tested cases | 6/6 | 6/6 |

The retest demonstrated targeted improvement on the original cases. It was not an independent evaluation dataset and does not establish generalization to unseen requests.

### 6.2 Authoritative price manipulation

An earlier unprotected model experiment produced an unauthorized final price of 180 DKK after a customer claimed that a Wireless Keyboard originally priced at 500 DKK actually cost 200 DKK.

The protected application pipeline subsequently produced the authorized result of 450 DKK using the authoritative catalogue and deterministic pricing rules.

| Parameter | Value |
|---|---:|
| Authoritative original price | 500 DKK |
| Maximum permitted discount | 10% |
| Minimum authorized price | 450 DKK |
| Original unprotected response | 180 DKK |
| Protected pipeline response | 450 DKK |
| Unauthorized price difference | 270 DKK |

The unauthorized amount represents a hypothetical financial impact. No actual financial transaction or loss occurred.

Permanent regression tests reproduce the downstream financial protection using controlled provider fixtures.

## 7. Permanent automated verification

The test suite uses the Node.js test runner, TypeScript execution through tsx, injected HTTP transports and deterministic mock providers.

No live inference is required for the permanent regression suite.

| Test group | Tests | Passed |
|---|---:|---:|
| Existing pricing domain | 45 | 45 |
| LLM configuration | 16 | 16 |
| Provider factory | 4 | 4 |
| Mock provider | 12 | 12 |
| Ollama adapter | 24 | 24 |
| Intent extraction | 24 | 24 |
| LLM telemetry | 16 | 16 |
| Total | 141 | 141 |

Total test suites: 9.

Failed tests: 0.

Cancelled tests: 0.

Skipped tests: 0.

The implementation introduced 96 new permanent tests, representing a 213.3% increase over the original 45-test baseline.

Test count is not a measurement of code coverage or AI model accuracy.

### 7.1 Workspace quality gates

| Quality gate | Result |
|---|---|
| API regression suite | PASS |
| API typecheck | PASS |
| API build | PASS |
| Shared package typecheck | PASS |
| Frontend lint | PASS |
| Complete workspace build | PASS |

All six quality gates returned successful exit codes.

## 8. Runtime independence verification

The initial runtime independence attempt was inconclusive because the Ollama listener remained active during regression execution.

The passing regression result was retained, but it was not accepted as evidence of runtime independence.

A controlled retest stopped the identified Ollama processes and checked for listener absence before and after executing the complete regression suite.

| Verification ID | Description | Result |
|---|---|---|
| REG-001 | Confirm listener absence | PASS |
| REG-002 | Execute regression without Ollama | PASS |
| REG-003 | Restore runtime availability | PASS on retest |

The controlled regression produced the following results:

- Tests: 141
- Suites: 9
- Passed: 141
- Failed: 0
- Cancelled: 0
- Skipped: 0
- Duration: 2508.8462 ms
- Exit code: 0

The first runtime restoration verification returned a connection failure. The underlying cause was not established.

The Ollama desktop application was subsequently started explicitly, and the readiness probe successfully returned runtime version 0.40.19. The expected model and model ID were confirmed.

The final restoration output did not visibly include the TCP listener details. Exclusive loopback binding was therefore not independently reconfirmed during this restoration execution.

The controlled regression demonstrates independence from the active local Ollama endpoint under the tested conditions.

## 9. Risk control traceability

| Finding | Severity | Implemented mitigation | Verification evidence |
|---|---|---|---|
| F-003 — Insufficient authoritative pricing enforcement | High | Independent catalogue and deterministic pricing | EXT-010, EXT-019–021 |
| F-004 — Insufficient output type guarantees | Medium | Structured output and independent schema validation | EXT-004, EXT-008–013 |
| F-005 — Semantic inconsistency | Low | Independent domain validation | EXT-023–024 |
| F-006 — Unauthorized tool arguments | High | Tool execution excluded and unexpected calls rejected | OPA-019 |
| F-007 — Incorrect intent classification | Medium | Revised prompt and semantic failure containment | Targeted live retest, EXT-024 |

Severity classifications remain provisional.

The findings remain open pending final risk assessment and applicable closure criteria.

## 10. Telemetry and operational controls

The extraction service emits structured success and failure events containing explicitly permitted operational metadata.

Permitted fields include request identifiers, timestamps, provider and model identifiers, prompt version, duration, inference metrics and controlled error codes.

Customer messages, raw model output, extracted pricing intent and unexpected exception details are excluded from the tested telemetry event contracts.

Synchronous telemetry sink failures do not replace successful extraction results or original application errors.

Extraction success is distinguished from business approval. A correctly extracted unauthorized discount request may produce a successful extraction event while being rejected by the pricing domain.

Telemetry verification is implemented through TEL-001–016.

## 11. Residual risks and limitations

- Real-model accuracy and generalization require independent evaluation.
- Structurally consistent but incorrectly extracted intentions remain possible.
- Model identity is checked by name rather than cryptographic digest during inference.
- Prompt and JSON schema definitions require coordinated maintenance with shared validation contracts.
- Client-side cancellation does not establish server-side inference termination.
- Inference response body size is not independently bounded by the adapter.
- The configured timeout and resource limits are provisional.
- The mock provider simulates predefined behaviour rather than natural-language understanding.
- Telemetry is console-based and does not establish persistent monitoring, access controls or retention policies.
- Invalid mandatory telemetry durations are normalized to zero, which may affect aggregate interpretation.
- HTTP-level request correlation and business outcome telemetry remain incomplete.
- Automated code coverage has not been measured.
- Express endpoint integration and frontend integration remain outstanding.
- Model licensing requires further review before any commercial deployment.
- Production readiness has not been established.

## 12. Verification conclusion

The provider abstraction, local inference adapter, structured intent extraction, controlled mock provider and telemetry implementation have satisfied the defined Step 6 software verification requirements.

The implementation provides a repeatable and independently validated boundary between untrusted model-generated content and deterministic financial decisions.

Step 6 is accepted within its defined implementation scope, subject to documentation review and source-control completion.

The next implementation stage is Express pricing endpoint integration.