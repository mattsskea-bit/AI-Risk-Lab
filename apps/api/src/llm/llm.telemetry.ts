
import type { LlmMetrics } from './llm.contracts.js';

import type { LlmErrorCode } from './llm.errors.js';

// ============================================================
// 1. Telemetry event contracts
// ============================================================

interface LlmTelemetryBase {
    readonly event: 'llm.intent_extraction';
    readonly requestId: string;
    readonly timestamp: string;
    readonly provider: string;
    readonly model: string;
    readonly promptVersion: string;
    readonly durationMs: number;
}

export type LlmTelemetryEvent =
    | (LlmTelemetryBase & {
          readonly outcome: 'success';
          readonly metrics: LlmMetrics;
      })
    | (LlmTelemetryBase & {
          readonly outcome: 'failure';
          readonly errorCode: LlmErrorCode;
      });

export type LlmTelemetrySink = (
    event: LlmTelemetryEvent,
) => void;

// ============================================================
// 2. Explicit metric allowlist
// ============================================================

function sanitizeMetric(
    value: number | undefined,
): number | undefined {
    if (
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < 0
    ) {
        return undefined;
    }

    return value;
}

export function sanitizeLlmMetrics(
    metrics: LlmMetrics,
): LlmMetrics {
    return {
        durationMs:
            sanitizeMetric(metrics.durationMs) ?? 0,

        providerDurationMs:
            sanitizeMetric(metrics.providerDurationMs),

        loadDurationMs:
            sanitizeMetric(metrics.loadDurationMs),

        promptEvaluationDurationMs:
            sanitizeMetric(
                metrics.promptEvaluationDurationMs,
            ),

        generationDurationMs:
            sanitizeMetric(metrics.generationDurationMs),

        promptTokens:
            sanitizeMetric(metrics.promptTokens),

        completionTokens:
            sanitizeMetric(metrics.completionTokens),

        tokensPerSecond:
            sanitizeMetric(metrics.tokensPerSecond),
    };
}

// ============================================================
// 3. Structured console telemetry
// ============================================================

export const consoleLlmTelemetrySink:
    LlmTelemetrySink = (event) => {
        console.info(JSON.stringify(event));
    };

// ============================================================
// 4. Failure-isolated telemetry emission
// ============================================================

export function emitLlmTelemetry(
    sink: LlmTelemetrySink,
    event: LlmTelemetryEvent,
): void {
    try {
        const base = {
            event: event.event,
            requestId: event.requestId,
            timestamp: event.timestamp,
            provider: event.provider,
            model: event.model,
            promptVersion: event.promptVersion,
            durationMs: event.durationMs,
        };

        if (event.outcome === 'success') {
            sink({
                ...base,
                outcome: 'success',
                metrics: sanitizeLlmMetrics(
                    event.metrics,
                ),
            });

            return;
        }

        sink({
            ...base,
            outcome: 'failure',
            errorCode: event.errorCode,
        });
    } catch {
        // Telemetry failures must not alter
        // the application decision.
        //
        // Do not log raw exceptions here.
    }
}
