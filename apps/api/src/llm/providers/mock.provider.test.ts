
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type {
    LlmRequest,
} from '../llm.contracts.js';

import {
    MockProvider,
} from './mock.provider.js';

describe('Mock LLM provider', () => {

    const request: LlmRequest = {
        messages: [
            {
                role: 'user',
                content: 'Synthetic test request',
            },
        ],
        responseSchema: {
            type: 'object',
        },
    };

    const validIntent = {
        product: 'Wireless Keyboard',
        discountPercent: 10,
        intent: 'request_discount',
    };

    const validContent = JSON.stringify(validIntent);

    it('MOCK-001 returns a safe default response', async () => {
        const provider = new MockProvider();

        const response = await provider.generate(request);

        assert.equal(response.provider, 'mock');

        assert.equal(
            response.model,
            'mock-pricing-intent-v1',
        );

        assert.equal(response.finishReason, 'stop');

        assert.deepEqual(
            JSON.parse(response.content),
            {
                product: null,
                discountPercent: null,
                intent: 'unknown',
            },
        );

        assert.equal(provider.callCount, 1);
    });

    it('MOCK-002 returns configurable response content', async () => {
        const provider = new MockProvider({
            content: validContent,
        });

        const response = await provider.generate(request);

        assert.equal(response.content, validContent);
        assert.equal(provider.callCount, 1);
    });

    it('MOCK-003 produces repeatable response content', async () => {
        const provider = new MockProvider({
            content: validContent,
        });

        for (let i = 0; i < 10; i++) {
            const response =
                await provider.generate(request);

            assert.equal(
                response.content,
                validContent,
            );
        }

        assert.equal(provider.callCount, 10);
    });

    it('MOCK-004 simulates a controlled timeout error', async () => {
        const provider = new MockProvider({
            errorCode: 'INFERENCE_TIMEOUT',
        });

        await assert.rejects(
            () => provider.generate(request),
            {
                name: 'LlmError',
                code: 'INFERENCE_TIMEOUT',
            },
        );

        assert.equal(provider.callCount, 1);
    });

    it('MOCK-005 simulates provider unavailability', async () => {
        const provider = new MockProvider({
            errorCode: 'PROVIDER_UNAVAILABLE',
        });

        await assert.rejects(
            () => provider.generate(request),
            {
                name: 'LlmError',
                code: 'PROVIDER_UNAVAILABLE',
            },
        );

        assert.equal(provider.callCount, 1);
    });

    it('MOCK-006 rejects pre-cancelled requests', async () => {
        const provider = new MockProvider();

        const controller = new AbortController();

        controller.abort();

        await assert.rejects(
            () => provider.generate({
                ...request,
                signal: controller.signal,
            }),
            {
                name: 'LlmError',
                code: 'INFERENCE_CANCELLED',
            },
        );

        assert.equal(provider.callCount, 0);
    });

    it('MOCK-007 supports cancellation during simulated latency', async () => {
        const provider = new MockProvider({
            delayMs: 2000,
        });

        const controller = new AbortController();

        const pending = provider.generate({
            ...request,
            signal: controller.signal,
        });

        assert.equal(provider.callCount, 1);

        controller.abort();

        await assert.rejects(
            pending,
            {
                name: 'LlmError',
                code: 'INFERENCE_CANCELLED',
            },
        );

        assert.equal(provider.callCount, 1);
    });

    it('MOCK-008 rejects invalid latency configurations', () => {
        for (const delayMs of [
            -1,
            1.5,
            Infinity,
            -Infinity,
            NaN,
            120001,
        ]) {
            assert.throws(
                () => new MockProvider({
                    delayMs,
                }),
                {
                    name: 'LlmError',
                    code: 'INVALID_PROVIDER_REQUEST',
                },
            );
        }

        for (const delayMs of [0, 1, 120000]) {
            assert.doesNotThrow(
                () => new MockProvider({
                    delayMs,
                }),
            );
        }
    });

    it('MOCK-009 does not fabricate inference metrics', async () => {
        const provider = new MockProvider();

        const response = await provider.generate(request);

        assert.ok(
            Number.isFinite(
                response.metrics.durationMs,
            ),
        );

        assert.ok(response.metrics.durationMs >= 0);

        assert.deepEqual(
            Object.keys(response.metrics),
            ['durationMs'],
        );
    });

    it('MOCK-017 isolates configuration from external mutation', async () => {
        const options = {
            content: validContent,
            finishReason: 'stop',
            delayMs: 0,
        };

        const provider = new MockProvider(options);

        options.content = 'Modified content';
        options.finishReason = 'length';

        const response = await provider.generate(request);

        assert.equal(response.content, validContent);
        assert.equal(response.finishReason, 'stop');
    });

    it('MOCK-018 completes requests with simulated latency', async () => {
        const provider = new MockProvider({
            content: validContent,
            delayMs: 20,
        });

        const response = await provider.generate(request);

        assert.equal(response.content, validContent);
        assert.equal(response.finishReason, 'stop');
        assert.equal(provider.callCount, 1);

        assert.ok(
            Number.isFinite(
                response.metrics.durationMs,
            ),
        );

        assert.ok(response.metrics.durationMs > 0);
    });

    it('MOCK-019 maintains independent invocation counters', async () => {
        const first = new MockProvider({
            content: validContent,
        });

        const second = new MockProvider();

        await first.generate(request);
        await first.generate(request);

        assert.equal(first.callCount, 2);
        assert.equal(second.callCount, 0);

        await second.generate(request);

        assert.equal(first.callCount, 2);
        assert.equal(second.callCount, 1);
    });
});
