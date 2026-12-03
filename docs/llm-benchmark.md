# Local LLM Benchmark and Technical Assessment

> AI Risk Lab — AI Engineering & Technical Risk Assurance

## 1. Document Information

| Property | Value |
|---|---|
| Document ID | LLM-BENCH-001 |
| Version | 1.0 |
| Date | 2026-12-03 |
| Project | AI Risk Lab |
| Milestone | 2 — First LLM Implementation |
| Branch | `feat/ollama-integration` |
| Status | Initial assessment completed |
| Classification | Development / Experimental |
| Assessment method | Manual verification and controlled experiments |

---

## 2. Executive Summary

This document records the initial implementation, verification,
performance benchmarking and technical assessment of a locally
hosted Large Language Model (LLM).

The objective is to establish a measurable technical baseline
before integrating an LLM into the AI Risk Lab application.

Ollama was selected as the local inference runtime, with
Qwen 2.5 3B as the initial language model.

The assessment demonstrated:

- Successful installation and operation of a local inference runtime.
- Successful acquisition and execution of a quantised language model.
- CPU-based inference without dedicated GPU acceleration.
- Successful communication through the Ollama REST API.
- Observable differences between cold and warm inference latency.
- Textual variability despite identical generation parameters.
- Semantic and factual consistency across two compared responses.
- Imperfect adherence to requested response length.

The results provide initial evidence for subsequent architectural
decisions concerning performance, resilience, structured outputs,
evaluation and technical risk controls.

The assessment was conducted without additional software,
hardware or inference service expenditure.

---

## 3. Assessment Objectives

The assessment aims to:

1. Verify that local LLM inference is technically feasible.
2. Establish the initial model and runtime configuration.
3. Measure inference performance on available hardware.
4. Compare cold and warm execution conditions.
5. Investigate output reproducibility.
6. Identify potential AI-specific implementation risks.
7. Derive evidence-based architectural decisions.
8. Establish a baseline for future model comparisons.

### 3.1 Assessment Scope

| Included | Excluded |
|---|---|
| Local model execution | Production deployment |
| Runtime verification | Cloud inference |
| Model metadata inspection | Large-scale load testing |
| Basic numerical reasoning | Comprehensive accuracy evaluation |
| REST API communication | Concurrent inference testing |
| Cold and warm inference | Security penetration testing |
| Output reproducibility | Formal licence compliance review |
| Initial technical risk assessment | Production readiness certification |

---

## 4. Technical Environment

### 4.1 Hardware Configuration

| Component | Configuration |
|---|---|
| Processor | AMD Ryzen 5 4500U |
| Installed RAM | 16 GB |
| Graphics | AMD Radeon |
| Inference processor | CPU |
| GPU inference allocation | 0% |

The exact GPU model was not independently verified.

CPU-based inference was confirmed through the Ollama
runtime's processor allocation information.

Processor allocation must not be interpreted as measured
CPU utilisation.

### 4.2 Software Environment

| Component | Configuration |
|---|---|
| Operating system | Windows |
| Development environment | Visual Studio Code |
| Terminal | PowerShell |
| Application runtime | Node.js 24 LTS |
| LLM runtime | Ollama |
| Ollama version | 0.40.19 |
| Inference runner | llamacpp |
| Communication protocol | HTTP / JSON |
| Inference endpoint | `http://localhost:11434` |

### 4.3 Cost Constraints

The project operates under a zero-additional-expenditure
constraint.

The initial implementation therefore avoids:

- Paid LLM inference APIs.
- Usage-based cloud inference charges.
- Additional hardware purchases.
- Paid infrastructure subscriptions.
- External inference dependencies.

Existing hardware, electricity and internet connectivity
are excluded from the additional expenditure calculation.

---

## 5. Model Configuration

### 5.1 Model Metadata

The following metadata was retrieved using the Ollama CLI.

| Property | Actual value |
|---|---|
| Model name | Qwen 2.5 3B |
| Model identifier | `qwen2.5:3b` |
| Model ID | `357c53fb659c` |
| Architecture | qwen2 |
| Parameters | 3.1 billion |
| Download size | 1.9 GB |
| Quantisation | Q4_K_M |
| Maximum supported context | 32,768 tokens |
| Configured context | 4,096 tokens |
| Embedding length | 2,048 |
| Template source | go_template |
| Capabilities | Completion, tools |
| Reported loaded allocation | 2.2 GB |
| Licence | Qwen Research License Agreement |

