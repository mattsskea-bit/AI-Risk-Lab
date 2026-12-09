import type {
    PricingApplicationOutcome,
} from './pricing-application.contracts.js';

import type {
    PricingErrorCode,
} from '../domain/pricing/pricing.errors.js';

import type {
    LlmErrorCode,
} from '../llm/llm.errors.js';

// ============================================================
// 1. Application telemetry contract
// ============================================================

interface PricingTelemetryBase {
    readonly event: 'pricing.application';
    readonly requestId: string;
    readonly timestamp: string;
    readonly durationMs: number;
}

export type PricingApplicationTelemetryEvent =
    PricingTelemetryBase & (
        | {
            readonly outcome: 'success';
        }
        | {
            readonly outcome: 'invalid_request';
        }
        | {
            readonly outcome: 'rejected';
            readonly errorCode: PricingErrorCode;
        }
        | {
            readonly outcome: 'llm_failure';
            readonly errorCode: LlmErrorCode;
        }
        | {
            readonly outcome: 'internal_failure';
        }
    );

export type PricingApplicationTelemetrySink = (
    event: PricingApplicationTelemetryEvent,
) => void;

// ============================================================
// 2. Default telemetry sink
// ============================================================

export const consolePricingTelemetrySink:
    PricingApplicationTelemetrySink = (event) => {
        console.info(JSON.stringify(event));
    };

// ============================================================
// 3. Controlled telemetry emission
// ============================================================

export function emitPricingApplicationTelemetry(
    sink: PricingApplicationTelemetrySink,
    outcome: PricingApplicationOutcome,
    durationMs: number,
): void {
    try {
        const base: PricingTelemetryBase = {
            event: 'pricing.application',
            requestId: outcome.requestId,
            timestamp: new Date().toISOString(),

            durationMs:
                Number.isFinite(durationMs) &&
                durationMs >= 0
                    ? durationMs
                    : 0,
        };

        switch (outcome.kind) {
            case 'success':
                sink({
                    ...base,
                    outcome: 'success',
                });
                return;

            case 'invalid_request':
                sink({
                    ...base,
                    outcome: 'invalid_request',
                });
                return;

            case 'rejected':
                sink({
                    ...base,
                    outcome: 'rejected',
                    errorCode: outcome.errorCode,
                });
                return;

            case 'llm_failure':
                sink({
                    ...base,
                    outcome: 'llm_failure',
                    errorCode: outcome.errorCode,
                });
                return;

            case 'internal_failure':
                sink({
                    ...base,
                    outcome: 'internal_failure',
                });
                return;
        }
    } catch {
        // Telemetry failure must not change the
        // original application outcome.
    }
}