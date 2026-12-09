
import type { LlmConfig } from '../llm.config.js';

import type {
    LlmRequest,
    LlmResponse,
    LlmMetrics,
} from '../llm.contracts.js';

import type { LlmProvider } from '../llm.provider.js';

import { LlmError } from '../llm.errors.js';

// ============================================================
// 1. Runtime validation helpers
// ============================================================

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value)
    );
}

function readOptionalMetric(
    value: unknown,
    integerOnly = false,
): number | undefined {
    if (value === undefined) {
        return undefined;
    }

    if (
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value < 0 ||
        (integerOnly && !Number.isSafeInteger(value))
    ) {
        throw new LlmError('INVALID_PROVIDER_RESPONSE');
    }

    return value;
}

function nanosecondsToMilliseconds(
    value: number,
): number {
    return value / 1_000_000;
}

// ============================================================
// 2. Provider metrics normalization
// ============================================================

function normalizeMetrics(
    response: Record<string, unknown>,
    durationMs: number,
): LlmMetrics {
    const totalDuration = readOptionalMetric(
        response.total_duration,
    );

    const loadDuration = readOptionalMetric(
        response.load_duration,
    );

    const promptDuration = readOptionalMetric(
        response.prompt_eval_duration,
    );

    const generationDuration = readOptionalMetric(
        response.eval_duration,
    );

    const promptTokens = readOptionalMetric(
        response.prompt_eval_count,
        true,
    );

    const completionTokens = readOptionalMetric(
        response.eval_count,
        true,
    );

    return {
        durationMs,

        providerDurationMs:
            totalDuration === undefined
                ? undefined
                : nanosecondsToMilliseconds(totalDuration),

        loadDurationMs:
            loadDuration === undefined
                ? undefined
                : nanosecondsToMilliseconds(loadDuration),

        promptEvaluationDurationMs:
            promptDuration === undefined
                ? undefined
                : nanosecondsToMilliseconds(promptDuration),

        generationDurationMs:
            generationDuration === undefined
                ? undefined
                : nanosecondsToMilliseconds(
                      generationDuration,
                  ),

        promptTokens,
        completionTokens,

        tokensPerSecond:
            generationDuration !== undefined &&
            generationDuration > 0 &&
            completionTokens !== undefined
                ? completionTokens /
                  (generationDuration / 1_000_000_000)
                : undefined,
    };
}

// ============================================================
// 3. HTTP error classification
// ============================================================

function mapHttpError(status: number): LlmError {
    switch (status) {
        case 400:
            return new LlmError(
                'INVALID_PROVIDER_REQUEST',
            );

        case 404:
            return new LlmError('MODEL_NOT_FOUND');

        case 408:
        case 504:
            return new LlmError('INFERENCE_TIMEOUT');

        case 429:
        case 502:
        case 503:
            return new LlmError(
                'PROVIDER_UNAVAILABLE',
            );

        default:
            return new LlmError('PROVIDER_ERROR');
    }
}

// ============================================================
// 4. Ollama provider implementation
// ============================================================

export class OllamaProvider implements LlmProvider {
    public readonly name = 'ollama';
    public readonly model: string;

    private readonly config: LlmConfig;

    constructor(
        config: LlmConfig,
        private readonly fetchImplementation:
            typeof fetch = fetch,
    ) {
        this.config = Object.freeze({ ...config });
        this.model = config.model;
    }

    public async generate(
        request: LlmRequest,
    ): Promise<LlmResponse> {
        if (request.signal?.aborted) {
            throw new LlmError('INFERENCE_CANCELLED');
        }

        const startedAt = performance.now();

        const timeoutSignal = AbortSignal.timeout(
            this.config.timeoutMs,
        );

        const signal = request.signal
            ? AbortSignal.any([
                  request.signal,
                  timeoutSignal,
              ])
            : timeoutSignal;

        const body = {
            model: this.model,

            messages: request.messages,

            stream: false,

            format: request.responseSchema,

            keep_alive: this.config.keepAlive,

            options: {
                temperature: this.config.temperature,
                seed: this.config.seed,
                num_ctx: this.config.contextLength,
                num_predict: this.config.maxTokens,
            },
        };

        let serializedBody: string;

        try {
            serializedBody = JSON.stringify(body);
        } catch {
            throw new LlmError(
                'INVALID_PROVIDER_REQUEST',
            );
        }

        try {
            const response =
                await this.fetchImplementation(
                    `${this.config.baseUrl}/api/chat`,
                    {
                        method: 'POST',

                        headers: {
                            'Content-Type':
                                'application/json',
                            Accept: 'application/json',
                        },

                        body: serializedBody,

                        signal,

                        redirect: 'manual',
                    },
                );

            // Never follow provider redirects.
            if (
                response.status >= 300 &&
                response.status < 400
            ) {
                await response.body?.cancel();

                throw new LlmError(
                    'INVALID_PROVIDER_RESPONSE',
                );
            }

            if (!response.ok) {
                await response.body?.cancel();

                throw mapHttpError(response.status);
            }

            let payload: unknown;

            try {
                payload = await response.json();
            } catch (error) {
                if (signal.aborted) {
                    throw error;
                }

                throw new LlmError(
                    'INVALID_PROVIDER_RESPONSE',
                );
            }

            signal.throwIfAborted();

            // Validate the response envelope.
            if (
                !isRecord(payload) ||
                typeof payload.model !== 'string' ||
                payload.model !== this.model ||
                typeof payload.done !== 'boolean' ||
                !isRecord(payload.message) ||
                payload.message.role !== 'assistant' ||
                typeof payload.message.content !==
                    'string'
            ) {
                throw new LlmError(
                    'INVALID_PROVIDER_RESPONSE',
                );
            }

            // Tool execution is outside the permitted
            // responsibilities of this provider.
            const toolCalls = payload.message.tool_calls;

            if (
                toolCalls !== undefined &&
                (
                    !Array.isArray(toolCalls) ||
                    toolCalls.length > 0
                )
            ) {
                throw new LlmError(
                    'INVALID_PROVIDER_RESPONSE',
                );
            }

            if (
                payload.done !== true ||
                payload.done_reason !== 'stop'
            ) {
                throw new LlmError(
                    'INCOMPLETE_MODEL_OUTPUT',
                );
            }

            if (
                payload.message.content.trim().length === 0
            ) {
                throw new LlmError(
                    'INVALID_MODEL_OUTPUT',
                );
            }

            const durationMs =
                performance.now() - startedAt;

            return {
                provider: this.name,
                model: payload.model,
                content: payload.message.content,
                finishReason: payload.done_reason,

                metrics: normalizeMetrics(
                    payload,
                    durationMs,
                ),
            };
        } catch (error) {
            if (signal.aborted) {
                if (
                    timeoutSignal.aborted &&
                    signal.reason === timeoutSignal.reason
                ) {
                    throw new LlmError(
                        'INFERENCE_TIMEOUT',
                    );
                }

                throw new LlmError(
                    'INFERENCE_CANCELLED',
                );
            }

            if (error instanceof LlmError) {
                throw error;
            }

            if (error instanceof TypeError) {
                throw new LlmError(
                    'PROVIDER_UNAVAILABLE',
                );
            }

            throw new LlmError('PROVIDER_ERROR');
        }
    }
}