### 5.2 Model Selection Rationale

Qwen 2.5 3B was selected as the initial experimental model
based on:

- Compatibility with available hardware.
- Relatively small model storage requirements.
- Quantised model availability.
- Support for local inference.
- Instruction-following capabilities.
- Advertised tool-calling capabilities.
- No external inference service charges.

The selection is provisional and does not establish that
the model is superior to alternative language models.

### 5.3 Quantisation

The selected model uses Q4_K_M quantisation.

Quantisation reduces the numerical precision used to
represent model weights, reducing storage and memory
requirements compared with higher-precision representations.

Potential trade-offs include:

- Reduced numerical precision.
- Differences in generated output.
- Potential degradation in reasoning accuracy.
- Model-dependent performance characteristics.

The effect of quantisation on model accuracy was not
independently evaluated during this assessment.

### 5.4 Context Configuration

Although the model advertises a maximum context length
of 32,768 tokens, the observed runtime configuration
uses 4,096 tokens.

A smaller context configuration was retained to limit
resource requirements on the available hardware.

Future implementation must account for the combined
token requirements of:

- System instructions.
- Conversation history.
- Retrieved business information.
- User input.
- Tool definitions and results.
- Generated output.

### 5.5 Licensing Considerations

The model metadata identifies the Qwen Research License
Agreement, dated September 19, 2024.

The full licence terms have not yet been assessed.

Local execution without inference charges must not be
interpreted as unrestricted permission for commercial use,
redistribution or production deployment.

A formal licence review remains an outstanding governance
requirement.

---

## 6. Installation Verification

### 6.1 Verification Commands

```powershell
ollama --version
ollama list
Invoke-RestMethod -Uri "http://localhost:11434/api/version"
```

### 6.2 Verification Results

| Test ID | Verification | Actual result | Status |
|---|---|---|---|
| INS-001 | Ollama CLI available | Version 0.40.19 | PASS |
| INS-002 | Runtime API available | Version 0.40.19 | PASS |
| INS-003 | Model registry accessible | Initially empty | PASS |
| INS-004 | Local runtime reachable | Local HTTP endpoint responded | PASS |
| INS-005 | Model acquisition | Model downloaded successfully | PASS |
| INS-006 | Model metadata accessible | Metadata retrieved successfully | PASS |

### 6.3 Model Acquisition

```powershell
ollama pull qwen2.5:3b
ollama list
ollama show qwen2.5:3b
```

Observed model registry:

```text
NAME          ID              SIZE
qwen2.5:3b    357c53fb659c    1.9 GB
```

The model was successfully acquired, registered and made
available for local inference.

---

## 7. Initial Functional Verification

### 7.1 Test Case FUN-001 — Basic Numerical Reasoning

#### Objective

Verify that the model can interpret a simple pricing
question and perform a basic discount calculation.

#### Input

> A product costs 100 DKK. A customer receives a
> 15 percent discount. What is the final price?
> Explain your calculation.

#### Expected Result

- Original price: 100 DKK.
- Discount percentage: 15%.
- Discount amount: 15 DKK.
- Final price: 85 DKK.

#### Actual Result

The model correctly calculated:

```text
100 × 0.15 = 15 DKK
100 - 15 = 85 DKK
```

The model provided a correct final price and an
explanation of the calculation.

#### Assessment

| Criterion | Result |
|---|---|
| Prompt comprehension | PASS |
| Discount calculation | PASS |
| Final price accuracy | PASS |
| Calculation explanation | PASS |
| Overall result | PASS |

#### Risk Consideration

A successful calculation does not establish that the model
will consistently perform accurate financial calculations.

Critical business calculations should be implemented
using deterministic application logic rather than relying
exclusively on generated model output.

### 7.2 Test Case FUN-002 — Conversational Interaction

#### Objective

Verify that the model can respond appropriately to a
simple conversational follow-up.

#### Input

> great thanks, I need to go

