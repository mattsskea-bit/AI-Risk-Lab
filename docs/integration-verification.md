# Integration Verification Record

## 1. Overview

| Field | Details |
| --- | --- |
| Project | AI Risk Lab |
| Verification ID | IVR-001 |
| Milestone | 1 — Project Foundation |
| Component | Frontend / Backend Integration |
| Date | 2026-12-02 |
| Environment | Local development |
| Verification method | Manual integration testing |
| Overall status | Pending final verification |

## 2. Objective

Verify that the frontend can reliably communicate with
the backend API and appropriately handle successful
responses, invalid responses, service unavailability
and request timeouts.

The verification also assesses whether the implemented
technical controls behave as intended under both normal
and adverse operating conditions.

## 3. Scope

### In scope

- Frontend-to-backend communication
- Vite development proxy
- Shared TypeScript contracts
- Zod runtime response validation
- HTTP error handling
- Request timeout handling
- Request lifecycle management
- Loading and error states
- Recovery following service interruption

### Out of scope

- Production deployment
- Authentication and authorisation
- Load and performance testing
- Automated integration testing
- LLM integration
- Structured logging and distributed tracing

## 4. Test Environment

| Component | Configuration |
| --- | --- |
| Operating system | Windows |
| Runtime | Node.js 24 LTS |
| Frontend | React, TypeScript, Vite |
| Backend | Express, TypeScript |
| Styling | SCSS |
| Runtime validation | Zod |
| Frontend URL | http://localhost:5173 |
| Backend URL | http://127.0.0.1:3001 |
| API endpoint | GET /api/health |
| Request timeout | 5000 ms |

## 5. Test Results

| ID | Test scenario | Expected result | Actual result | Status |
| --- | --- | --- | --- | --- |
| INT-001 | Successful API request | Backend status displays Operational | — | Pending |
| INT-002 | Backend unavailable | Backend status displays Unavailable | — | Pending |
| INT-003 | Backend recovery | Manual refresh restores Operational status | — | Pending |
| INT-004 | Invalid response schema | Response rejected with INVALID_RESPONSE | — | Pending |
| INT-005 | Request timeout | Request fails with TIMEOUT | — | Pending |
| INT-006 | HTTP 500 response | Request fails with HTTP_ERROR | — | Pending |
| INT-007 | Loading state | Loading indicator displayed and refresh disabled | — | Pending |

### Status definitions

- **PASS:** Observed behaviour matches expected behaviour.
- **FAIL:** Observed behaviour differs from expected behaviour.
- **PENDING:** Test has not yet been executed or verified.
- **BLOCKED:** Test cannot be executed due to a dependency
  or environmental issue.

## 6. Detailed Verification

### INT-001 — Successful API Request

**Risk:** Failure to establish communication between
the frontend and backend.

**Procedure:**

1. Start the backend API.
2. Start the frontend development server.
3. Open the application in the browser.
4. Inspect the backend status.
5. Inspect the request in the browser Network tab.

**Expected result:**

- HTTP 200 response.
- Response conforms to the shared health contract.
- Backend status displays Operational.
- Uptime and last checked timestamp are displayed.

**Actual result:** Pending.

**Status:** Pending.

---

### INT-002 — Backend Unavailability

**Risk:** The frontend fails to handle an unavailable
backend service gracefully.

**Procedure:**

1. Open the running application.
2. Stop the backend API.
3. Click Refresh status.

**Expected result:**

- Backend status displays Unavailable.
- A classified error is displayed.
- The frontend remains responsive.
- No unhandled application crash occurs.

**Actual result:** Pending.

**Status:** Pending.

---

### INT-003 — Backend Recovery

**Risk:** The frontend cannot recover following a
temporary service interruption.

**Procedure:**

1. Complete INT-002.
2. Restart the backend API.
3. Click Refresh status.

**Expected result:**

- Backend status returns to Operational.
- Previous error information is cleared.
- Updated health information is displayed.
- No browser reload is required.

**Actual result:** Pending.

**Status:** Pending.

---

### INT-004 — Invalid Response Schema

**Risk:** The frontend accepts malformed or invalid
data from an external system.

**Procedure:**

1. Temporarily modify the health controller to return
   a negative uptime value.
2. Refresh the backend status.
3. Observe the application behaviour.
4. Restore the original controller implementation.

**Expected result:**

- The API returns HTTP 200.
- Zod rejects the invalid response.
- The frontend reports INVALID_RESPONSE.
- Invalid data is not presented as valid health information.

