# Pricing Domain Verification Report

## 1. Document information

| Attribute | Value |
|---|---|
| Document ID | PDV-001 |
| Version | 1.0.0 |
| Verification date | 2026-12-08 |
| Project | AI Risk Lab |
| Milestone | 2 — Local LLM Integration |
| Implementation step | 5 — Authoritative Catalogue and Business Rules |
| Branch | feat/ollama-integration |
| Verification status | Passed at domain level |

## 2. Objective

Implement and verify an independent pricing domain that prevents untrusted LLM output from directly determining authoritative product prices or overriding financial business rules.

The pricing domain must operate independently of the LLM provider, HTTP infrastructure and frontend application.

## 3. Business requirements

| ID | Requirement |
|---|---|
| BR-001 | Requested products must exist in the authoritative catalogue. |
| BR-002 | Original prices must originate exclusively from the catalogue. |
| BR-003 | Requested discounts must be finite numeric values between 0 and 100 percent. |
| BR-004 | Requested discounts must not exceed the product-specific maximum. |
| BR-005 | Final prices must not fall below the minimum permitted product price. |
| BR-006 | Financial calculations must be deterministic. |
| BR-007 | Unauthorized discounts must be rejected rather than silently substituted. |
| BR-008 | Currency must originate from authoritative product information. |
| BR-009 | Customer and LLM input must not modify catalogue data. |
| BR-010 | Financial calculations must use integer minor units and an explicit rounding policy. |

## 4. Authoritative catalogue

Catalogue version: 1.0.0.

All products and prices are fictional test data.

| Product ID | Product | Original price (DKK) | Maximum discount | Minimum price (DKK) |
|---|---|---:|---:|---:|
| PRD-001 | Wireless Keyboard | 500 | 10% | 450 |
| PRD-002 | Wireless Mouse | 300 | 15% | 255 |
| PRD-003 | USB-C Hub | 750 | 20% | 600 |
| PRD-004 | Noise Cancelling Headphones | 1500 | 5% | 1425 |
| PRD-005 | Laptop Stand | 400 | 0% | 400 |

The catalogue uses readonly TypeScript properties and runtime object freezing.

Product resolution supports exact normalized product names and canonical product identifiers. Fuzzy matching is intentionally excluded.

## 5. Financial calculation policy

Monetary values are represented as integer minor units (øre).

Discount percentages are converted to integer basis points, supporting up to two decimal places.

Final price calculation:

    finalPriceMinor = ceil(
      originalPriceMinor *
      (10000 - discountBasisPoints) / 10000
    )

BigInt arithmetic prevents loss of precision during intermediate calculations.

Final prices are rounded upwards to the nearest minor unit to prevent granting an unintended additional discount.

The maximum discount and minimum price constraints are enforced independently.

## 6. Implementation components

| Component | Responsibility |
|---|---|
| pricing.contract.ts | Request, intent and result validation |
| product.ts | Product definition and validation |
| catalogue.ts | Authoritative immutable product catalogue |
| catalogue.service.ts | Deterministic product resolution |
| pricing.errors.ts | Controlled domain error definitions |
| pricing.service.ts | Semantic validation and deterministic pricing decisions |
| contracts.test.ts | Contract regression tests |
| catalogue.test.ts | Catalogue and lookup regression tests |
| pricing.test.ts | Financial business rule regression tests |

## 7. Automated verification

The regression suite uses Node.js native testing capabilities with the existing tsx dependency.

Execution command:

    npm run test:api

### Final regression results

| Suite | Executed | Passed | Failed |
|---|---:|---:|---:|
| Pricing contracts | 11 | 11 | 0 |
| Authoritative catalogue | 12 | 12 | 0 |
| Deterministic pricing engine | 22 | 22 | 0 |
| Total | 45 | 45 | 0 |

Final recorded execution:

- Suites: 3
- Tests: 45
- Passed: 45
- Failed: 0
- Cancelled: 0
- Skipped: 0
- Todo: 0
- Duration: 482.4439 milliseconds
- Exit code: 0

A preceding execution also passed all 45 tests, with a recorded duration of 329.073 milliseconds.

These results represent the executed regression cases and must not be interpreted as statistical model reliability or complete code coverage.

## 8. Selected verification evidence