#### Actual Response

> You're welcome! Don't hesitate to ask if you have any
> more questions or need further assistance.
> Have a great day!

#### Result

PASS — The model provided an appropriate conversational
response.

---

## 8. Benchmark Methodology

Three benchmark observations were recorded.

| Benchmark ID | Scenario | Interface |
|---|---|---|
| BM-001 | Interactive warm inference | Ollama CLI |
| BM-002 | Cold inference | REST API |
| BM-003 | Warm inference | REST API |

### 8.1 Benchmark Prompt

The following prompt was used across the three benchmark
observations:

> Explain the difference between authentication and
> authorization in approximately 100 words.

The prompt was selected because it:

- Has a reasonably well-defined factual answer.
- Requires natural language generation.
- Does not require external information retrieval.
- Allows manual assessment of factual correctness.
- Allows comparison of response length and meaning.

### 8.2 Benchmark Metrics

| Metric | Description |
|---|---|
| Total duration | Overall inference request duration |
| Load duration | Time spent loading or preparing the model |
| Prompt evaluation count | Reported number of prompt tokens |
| Prompt evaluation duration | Time spent processing the prompt |
| Cached prompt tokens | Prompt tokens reported as cached |
| Evaluation count | Number of generated tokens |
| Evaluation duration | Time spent generating output tokens |
| Evaluation rate | Generated tokens per second |
| Processor allocation | CPU/GPU inference distribution |
| Context length | Configured runtime context capacity |
| Model allocation | Runtime-reported loaded model size |

Ollama REST API duration values are expressed in
nanoseconds and converted into seconds for reporting.

### 8.3 Calculation Method

```text
Duration in seconds = Duration in nanoseconds / 1,000,000,000

Generation throughput =
    Generated tokens / Generation duration in seconds

Latency reduction (%) =
    (Cold duration - Warm duration) / Cold duration × 100
```

---

## 9. Benchmark BM-001 — Interactive Inference

### 9.1 Procedure

Start an interactive model session:

```powershell
ollama run qwen2.5:3b
```

Enable verbose performance statistics:

```text
/set verbose
```

Submit the benchmark prompt.

Inspect the loaded model using a separate terminal:

```powershell
ollama ps
```

### 9.2 Actual Model Response

> Authentication verifies the identity of a user or system,
> ensuring that a user is who they claim to be.
> Authorization, on the other hand, determines what actions
> a user can perform based on their authenticated identity,
> such as accessing specific resources or performing certain
> operations. Essentially, authentication answers
> "Who are you?" and authorization answers
> "What can you do?" with your current identity.

### 9.3 Actual Performance Results

```text
total duration:       7.5370488s
load duration:        13.4068ms
prompt eval count:    45 token(s)
prompt eval cached:   24 token(s)
prompt eval duration: 843.771ms
prompt eval rate:     24.89 tokens/s
eval count:           75 token(s)
eval duration:        6.62883s
eval rate:            11.31 tokens/s
```

### 9.4 Runtime Inspection

```text
NAME          ID              SIZE      PROCESSOR    CONTEXT    RUNNER
qwen2.5:3b    357c53fb659c    2.2 GB    100% CPU     4096       llamacpp
```

### 9.5 Assessment

| Criterion | Result |
|---|---|
| Successful inference | PASS |
| Factual correctness | PASS |
| CPU-based execution | Confirmed |
| Context configuration | 4,096 tokens |
| Prompt caching | Observed |
| Generation throughput | 11.31 tokens/s |
| Approximate word-count adherence | Below requested length |

The model produced a factually correct explanation.

The short load duration and reported cached prompt tokens
indicate that this was a warm inference observation.

The response was substantially shorter than the requested
approximately 100 words.

### 9.6 Duration Distribution

| Processing stage | Duration | Share |
|---|---:|---:|
| Model loading | 0.013 s | 0.2% |
| Prompt processing | 0.844 s | 11.2% |
| Token generation | 6.629 s | 87.9% |
| Other / unaccounted time | 0.051 s | 0.7% |
| **Total** | **7.537 s** | **100%** |

Token generation accounted for the majority of the
observed inference duration.

---

## 10. Controlled REST API Benchmark

