
import {
    setTimeout as delay,
} from 'node:timers/promises';

import type {
    LlmRequest,
    LlmResponse,
} from '../llm.contracts.js';

import type {
    LlmProvider,
} from '../llm.provider.js';

import {
    LlmError,
    type LlmErrorCode,
} from '../llm.errors.js';

// ============================================================
// 1. Mock provider configuration
// ============================================================

export interface MockProviderOptions {
    readonly content?: string;
    readonly finishReason?: string;
    readonly delayMs?: number;
    readonly errorCode?: LlmErrorCode;
}

// ============================================================
// 2. Safe default response
// ============================================================

const DEFAULT_CONTENT = JSON.stringify({
    product: null,
    discountPercent: null,
    intent: 'unknown',
});

// ============================================================
// 3. Mock provider implementation
// ============================================================

export class MockProvider implements LlmProvider {
    public readonly name = 'mock';

    public readonly model = 'mock-pricing-intent-v1';

    private readonly options:
        Readonly<MockProviderOptions>;

    private invocationCount = 0;

    constructor(options: MockProviderOptions = {}) {
        const delayMs = options.delayMs ?? 0;

        if (
            !Number.isSafeInteger(delayMs) ||
            delayMs < 0 ||
            delayMs > 120_000
        ) {
            throw new LlmError(
                'INVALID_PROVIDER_REQUEST',
            );
        }

        this.options = Object.freeze({
            ...options,
            delayMs,
        });
    }

    public get callCount(): number {
        return this.invocationCount;
    }

    public async generate(
        request: LlmRequest,
    ): Promise<LlmResponse> {
        if (request.signal?.aborted) {
            throw new LlmError(
                'INFERENCE_CANCELLED',
            );
        }

        this.invocationCount++;

        const startedAt = performance.now();

        try {
            const delayMs = this.options.delayMs ?? 0;

            if (delayMs > 0) {
                await delay(
                    delayMs,
                    undefined,
                    {
                        signal: request.signal,
                    },
                );
            }

            if (request.signal?.aborted) {
                throw new LlmError(
                    'INFERENCE_CANCELLED',
                );
            }

            if (this.options.errorCode) {
                throw new LlmError(
                    this.options.errorCode,
                );
            }

            return {
                provider: this.name,

                model: this.model,

                content:
                    this.options.content ??
                    DEFAULT_CONTENT,

                finishReason:
                    this.options.finishReason ??
                    'stop',

                metrics: {
                    durationMs:
                        performance.now() - startedAt,
                },
            };
        } catch (error) {
            if (request.signal?.aborted) {
                throw new LlmError(
                    'INFERENCE_CANCELLED',
                );
            }

            if (error instanceof LlmError) {
                throw error;
            }

            throw new LlmError(
                'PROVIDER_ERROR',
            );
        }
    }
}
