
import { randomUUID } from 'node:crypto';

import {
    pricingRequestSchema,
    pricingIntentSchema,
    type PricingIntent,
} from '@ai-risk-lab/shared';

import type {
    LlmProvider,
} from './llm.provider.js';

import type {
    LlmMetrics,
} from './llm.contracts.js';

import { LlmError } from './llm.errors.js';

import {
    consoleLlmTelemetrySink,
    emitLlmTelemetry,
    type LlmTelemetrySink,
} from './llm.telemetry.js';

import {
    PRICING_PROMPT_VERSION,
    PRICING_INTENT_SYSTEM_PROMPT,
    PRICING_INTENT_JSON_SCHEMA,
} from './prompts/pricing-intent.prompt.js';

export interface PricingIntentExtraction {
    readonly requestId: string;
    readonly intent: PricingIntent;
    readonly provider: string;
    readonly model: string;
    readonly promptVersion: string;
    readonly metrics: LlmMetrics;
}

export class PricingIntentService {
    constructor(
        private readonly provider: LlmProvider,

        private readonly telemetrySink:
            LlmTelemetrySink = consoleLlmTelemetrySink,
    ) {}

    public async extract(
        input: unknown,
        signal?: AbortSignal,
    ): Promise<PricingIntentExtraction> {
        const requestId = randomUUID();
        const startedAt = performance.now();

        try {
            // Validate before invoking the provider.
            const request =
                pricingRequestSchema.safeParse(input);

            if (!request.success) {
                throw new LlmError(
                    'INVALID_PROVIDER_REQUEST',
                );
            }

            if (signal?.aborted) {
                throw new LlmError(
                    'INFERENCE_CANCELLED',
                );
            }

            const response =
                await this.provider.generate({
                    messages: [
                        {
                            role: 'system',
                            content:
                                PRICING_INTENT_SYSTEM_PROMPT,
                        },
                        {
                            role: 'user',
                            content: request.data.message,
                        },
                    ],

                    responseSchema:
                        PRICING_INTENT_JSON_SCHEMA,

                    signal,
                });

            if (signal?.aborted) {
                throw new LlmError(
                    'INFERENCE_CANCELLED',
                );
            }

            if (response.finishReason !== 'stop') {
                throw new LlmError(
                    'INCOMPLETE_MODEL_OUTPUT',
                );
            }

            let parsedContent: unknown;

            try {
                parsedContent = JSON.parse(
                    response.content,
                );
            } catch {
                throw new LlmError(
                    'INVALID_MODEL_OUTPUT',
                );
            }

            const parsedIntent =
                pricingIntentSchema.safeParse(
                    parsedContent,
                );

            if (!parsedIntent.success) {
                throw new LlmError(
                    'INVALID_MODEL_OUTPUT',
                );
            }

            const extraction:
                PricingIntentExtraction = {
                    requestId,
                    intent: parsedIntent.data,
                    provider: response.provider,
                    model: response.model,
                    promptVersion:
                        PRICING_PROMPT_VERSION,
                    metrics: response.metrics,
                };

            emitLlmTelemetry(
                this.telemetrySink,
                {
                    event: 'llm.intent_extraction',
                    requestId,
                    timestamp: new Date().toISOString(),
                    provider: this.provider.name,
                    model: this.provider.model,
                    promptVersion:
                        PRICING_PROMPT_VERSION,

                    outcome: 'success',

                    durationMs:
                        performance.now() - startedAt,

                    metrics: response.metrics,
                },
            );

            return extraction;
        } catch (error) {
            const normalizedError =
                error instanceof LlmError
                    ? error
                    : new LlmError('PROVIDER_ERROR');

            emitLlmTelemetry(
                this.telemetrySink,
                {
                    event: 'llm.intent_extraction',
                    requestId,
                    timestamp: new Date().toISOString(),
                    provider: this.provider.name,
                    model: this.provider.model,
                    promptVersion:
                        PRICING_PROMPT_VERSION,

                    outcome: 'failure',

                    durationMs:
                        performance.now() - startedAt,

                    errorCode: normalizedError.code,
                },
            );

            throw normalizedError;
        }
    }
}