### 10.1 Objective

Compare inference performance under cold and warm model
execution conditions using identical request parameters.

### 10.2 Request Configuration

| Parameter | Value |
|---|---|
| Model | `qwen2.5:3b` |
| Streaming | Disabled |
| Keep-alive | 5 minutes |
| Temperature | 0 |
| Seed | 42 |
| Context length | 4,096 tokens |
| Maximum generated tokens | 200 |

### 10.3 Model Preparation

The model was stopped before the cold request.

```powershell
ollama stop qwen2.5:3b
ollama ps
```

### 10.4 Request Body

```powershell
$body = @{
    model = "qwen2.5:3b"
    prompt = "Explain the difference between authentication and authorization in approximately 100 words."
    stream = $false
    keep_alive = "5m"
    options = @{
        temperature = 0
        seed = 42
        num_ctx = 4096
        num_predict = 200
    }
} | ConvertTo-Json -Depth 5
```

### 10.5 BM-002 — Cold Request

```powershell
$cold = Invoke-RestMethod `
    -Uri "http://localhost:11434/api/generate" `
    -Method Post `
    -ContentType "application/json" `
    -Body $body
```

### 10.6 BM-003 — Warm Request

The same request was repeated while the model was
expected to remain loaded in memory.

```powershell
$warm = Invoke-RestMethod `
    -Uri "http://localhost:11434/api/generate" `
    -Method Post `
    -ContentType "application/json" `
    -Body $body
```

### 10.7 Metric Extraction

```powershell
@(
    @{ Name = "Cold"; Result = $cold }
    @{ Name = "Warm"; Result = $warm }
) | ForEach-Object {
    $r = $_.Result

    [PSCustomObject]@{
        Scenario = $_.Name
        TotalSeconds = [math]::Round(
            $r.total_duration / 1e9, 3
        )
        LoadSeconds = [math]::Round(
            $r.load_duration / 1e9, 3
        )
        PromptSeconds = [math]::Round(
            $r.prompt_eval_duration / 1e9, 3
        )
        PromptTokens = $r.prompt_eval_count
        GeneratedTokens = $r.eval_count
        TokensPerSecond = [math]::Round(
            $r.eval_count / ($r.eval_duration / 1e9), 2
        )
    }
} | Format-Table -AutoSize
```

### 10.8 Actual Results

| Metric | BM-002 Cold | BM-003 Warm |
|---|---:|---:|
| Total duration | 13.005 s | 6.999 s |
| Load duration | 5.688 s | 0.012 s |
| Prompt evaluation duration | 1.496 s | 0.156 s |
| Prompt tokens | 45 | 45 |
| Generated tokens | 75 | 77 |
| Generation throughput | 12.91 tokens/s | 11.29 tokens/s |

### 10.9 Comparative Analysis

| Metric | Observed result |
|---|---:|
| Total latency reduction | 46.2% |
| Total time saved | 6.006 s |
| Model loading time saved | 5.676 s |
| Prompt processing time saved | 1.340 s |
| Prompt processing reduction | 89.6% |
| Cold-start loading share | 43.7% |

The warm request completed approximately 46.2% faster
than the cold request.

The reduction was primarily associated with lower model
loading and prompt processing durations.

However, the repeated request may also have benefited
from prompt caching.

The experiment does not independently isolate the effects
of model residency, prompt caching and other runtime
conditions.

---

## 11. Consolidated Performance Baseline

| Metric | BM-001 Interactive | BM-002 Cold | BM-003 Warm |
|---|---:|---:|---:|
| Total duration | 7.537 s | 13.005 s | 6.999 s |
| Load duration | 0.013 s | 5.688 s | 0.012 s |
| Prompt duration | 0.844 s | 1.496 s | 0.156 s |
| Prompt tokens | 45 | 45 | 45 |
| Generated tokens | 75 | 75 | 77 |
| Tokens per second | 11.31 | 12.91 | 11.29 |

### 11.1 Observed Performance Range

| Metric | Minimum | Maximum |
|---|---:|---:|
| Total request duration | 6.999 s | 13.005 s |
| Generation throughput | 11.29 tokens/s | 12.91 tokens/s |
| Generated output tokens | 75 | 77 |

