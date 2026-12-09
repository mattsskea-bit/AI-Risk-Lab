import {
    pricingRequestSchema,
    pricingRequestIdSchema,
} from '@ai-risk-lab/shared';

import {
    evaluatePricingIntent,
} from '../domain/pricing/pricing.service.js';

import {
    LlmError,
} from '../llm/llm.errors.js';

import type {
    PricingIntentService,
} from '../llm/pricing-intent.service.js';

import type {
    PricingApplicationContext,
    PricingApplicationOutcome,
} from './pricing-application.contracts.js';

import {
    consolePricingTelemetrySink,
    emitPricingApplicationTelemetry,
    type PricingApplicationTelemetrySink,
} from './pricing-application.telemetry.js';

// ============================================================
// 1. Application orchestration
// ============================================================

export class PricingApplicationService {
    constructor(
        private readonly intentService:
            PricingIntentService,

        private readonly telemetrySink:
            PricingApplicationTelemetrySink =
                consolePricingTelemetrySink,
    ) {}

    // ========================================================
    // 2. Public application entry point
    // ========================================================

    public async process(
        input: unknown,
        context: PricingApplicationContext,
    ): Promise<PricingApplicationOutcome> {
        // The request identifier belongs to the trusted
        // application context, not the customer payload.

        const requestId =
            pricingRequestIdSchema.parse(context.requestId);

        const startedAt = performance.now();

        const outcome = await this.execute(
            input,
            {
                requestId,
                signal: context.signal,
            },
        );

        emitPricingApplicationTelemetry(
            this.telemetrySink,
            outcome,
            performance.now() - startedAt,
        );

        return outcome;
    }

    // ========================================================
    // 3. Internal processing pipeline
    // ========================================================

    private async execute(
        input: unknown,
        context: PricingApplicationContext,
    ): Promise<PricingApplicationOutcome> {
        const { requestId, signal } = context;

        try {
            // Reject invalid customer input before inference.

            const request =
                pricingRequestSchema.safeParse(input);

            if (!request.success) {
                return {
                    kind: 'invalid_request',
                    requestId,
                };
            }

            // Do not invoke the provider for a
            // cancelled application request.

            if (signal?.aborted) {
                throw new LlmError(
                    'INFERENCE_CANCELLED',
                );
            }

            // Extract and independently validate the
            // untrusted model-generated intent.

            const extraction =
                await this.intentService.extract(
                    request.data,
                    signal,
                    requestId,
                );

            // Prevent late inference results from
            // reaching the financial decision stage.

            if (signal?.aborted) {
                throw new LlmError(
                    'INFERENCE_CANCELLED',
                );
            }

            // Financial authority remains exclusively
            // within the deterministic pricing domain.

            const decision =
                evaluatePricingIntent(
                    extraction.intent,
                );

            if (!decision.success) {
                return {
                    kind: 'rejected',
                    requestId,
                    errorCode: decision.error.code,
                };
            }

            return {
                kind: 'success',
                requestId,
                data: decision.data,
            };
        } catch (error) {
            if (error instanceof LlmError) {
                return {
                    kind: 'llm_failure',
                    requestId,
                    errorCode: error.code,
                };
            }

            return {
                kind: 'internal_failure',
                requestId,
            };
        }
    }
}