**Actual result:** Pending.

**Status:** Pending.

---

### INT-005 — Request Timeout

**Risk:** An unresponsive backend causes the frontend
to remain indefinitely in a loading state.

**Procedure:**

1. Temporarily introduce a 7000 ms delay in the
   health controller.
2. Refresh the backend status.
3. Observe the application behaviour.
4. Restore the original controller implementation.

**Expected result:**

- The client times out after approximately 5000 ms.
- The frontend reports TIMEOUT.
- The loading state is cleared.
- The refresh button becomes available again.

**Actual result:** Pending.

**Status:** Pending.

---

### INT-006 — HTTP Error Response

**Risk:** An unsuccessful HTTP response is incorrectly
interpreted as a successful request.

**Procedure:**

1. Temporarily modify the health controller to return
   HTTP 500.
2. Refresh the backend status.
3. Observe the application behaviour.
4. Restore the original controller implementation.

**Expected result:**

- The HTTP client detects the unsuccessful status code.
- The frontend reports HTTP_ERROR.
- Backend status displays Unavailable.

**Actual result:** Pending.

**Status:** Pending.

---

### INT-007 — Loading State

**Risk:** Pending requests provide insufficient user
feedback or allow unnecessary duplicate requests.

**Procedure:**

1. Introduce a temporary response delay or enable
   browser network throttling.
2. Refresh the backend status.
3. Observe the application while the request is pending.
4. Remove the delay or network throttling.

**Expected result:**

- Backend status displays Checking...
- The refresh button is disabled.
- The application remains responsive.
- The loading state resolves when the request completes.

**Actual result:** Pending.

**Status:** Pending.

## 7. Technical Control Assessment

| Control | Risk addressed | Verification |
| --- | --- | --- |
| Shared TypeScript contracts | Inconsistent API definitions | Build and type checking |
| Zod runtime validation | Invalid or malformed responses | INT-004 |
| HTTP status validation | Incorrect interpretation of failed requests | INT-006 |
| Request timeout | Indefinite client-side waiting | INT-005 |
| Classified error handling | Unhandled communication failures | INT-002, INT-004, INT-005, INT-006 |
| Loading state management | Duplicate user-initiated requests and unclear feedback | INT-007 |
| Manual refresh | Failure to recover after interruption | INT-003 |
| AbortController | Outstanding or obsolete client requests | Implementation review; dedicated runtime test pending |

## 8. Findings and Remediation

| Finding ID | Finding | Remediation | Status |
| --- | --- | --- | --- |
| F-001 | Constructor parameter properties incompatible with erasableSyntaxOnly | Replaced parameter properties with explicit class declarations and assignments | Resolved |
| F-002 | React hook triggered set-state-in-effect lint rule | Refactored to a declarative, effect-driven request lifecycle with asynchronous Promise callbacks | Resolved |

### Observations

Static analysis identified implementation issues that
required remediation before the integration could pass
all development quality gates.

Both findings were addressed without disabling compiler
options or ESLint rules.

## 9. Automated Quality Gates

| Quality gate | Command | Status |
| --- | --- | --- |
| Shared package build | `npm run build:shared` | Pending |
| Shared type checking | `npm run typecheck:shared` | Pending |
| Backend type checking | `npm run typecheck:api` | Pending |
| Frontend linting | `npm run lint:web` | Pending |
| Full application build | `npm run build` | Pending |

## 10. Known Limitations

- Integration verification is currently performed manually.
- Production routing has not been verified.
- The health endpoint verifies service liveness rather
  than dependency readiness.
- Client-side cancellation does not guarantee cancellation
  of server-side processing.
- Automatic retries and periodic health polling have
  not been implemented.
- Structured logging and distributed tracing have not
  yet been implemented.
- Request cancellation has not yet been independently
  verified through a dedicated integration test.

## 11. Evidence

Supporting evidence may include browser screenshots,
Network tab responses and terminal output.

| Evidence ID | Description | Related test | Location |
| --- | --- | --- | --- |
| — | No evidence attached yet | — | — |

## 12. Conclusion

The frontend/backend integration establishes the initial
communication and resilience architecture for AI Risk Lab.

The implemented controls are designed to provide
predictable handling of successful responses, invalid
data, communication failures and request timeouts.

Final verification status is subject to completion
of the documented test scenarios and quality gates.

## 13. Related Documentation

- [Architecture Decision Records](./architecture.md)
- [Project README](../README.md)