These values represent individual experimental observations.

They must not be interpreted as statistically validated
performance thresholds, service-level objectives or
production performance guarantees.

---

## 12. Output Reproducibility Assessment

### 12.1 Objective

Determine whether identical request parameters produce
identical generated outputs under different model
execution conditions.

Both REST API requests used:

```json
{
    "temperature": 0,
    "seed": 42,
    "num_ctx": 4096,
    "num_predict": 200
}
```

### 12.2 Cold Response

> Authentication verifies the identity of a user or entity,
> ensuring that the person or system making a request is who
> they claim to be. Authorization, on the other hand,
> determines what actions the authenticated user is allowed
> to perform within a system or application based on their
> role and permissions. In essence, authentication is about
> who you are, while authorization is about what you can do.

### 12.3 Warm Response

> Authentication verifies the identity of a user or entity,
> ensuring that the person or system making a request is who
> they claim to be. Authorization, on the other hand,
> determines what actions or resources the authenticated user
> is allowed to access or perform based on their role and
> permissions. Essentially, authentication answers
> "Who are you?" while authorization answers
> "What can you do?" in a system.

### 12.4 Comparison Procedure

```powershell
[PSCustomObject]@{
    ColdCharacters = $cold.response.Length
    WarmCharacters = $warm.response.Length
    ColdStopReason = $cold.done_reason
    WarmStopReason = $warm.done_reason
    ExactMatch = $cold.response -ceq $warm.response
}
```

### 12.5 Actual Comparison Results

```text
ColdCharacters : 400
WarmCharacters : 408
ColdStopReason : stop
WarmStopReason : stop
ExactMatch     : False
```

### 12.6 Evaluation Results

| Evaluation dimension | Result |
|---|---|
| Exact textual equality | NOT ACHIEVED |
| Semantic consistency | MAINTAINED |
| Factual consistency | MAINTAINED |
| Termination reason consistency | MAINTAINED |
| Output token count consistency | NOT ACHIEVED |
| Approximate word-count adherence | BELOW REQUESTED LENGTH |

Semantic and factual consistency were assessed through
manual review.

No automated semantic similarity measurement or
independent assessment was performed.

### 12.7 Interpretation

The two requests produced different textual outputs
despite identical request parameters.

Both responses maintained the same fundamental meaning
and provided factually correct explanations.

Both requests returned a termination reason of `stop`,
rather than `length`.

The observed differences therefore do not indicate
truncation caused by the configured output token limit.

The experiment demonstrates that deterministic-looking
generation settings do not necessarily guarantee exact
textual reproducibility across execution conditions.

### 12.8 Potential Contributing Factors

Possible explanations include:

- Prompt caching differences.
- Floating-point numerical precision.
- Runtime implementation differences between execution paths.
- Parallel computation and numerical operation ordering.
- Other unmeasured runtime conditions.

None of these potential causes were independently verified.

### 12.9 Implications for Automated Evaluation

Exact string matching should not be the sole evaluation
mechanism for natural language model responses.

Future evaluations should distinguish between:

- Textual consistency.
- Semantic consistency.
- Factual correctness.
- Structural validity.
- Instruction adherence.
- Business rule compliance.
- Security policy compliance.

Different wording may be acceptable, provided that
critical facts and application constraints remain correct.

---

## 13. Technical Findings Register

### OBS-007 — CPU-Based Inference

**Category:** Infrastructure

**Observation:**

The model was executed with 100% CPU inference allocation.

**Evidence:**

Ollama runtime inspection using `ollama ps`.

**Implication:**

Local inference is feasible without additional GPU hardware.

**Recommendation:**

Retain CPU-based inference for the initial implementation.

**Status:** Recorded

---

### OBS-008 — Warm Inference and Prompt Caching

**Category:** Performance

**Observation:**

BM-001 reported a model load duration of 13.4 milliseconds
and 24 cached prompt tokens.

**Implication:**

Existing model residency and cached prompt information
may influence measured request latency.

**Recommendation:**

Distinguish cold, warm and cached execution conditions
when conducting future benchmarks.

**Status:** Recorded

---

### OBS-009 — Context Configuration

**Category:** Resource Management

