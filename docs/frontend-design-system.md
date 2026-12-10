# Frontend design system

**Project:** AI Risk Lab · **Baseline:** 10 December 2026, through catalogue integration

React, TypeScript, Vite and SCSS provide a dark, responsive interface for controlled AI-assisted pricing. Components use BEM naming, shared design tokens and explicit interaction states. The frontend presents verified backend decisions; it does not calculate or authorize prices.

## Visual reference

![Implemented desktop catalogue and system status](assets/screenshots/frontend/pricing-workspace-with-catalogue.png)

See [Frontend screenshots](frontend-screenshots.md) for the visual history.

## Design foundations

| Token | Value / purpose |
|---|---|
| Background | `#0b1120` |
| Surface | `#111827` |
| Elevated surface | `#1e293b` |
| Border | `#263449` |
| Primary text | `#f1f5f9` |
| Secondary text | `#94a3b8` |
| Primary action | `#2563eb` |
| Focus / information | `#60a5fa` |
| Success | `#34d399` |
| Warning | `#fbbf24` |
| Error | `#f87171` |
| Typography | Inter with system fallbacks; monospace for technical identifiers |
| Spacing | Shared scale from 4 px to 80 px |
| Radius | 4, 8, 12, 16 px and full |
| Container | Maximum width 1440 px |

## Layout components

| Component | Responsibility |
|---|---|
| `Container` | Constrains content width and provides responsive horizontal padding; fluid option. |
| `Grid` | Responsive 12-column layout with default, compact or no gap. |
| `GridItem` | Controls column spans at mobile and named breakpoints. |
| `Stack` | Composes vertical content using consistent spacing and alignment. |

Breakpoints: 576, 768, 1024, 1280 and 1536 px. The desktop workspace uses eight columns and the sidebar four; smaller screens stack the main regions. Catalogue cards use one column by default, two from 576 px and three from 1280 px.

## Reusable UI components

| Component | Responsibility / states |
|---|---|
| `Card` | Surface container with default, elevated and outlined variants; configurable padding and optional hover styling. |
| `Button` | Primary, secondary and ghost actions; size, disabled, loading and full-width options. |
| `TextArea` | Controlled multiline input with label, description, validation error and optional character count. |
| `Alert` | Information, success, warning and error feedback; configurable announcements and exit transition. |
| `Badge` | Compact neutral, information, success, warning or error status indicator. |
| `Spinner` | Loading indicator with optional accessible label. |

## Feature components

| Component | Responsibility |
|---|---|
| `App` | Composes the application shell, workspace and sidebar. |
| `PricingWorkspace` | Coordinates request text, pricing lifecycle, catalogue state and outcome presentation. |
| `PricingRequestForm` | Accepts a request of up to 1000 characters; supports submit, cancel and reset. |
| `PricingResult` | Presents verified product, original and final prices, discount, savings and request correlation. |
| `PricingFeedback` | Displays idle, loading, rejected, error and cancelled states. |
| `ProductCatalogue` | Presents catalogue loading, success, empty and error states, refresh, count and version. |
| `ProductCard` | Read-only product ID, name, original price and maximum discount. |
| `SystemSidebar` | Composes system status and risk controls using responsive layout. |
| `SystemStatus` | Displays backend liveness, last check, uptime and refresh; does not imply LLM availability. |
| `RiskControls` | Describes structured output, authoritative catalogue, discount enforcement, deterministic pricing and request correlation safeguards. |

## Interaction and accessibility

Native controls, associated labels, visible focus, semantic headings, status announcements and reduced-motion styling support accessible interaction. Business rejections are distinguished from infrastructure failures. Loading states prevent duplicate submissions; request cancellation and stale-response guards protect UI state. WCAG 2.2 AA is a design target, not a certified conformance claim.

## Data and verification

Shared runtime schemas validate API responses. `useCatalogue`, `usePricing` and `useHealth` manage feature request lifecycles. Currency and discount formatting is presentation-only. At this baseline, 69 frontend automated tests passed and the production build reported 337.32 kB JavaScript. Six manual catalogue scenarios passed after one pricing timeout retest; the original timeout cause remains unconfirmed. Full browser lifecycle and accessibility verification remains pending.

## Planned extensions

Reusable select controls, query builder, autocomplete and enhanced keyboard interaction are not yet part of this implementation baseline. Update this document and capture new PNGs as each feature is verified.
