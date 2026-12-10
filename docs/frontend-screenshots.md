# Frontend screenshots

AI Risk Lab demonstrates controlled AI-assisted pricing through a responsive React interface. These desktop captures show the implemented application as of 10 December 2026.

## Pricing workspace — before catalogue integration

![Dark pricing request form, idle feedback and system status panel](assets/screenshots/frontend/pricing-workspace-before-catalogue.png)

The request form accepts natural-language pricing enquiries. The status panel distinguishes backend liveness from AI provider verification. Pricing decisions are enforced by backend business rules.

## Authoritative product catalogue

![Five product cards with original prices, maximum discounts and catalogue version beside system status](assets/screenshots/frontend/pricing-workspace-with-catalogue.png)

The catalogue displays validated product data from `GET /api/products`, including product IDs, prices, discount limits and version. Refresh retrieves current catalogue data. Displayed limits are informational; backend enforcement remains authoritative.

## Evidence scope

These are actual desktop captures, not mockups. They show the visible viewport only. Mobile, tablet, keyboard interaction, successful pricing results and failure-state screenshots can be added during subsequent verification. See [Frontend design system](frontend-design-system.md) for component responsibilities.