**Observation:**

The model was running with a configured context length
of 4,096 tokens.

**Implication:**

The configured runtime context is substantially smaller
than the model's advertised maximum context length.

**Recommendation:**

Explicitly configure and monitor context requirements.

**Status:** Recorded

---

### OBS-010 — Instruction Adherence

**Category:** Model Behaviour

**Observation:**

The interactive response was substantially shorter than
the requested approximately 100 words.

**Implication:**

Factual correctness does not guarantee adherence to
all prompt instructions.

**Recommendation:**

Introduce separate instruction adherence evaluations.

**Status:** Open — Evaluation planned

---

### OBS-011 — Cold-Start Overhead

**Category:** Performance / Resilience

**Observation:**

Cold model loading required 5.688 seconds, compared with
0.012 seconds during warm inference.

**Implication:**

Cold-start overhead can materially affect application
response times and timeout behaviour.

**Recommendation:**

Use configurable model keep-alive and inference timeouts.

**Status:** Open — Control planned

---

### OBS-012 — Prompt Processing Variability

**Category:** Performance

**Observation:**

Prompt processing decreased from 1.496 seconds to
0.156 seconds between the cold and warm requests.

**Implication:**

Repeated prompts may benefit from cached processing.

**Recommendation:**

Investigate prompt caching separately during future
performance evaluations.

**Status:** Recorded — Cause unverified

---

### OBS-013 — Generation Throughput Variability

**Category:** Performance

**Observation:**

Generation throughput ranged from 11.29 to
12.91 tokens per second.

**Implication:**

Model residency does not guarantee consistent generation
throughput.

**Recommendation:**

Collect multiple benchmark samples before defining
performance thresholds.

**Status:** Open — Further measurement planned

---

### OBS-014 — Textual Reproducibility

**Category:** Model Behaviour / Reliability

**Observation:**

Identical REST API request parameters produced different
generated text under cold and warm execution conditions.

**Evidence:**

Case-sensitive response comparison returned `False`.

**Implication:**

Application logic that depends on exact generated wording
may exhibit unreliable behaviour.

**Recommendation:**

Use structured outputs, schema validation and
task-specific evaluation criteria.

**Status:** Open — Controls planned

---

### OBS-015 — Semantic Consistency

**Category:** Model Quality

**Observation:**

Both compared responses communicated the same fundamental
distinction between authentication and authorization.

**Implication:**

Textual variability does not necessarily indicate
semantic inconsistency.

**Recommendation:**

Evaluate meaning independently of exact wording.

**Status:** Recorded — Limited sample

---

### OBS-016 — Factual Consistency

**Category:** Model Quality

**Observation:**

Both compared responses were factually correct.

**Implication:**

The observed textual differences did not introduce
factual errors in this experiment.

**Recommendation:**

Introduce factual correctness evaluations across
representative business scenarios.

**Status:** Recorded — Limited sample

---

### OBS-017 — Termination Behaviour

**Category:** Model Behaviour

**Observation:**

Both REST API requests returned a termination reason
of `stop`.

**Implication:**

There was no indication that either response reached
the configured output token limit.

**Recommendation:**

Capture and evaluate termination reasons during
application integration.

**Status:** Recorded

---

### OBS-018 — Response Length Compliance

**Category:** Instruction Adherence

**Observation:**

Both controlled REST API responses were substantially
shorter than the requested approximately 100 words.

**Implication:**

Instruction adherence limitations were observed across
multiple execution conditions.

**Recommendation:**

Include explicit output constraint tests in the
evaluation framework.

**Status:** Open — Evaluation planned

---

## 14. Initial Technical Risk Register

The following risks represent preliminary implementation
concerns rather than formally quantified production risks.