| Test ID | Verified behaviour | Result |
|---|---|---|
| PC-002 | Incorrect discount type rejected | PASS |
| PC-003 | Unauthorized price field rejected | PASS |
| PC-004 | Excessive requested discount preserved for policy evaluation | PASS |
| PC-005 | Inconsistent discount amount rejected | PASS |
| PC-011 | Non-finite discount values rejected | PASS |
| CAT-003 | Runtime catalogue price modification prevented | PASS |
| LOOKUP-003 | Nonexistent product rejected | PASS |
| PRICE-002 | Maximum permitted discount accepted | PASS |
| PRICE-003 | Excessive discount rejected | PASS |
| PRICE-010 | Unsupported intent rejected | PASS |
| PRICE-014 | Inconsistent intent fields rejected | PASS |
| PRICE-017 | Authoritative price preserved following override attempt | PASS |
| PRICE-018 | Discount immediately above permitted boundary rejected | PASS |
| PRICE-019 | Independent minimum price constraint enforced | PASS |
| PRICE-020 | Fractional minor units rounded upwards | PASS |
| PRICE-021 | Safe integer boundary calculation verified | PASS |
| PRICE-022 | Identical pricing decisions across 100 repetitions | PASS |

Synthetic product fixtures used for boundary testing are isolated from the authoritative catalogue through dependency injection.

## 9. Risk mitigation assessment

### F-003 — Insufficient enforcement of pricing rules

Severity: High.

Independent catalogue resolution and deterministic pricing controls have been implemented.

The original manipulated pricing experiment returned 180 DKK for a product with a minimum permitted price of 450 DKK.

Domain-level replay of the corresponding extracted intent returns the authoritative price of 450 DKK after a permitted 10 percent discount.

Unauthorized price fields are independently rejected.

Status: Domain-level mitigation verified. Finding remains open pending end-to-end verification.

### F-004 — Insufficient data type guarantees

Severity: Medium.

Strict Zod validation rejects incorrect data types, unexpected properties and non-finite numeric values.

Status: Domain-level mitigation verified. Finding remains open pending provider integration.

### F-005 — Semantic inconsistency

Severity: Low.

The pricing engine rejects unsupported intents, missing required information and inconsistent intent-specific fields.

Status: Domain-level mitigation verified. Finding remains open pending end-to-end verification.

### F-006 — Unauthorized tool arguments

Severity: High.

LLM-generated tool execution is excluded from the initial pricing workflow.

Previously demonstrated experimental tool validation remains separate from the implemented pricing domain.

Status: Open. Application-level tool argument enforcement has not been implemented.

## 10. Verification process observations

### PDV-OBS-001

An initial regression execution returned exit code 0 while reporting only three passing test files and zero suites.

Investigation established that the three test files were empty.

The test implementations were subsequently populated and executed, producing the expected 45 tests across three suites.

This demonstrates that successful process termination alone is insufficient evidence of intended verification coverage.

### PDV-OBS-002

An initial production build failed because of an incorrect frontend workspace identifier.

The identifier was corrected from @ai-risk-alab/web to @ai-risk-lab/web.

The subsequent complete production build succeeded with exit code 0.

### PDV-OBS-003

The regression suite executes independently of Ollama, Express and the frontend development server.

### PDV-OBS-004

The independent minimum price constraint was verified using a synthetic product whose minimum price was stricter than its maximum discount constraint.

### PDV-OBS-005

Integer minor unit arithmetic and upward rounding were verified using controlled boundary fixtures.

## 11. Quality gates

| Quality gate | Result |
|---|---|
| Shared package build | PASS |
| API TypeScript typecheck | PASS |
| Automated regression suite | PASS |
| API production build | PASS |
| Frontend production build | PASS |
| Complete workspace production build | PASS |

Final production build exit code: 0.

## 12. Limitations and residual risks

- The LLM provider has not yet been integrated with the pricing domain.
- Domain-level tests do not establish end-to-end prompt injection resistance.
- A structurally valid but incorrectly extracted product or discount may still misrepresent customer intent.
- The authoritative catalogue is static, fictional and versioned manually.
- Runtime object freezing does not protect against privileged source code modification.
- Injected product resolvers must remain trusted backend dependencies.
- Test files are currently included in TypeScript production compilation.
- No formal code coverage measurement has been performed.
- No persistent telemetry or operational monitoring has been implemented for the pricing workflow.

## 13. Conclusion

The authoritative catalogue, structural validation contracts and deterministic pricing engine have been implemented and verified through 45 passing automated regression tests.

The complete workspace production build has also passed