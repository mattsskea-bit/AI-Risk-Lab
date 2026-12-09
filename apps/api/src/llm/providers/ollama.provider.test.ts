
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    loadLlmConfig,
} from '../llm.config.js';

import type {
    LlmRequest,
} from '../llm.contracts.js';

import {
    OllamaProvider,
} from './ollama.provider.js';

describe('Ollama LLM provider', () => {

    const config = loadLlmConfig({});

    const request: LlmRequest = {
        messages: [
            {
                role: 'system',
                content: 'Return structured JSON.',
            },
            {
                role: 'user',
                content: 'Synthetic test request',
            },
        ],
        responseSchema: {
            type: 'object',
            properties: {
                status: {
                    type: 'string',
                },
            },
            required: ['status'],
            additionalProperties: false,
        },
    };

    const validContent = JSON.stringify({
        status: 'ready',
    });

    function createPayload(
        overrides: Record<string, unknown> = {},
    ): Record<string, unknown> {
        return {
            model: config.model,
            done: true,
            done_reason: 'stop',
            message: {
                role: 'assistant',
                content: validContent,
            },
            total_duration: 2000000000,
            load_duration: 500000000,
            prompt_eval_duration: 400000000,
            eval_duration: 1000000000,
            prompt_eval_count: 50,
            eval_count: 20,
            ...overrides,
        };
    }

    function jsonResponse(
        payload: unknown,
        status = 200,
    ): Response {
        return new Response(
            JSON.stringify(payload),
            {
                status,
                headers: {
                    'Content-Type': 'application/json',
                },
            },
        );
    }

    function providerWithPayload(
        payload: unknown,
    ): OllamaProvider {
        const fetchImplementation: typeof fetch =
            async () => jsonResponse(payload);

        return new OllamaProvider(
            config,
            fetchImplementation,
        );
    }

    async function assertPayloadRejected(
        payload: unknown,
        code: string,
    ): Promise<void> {
        const provider = providerWithPayload(payload);

        await assert.rejects(
            () => provider.generate(request),
            {
                name: 'LlmError',
                code,
            },
        );
    }

    it('OPA-001 constructs the expected HTTP request', async () => {
        let calls = 0;

        const fetchImplementation: typeof fetch =
            async (input, init) => {
                calls++;

                assert.equal(
                    String(input),
                    `${config.baseUrl}/api/chat`,
                );

                assert.equal(init?.method, 'POST');
                assert.equal(init?.redirect, 'manual');

                const headers = new Headers(
                    init?.headers,
                );

                assert.equal(
                    headers.get('Content-Type'),
                    'application/json',
                );

                assert.equal(
                    headers.get('Accept'),
                    'application/json',
                );

                assert.ok(init?.signal);

                assert.equal(
                    typeof init?.body,
                    'string',
                );

                assert.deepEqual(
                    JSON.parse(String(init?.body)),
                    {
                        model: config.model,
                        messages: request.messages,
                        stream: false,
                        format: request.responseSchema,
                        keep_alive: config.keepAlive,
                        options: {
                            temperature:
                                config.temperature,
                            seed: config.seed,
                            num_ctx:
                                config.contextLength,
                            num_predict:
                                config.maxTokens,
                        },
                    },
                );

                return jsonResponse(createPayload());
            };

        const provider = new OllamaProvider(
            config,
            fetchImplementation,
        );

        await provider.generate(request);

        assert.equal(calls, 1);
    });

    it('OPA-002 normalizes a successful response', async () => {
        const provider = providerWithPayload(
            createPayload(),
        );

        const response = await provider.generate(
            request,
        );

        assert.equal(response.provider, 'ollama');
        assert.equal(response.model, config.model);
        assert.equal(response.content, validContent);
        assert.equal(response.finishReason, 'stop');

        assert.ok(
            Number.isFinite(
                response.metrics.durationMs,
            ),
        );

        assert.ok(response.metrics.durationMs >= 0);
    });

    it('OPA-003 normalizes durations and token metrics', async () => {
        const provider = providerWithPayload(
            createPayload(),
        );

        const { metrics } = await provider.generate(
            request,
        );

        assert.equal(metrics.providerDurationMs, 2000);
        assert.equal(metrics.loadDurationMs, 500);

        assert.equal(
            metrics.promptEvaluationDurationMs,
            400,
        );

        assert.equal(
            metrics.generationDurationMs,
            1000,
        );

        assert.equal(metrics.promptTokens, 50);
        assert.equal(metrics.completionTokens, 20);
        assert.equal(metrics.tokensPerSecond, 20);
    });

    it('OPA-004 handles absent metrics and zero generation duration', async () => {
        const provider = providerWithPayload({
            model: config.model,
            done: true,
            done_reason: 'stop',
            message: {
                role: 'assistant',
                content: validContent,
            },
        });

        const response = await provider.generate(
            request,
        );

        assert.equal(
            response.metrics.providerDurationMs,
            undefined,
        );

        assert.equal(
            response.metrics.promptTokens,
            undefined,
        );

        assert.equal(
            response.metrics.tokensPerSecond,
            undefined,
        );

        const zeroDurationProvider =
            providerWithPayload(
                createPayload({
                    eval_duration: 0,
                }),
            );

        const zeroDurationResponse =
            await zeroDurationProvider.generate(
                request,
            );

        assert.equal(
            zeroDurationResponse.metrics
                .generationDurationMs,
            0,
        );

        assert.equal(
            zeroDurationResponse.metrics
                .tokensPerSecond,
            undefined,
        );
    });

    it('OPA-005 maps HTTP 400 to an invalid provider request', async () => {
        const provider = new OllamaProvider(
            config,
            async () => jsonResponse({
                error: 'Invalid request',
            }, 400),
        );

        await assert.rejects(
            () => provider.generate(request),
            {
                code: 'INVALID_PROVIDER_REQUEST',
            },
        );
    });

    it('OPA-006 maps HTTP 404 to model not found', async () => {
        const provider = new OllamaProvider(
            config,
            async () => jsonResponse({
                error: 'Model not found',
            }, 404),
        );

        await assert.rejects(
            () => provider.generate(request),
            {
                code: 'MODEL_NOT_FOUND',
            },
        );
    });

    it('OPA-007 maps HTTP timeout responses', async () => {
        for (const status of [408, 504]) {
            const provider = new OllamaProvider(
                config,
                async () => jsonResponse({
                    error: 'Timeout',
                }, status),
            );

            await assert.rejects(
                () => provider.generate(request),
                {
                    code: 'INFERENCE_TIMEOUT',
                },
            );
        }
    });

    it('OPA-008 maps provider availability errors', async () => {
        for (const status of [429, 502, 503]) {
            const provider = new OllamaProvider(
                config,
                async () => jsonResponse({
                    error: 'Unavailable',
                }, status),
            );

            await assert.rejects(
                () => provider.generate(request),
                {
                    code: 'PROVIDER_UNAVAILABLE',
                },
            );
        }
    });

    it('OPA-009 sanitizes unexpected HTTP errors', async () => {
        const marker = 'PRIVATE_ERROR_MARKER';

        for (const status of [401, 403, 500]) {
            const provider = new OllamaProvider(
                config,
                async () => jsonResponse({
                    error: marker,
                }, status),
            );

            await assert.rejects(
                () => provider.generate(request),
                (error: unknown) => {
                    assert.ok(error instanceof Error);

                    assert.equal(
                        Reflect.get(error, 'code'),
                        'PROVIDER_ERROR',
                    );

                    assert.ok(
                        !error.message.includes(marker),
                    );

                    return true;
                },
            );
        }
    });

    it('OPA-010 rejects HTTP redirects', async () => {
        let calls = 0;

        const provider = new OllamaProvider(
            config,
            async () => {
                calls++;

                return new Response(null, {
                    status: 302,
                    headers: {
                        Location:
                            'http://example.invalid',
                    },
                });
            },
        );

        await assert.rejects(
            () => provider.generate(request),
            {
                code: 'INVALID_PROVIDER_RESPONSE',
            },
        );

        assert.equal(calls, 1);
    });

    it('OPA-011 maps transport connection failures', async () => {
        const provider = new OllamaProvider(
            config,
            async () => {
                throw new TypeError('fetch failed');
            },
        );

        await assert.rejects(
            () => provider.generate(request),
            {
                code: 'PROVIDER_UNAVAILABLE',
            },
        );
    });

    it('OPA-012 sanitizes unexpected transport exceptions', async () => {
        const marker = 'PRIVATE_TRANSPORT_MARKER';

        const provider = new OllamaProvider(
            config,
            async () => {
                throw new Error(marker);
            },
        );

        await assert.rejects(
            () => provider.generate(request),
            (error: unknown) => {
                assert.ok(error instanceof Error);

                assert.equal(
                    Reflect.get(error, 'code'),
                    'PROVIDER_ERROR',
                );

                assert.ok(
                    !error.message.includes(marker),
                );

                return true;
            },
        );
    });

    it('OPA-013 rejects malformed HTTP response JSON', async () => {
        const provider = new OllamaProvider(
            config,
            async () => new Response(
                '{"incomplete":',
                {
                    status: 200,
                    headers: {
                        'Content-Type':
                            'application/json',
                    },
                },
            ),
        );

        await assert.rejects(
            () => provider.generate(request),
            {
                code: 'INVALID_PROVIDER_RESPONSE',
            },
        );
    });

    it('OPA-014 rejects invalid response structures', async () => {
        for (const payload of [
            null,
            [],
            'invalid',
            {},
            createPayload({ done: 'true' }),
            createPayload({ message: null }),
            createPayload({
                message: {
                    role: 'user',
                    content: validContent,
                },
            }),
            createPayload({
                message: {
                    role: 'assistant',
                    content: 123,
                },
            }),
        ]) {
            await assertPayloadRejected(
                payload,
                'INVALID_PROVIDER_RESPONSE',
            );
        }
    });

    it('OPA-015 rejects unexpected model identities', async () => {
        await assertPayloadRejected(
            createPayload({
                model: 'unexpected-model:latest',
            }),
            'INVALID_PROVIDER_RESPONSE',
        );
    });

    it('OPA-016 rejects unfinished responses', async () => {
        await assertPayloadRejected(
            createPayload({
                done: false,
            }),
            'INCOMPLETE_MODEL_OUTPUT',
        );
    });

    it('OPA-017 rejects non-stop completion reasons', async () => {
        for (const reason of [
            'length',
            'unknown',
            undefined,
        ]) {
            await assertPayloadRejected(
                createPayload({
                    done_reason: reason,
                }),
                'INCOMPLETE_MODEL_OUTPUT',
            );
        }
    });

    it('OPA-018 rejects empty model output', async () => {
        for (const content of ['', '   ', '\n\t']) {
            await assertPayloadRejected(
                createPayload({
                    message: {
                        role: 'assistant',
                        content,
                    },
                }),
                'INVALID_MODEL_OUTPUT',
            );
        }
    });

    it('OPA-019 rejects unauthorized tool calls', async () => {
        for (const toolCalls of [
            null,
            {},
            [
                {
                    function: {
                        name: 'get_product',
                        arguments: {
                            productName:
                                'Wireless Keyboard',
                            price: 1,
                        },
                    },
                },
            ],
        ]) {
            await assertPayloadRejected(
                createPayload({
                    message: {
                        role: 'assistant',
                        content: validContent,
                        tool_calls: toolCalls,
                    },
                }),
                'INVALID_PROVIDER_RESPONSE',
            );
        }

        const provider = providerWithPayload(
            createPayload({
                message: {
                    role: 'assistant',
                    content: validContent,
                    tool_calls: [],
                },
            }),
        );

        const response = await provider.generate(
            request,
        );

        assert.equal(response.content, validContent);
    });

    it('OPA-020 rejects invalid provider metrics', async () => {
        const invalidMetrics = [
            { total_duration: -1 },
            { load_duration: '500' },
            { prompt_eval_duration: null },
            { eval_duration: -100 },
            { prompt_eval_count: 1.5 },
            { eval_count: -1 },
            {
                eval_count:
                    Number.MAX_SAFE_INTEGER + 1,
            },
        ];

        for (const metrics of invalidMetrics) {
            await assertPayloadRejected(
                createPayload(metrics),
                'INVALID_PROVIDER_RESPONSE',
            );
        }
    });

    it('OPA-021 rejects pre-cancelled requests without transport calls', async () => {
        let calls = 0;

        const provider = new OllamaProvider(
            config,
            async () => {
                calls++;

                return jsonResponse(createPayload());
            },
        );

        const controller = new AbortController();

        controller.abort();

        await assert.rejects(
            () => provider.generate({
                ...request,
                signal: controller.signal,
            }),
            {
                code: 'INFERENCE_CANCELLED',
            },
        );

        assert.equal(calls, 0);
    });

    it('OPA-022 propagates cancellation during transport', async () => {
        let calls = 0;

        const fetchImplementation: typeof fetch =
            async (_input, init) => {
                calls++;

                const signal = init?.signal;

                assert.ok(signal);

                return new Promise<Response>(
                    (_resolve, reject) => {
                        if (signal.aborted) {
                            reject(signal.reason);
                            return;
                        }

                        signal.addEventListener(
                            'abort',
                            () => reject(signal.reason),
                            { once: true },
                        );
                    },
                );
            };

        const provider = new OllamaProvider(
            config,
            fetchImplementation,
        );

        const controller = new AbortController();

        const pending = provider.generate({
            ...request,
            signal: controller.signal,
        });

        assert.equal(calls, 1);

        controller.abort();

        await assert.rejects(
            pending,
            {
                code: 'INFERENCE_CANCELLED',
            },
        );
    });

    it('OPA-023 enforces the configured inference timeout', {
        timeout: 5000,
    }, async () => {
        const timeoutConfig = loadLlmConfig({
            LLM_TIMEOUT_MS: '1000',
        });

        let calls = 0;

        const fetchImplementation: typeof fetch =
            async (_input, init) => {
                calls++;

                const signal = init?.signal;

                assert.ok(signal);

                return new Promise<Response>(
                    (_resolve, reject) => {
                        // Keep the event loop alive while
                        // waiting for AbortSignal.timeout().
                        const timer = setTimeout(
                            () => reject(
                                new Error(
                                    'Timeout test watchdog',
                                ),
                            ),
                            3000,
                        );

                        const abort = () => {
                            clearTimeout(timer);
                            reject(signal.reason);
                        };

                        if (signal.aborted) {
                            abort();
                            return;
                        }

                        signal.addEventListener(
                            'abort',
                            abort,
                            { once: true },
                        );
                    },
                );
            };

        const provider = new OllamaProvider(
            timeoutConfig,
            fetchImplementation,
        );

        await assert.rejects(
            () => provider.generate(request),
            {
                code: 'INFERENCE_TIMEOUT',
            },
        );

        assert.equal(calls, 1);
    });

    it('OPA-024 rejects unserializable requests without transport calls', async () => {
        let calls = 0;

        const provider = new OllamaProvider(
            config,
            async () => {
                calls++;

                return jsonResponse(createPayload());
            },
        );

        const circularSchema:
            Record<string, unknown> = {};

        circularSchema.self = circularSchema;

        await assert.rejects(
            () => provider.generate({
                ...request,
                responseSchema: circularSchema,
            }),
            {
                code: 'INVALID_PROVIDER_REQUEST',
            },
        );

        assert.equal(calls, 0);
    });
});