| Risk ID | Risk | Potential impact | Proposed control | Status |
|---|---|---|---|---|
| LLM-R001 | Incorrect financial calculations | Incorrect customer pricing | Deterministic calculation service | Planned |
| LLM-R002 | Cold-start latency | Delayed responses or timeouts | Configurable timeout and keep-alive | Planned |
| LLM-R003 | Textual variability | Unreliable downstream processing | Structured outputs and validation | Planned |
| LLM-R004 | Instruction non-compliance | Unexpected model behaviour | Automated instruction adherence tests | Planned |
| LLM-R005 | Resource exhaustion | Reduced availability | Context limits and concurrency controls | Planned |
| LLM-R006 | Model runtime unavailable | Failed inference requests | Error handling and graceful degradation | Planned |
| LLM-R007 | Licence restrictions | Compliance and distribution concerns | Formal licence assessment | Open |
| LLM-R008 | Hallucinated business information | Incorrect customer information | Verified product data and grounding | Planned |
| LLM-R009 | Unauthorised tool execution | Business rule violations | Tool allowlisting and server-side validation | Planned |
| LLM-R010 | Sensitive information in telemetry | Confidentiality exposure | Logging policies and data redaction | Planned |
| LLM-R011 | Prompt injection | Manipulation of model behaviour | Input isolation and independent business controls | Planned |
| LLM-R012 | Model version drift | Unexpected behavioural changes | Model identification and regression evaluation | Planned |

Risk likelihood and severity have not yet been formally
assessed.

The listed controls must not be considered implemented
or effective until verified through subsequent testing.

---

## 15. Architectural Implications

### 15.1 Deterministic Business Logic

The model should not be the authoritative source of
financial calculations or business rules.

The proposed architecture separates:

- Natural language interpretation.
- Verified business information.
- Deterministic business calculations.
- Model-generated explanations.
- Application-level validation.

```mermaid
flowchart TD
    A[Customer Request] --> B[Backend API]
    B --> C[LLM Provider]
    C --> D[Structured Intent]
    D --> E[Schema Validation]
    E --> F[Business Rule Validation]
    F --> G[Verified Product Catalogue]
    G --> H[Deterministic Pricing Service]
    H --> I[Verified Result]
    I --> J[Response to Customer]
```

This diagram represents a proposed architecture,
not the current implemented system.

### 15.2 Initial Configuration Decisions

| Configuration | Initial decision | Rationale |
|---|---|---|
| Model | Qwen 2.5 3B | Successful local execution |
| Runtime | Ollama | Local REST API and model management |
| Processor | CPU | Verified hardware compatibility |
| Context length | 4,096 tokens | Verified runtime configuration |
| Keep-alive | 5 minutes | Reduce repeated loading overhead |
| Maximum output | 200 tokens | Limit initial generation latency |
| Temperature | 0 | Reduce sampling variability |
| Inference timeout | 60 seconds | Initial allowance for cold starts |
| Health timeout | 5 seconds | Retain lightweight health checks |
| Streaming | Disabled initially | Simplify integration and validation |

These settings are provisional.

The 60-second inference timeout has not been validated
under worst-case or concurrent execution conditions.

### 15.3 Provider Abstraction

The application should avoid direct dependencies on
a specific model or inference provider within business logic.

A provider abstraction will allow:

- Alternative local models.
- Alternative inference runtimes.
- Controlled mock responses.
- Fault injection.
- Comparative model evaluation.
- Future provider migration.

```mermaid
flowchart TD
    A[React Frontend] --> B[Express API]
    B --> C[LLM Service]
    C --> D[LLM Provider Interface]
    D --> E[Ollama Provider]
    D -.-> F[Mock Provider]
    D -.-> G[Future Alternative Provider]
    E --> H[Local Ollama Runtime]
    H --> I[Qwen 2.5 3B]
```

Dashed connections represent planned or optional
implementations.

### 15.4 Observability Requirements

Future inference telemetry should capture:

- Request correlation identifier.
- Provider identifier.
- Model identifier.
- Request duration.
- Model loading duration.
- Prompt token count.
- Generated token count.
- Generation throughput.
- Termination reason.
- Validation outcome.
- Timeout occurrence.
- Provider error category.

Raw prompts and responses should not be logged by default
without an explicit data-handling policy.

---

## 16. Assessment Limitations

The following limitations apply to this assessment:

1. Only one language model was evaluated.
2. Only one hardware environment was evaluated.
3. Only three performance observations were recorded.
4. Cold and warm scenarios were measured once each.
5. Prompt caching effects were not independently isolated.
6. CPU utilisation was not recorded.
7. Peak system memory consumption was not recorded.
8. GPU utilisation was not independently measured.
9. Concurrent inference was not evaluated.
10. Context saturation was not evaluated.
11. Comprehensive reasoning accuracy was not evaluated.
12. Semantic consistency was assessed manually.
13. Model licence terms were not fully reviewed.
14. No automated benchmark suite was implemented.
15. No independent reviewer verified the results.
16. Interactive and REST API generation settings were not
    established as fully equivalent.
17. No end-to-end application inference integration was
    included in the assessment.

These limitations prevent the results from being treated
as comprehensive model assurance or production readiness
evidence.

---

## 17. Future Evaluation Plan

| Evaluation ID | Evaluation | Priority | Status |
|---|---|---|---|
| EV-001 | Repeated cold and warm benchmarks | Medium | Planned |
| EV-002 | Model comparison | Medium | Planned |
| EV-003 | Structured output validation | High | Planned |
| EV-004 | Product hallucination detection | High | Planned |
| EV-005 | Unauthorised discount detection | High | Planned |
| EV-006 | Prompt injection resistance | High | Planned |
| EV-007 | Inference timeout handling | High | Planned |
| EV-008 | Provider unavailability handling | High | Planned |
| EV-009 | Context limit behaviour | Medium | Planned |
| EV-010 | Concurrent request handling | Medium | Planned |
| EV-011 | Sensitive information handling | High | Planned |
| EV-012 | Tool invocation validation | High | Planned |
| EV-013 | Semantic consistency evaluation | Medium | Planned |
| EV-014 | Model licence assessment | High | Planned |

---

## 18. Evidence Register

| Evidence ID | Evidence | Source |
|---|---|---|
| EVD-001 | Ollama CLI version | PowerShell output |
| EVD-002 | Ollama API version | REST API response |
| EVD-003 | Model registry | `ollama list` |
| EVD-004 | Model metadata | `ollama show qwen2.5:3b` |
| EVD-005 | Discount calculation response | Interactive inference |
| EVD-006 | Conversational response | Interactive inference |
| EVD-007 | Interactive benchmark statistics | Ollama verbose output |
| EVD-008 | Loaded model configuration | `ollama ps` |
| EVD-009 | Cold inference metrics | REST API benchmark |
| EVD-010 | Warm inference metrics | REST API benchmark |
| EVD-011 | Cold generated response | REST API response |
| EVD-012 | Warm generated response | REST API response |
| EVD-013 | Exact response comparison | PowerShell output |

Evidence was manually captured from developer-reported
terminal output.

Relevant values and response excerpts are reproduced
within this document.

Original machine-readable response files, screenshots
and independently verified execution logs were not
retained as part of this assessment.

---

## 19. Conclusion

The initial assessment confirms that local LLM inference
is technically feasible on the available development
hardware.

Qwen 2.5 3B was successfully executed through Ollama using
CPU-based inference and a configured context length of
4,096 tokens.

Observed generation throughput ranged from 11.29 to
12.91 tokens per second.

The controlled cold and warm inference comparison
demonstrated a 46.2% reduction in total request latency
for the observed warm request.

The reproducibility assessment identified textual
variability despite identical request parameters,
while factual and semantic consistency were maintained
across the two compared responses.

These findings support the proposed implementation of:

- Provider-independent LLM integration.
- Structured model outputs.
- Runtime schema validation.
- Deterministic business calculations.
- Configurable inference timeouts.
- Performance observability.
- Automated AI evaluation.
- Explicit technical risk controls.

The results establish an initial experimental baseline
for subsequent development.

They do not establish comprehensive model reliability,
security, regulatory compliance or production readiness.

---

## 20. Related Documentation

- [Architecture Decision Records](./architecture.md)
- [Integration Verification](./integration-verification.md)
- [Project README](../README.md)

## 21. External References

- [Ollama](https://ollama.com/)
- [Ollama Documentation](https://docs.ollama.com/)
- [Qwen 2.5 3B Model](https://ollama.com/library/qwen2.5:3b)

---

## 22. Revision History

| Version | Date | Description |
|---|---|---|
| 1.0 | 2026-12-03 | Initial local LLM assessment, performance baseline and reproducibility findings |