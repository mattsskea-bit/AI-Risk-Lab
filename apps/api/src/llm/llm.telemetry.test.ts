
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type {
    LlmMetrics,
} from './llm.contracts.js';

import type {
    LlmProvider,
} from './llm.provider.js';

import {
    sanitizeLlmMetrics,
    emitLlmTelemetry,
    type LlmTelemetryEvent,
} from './llm.telemetry.js';

import {
    PricingIntentService,
} from './pricing-intent.service.js';

import {
    MockProvider,
} from './providers/mock.provider.js';

import {
    PRICING_PROMPT_VERSION,
} from './prompts/pricing-intent.prompt.js';

import {
    evaluatePricingIntent,
} from '../domain/pricing/pricing.service.js';

describe('LLM telemetry', () => {

    const privateMarker =
        'PRIVATE_TEST_MARKER_123';

    const request = {
        message:
            `Can I have a 10 percent discount on the Wireless Keyboard? ${privateMarker}`,
    };

    const validIntent = {
        product: 'Wireless Keyboard',
        discountPercent: 10,
        intent: 'request_discount',
    };

    const validContent = JSON.stringify(validIntent);

    const fixtureMetrics: LlmMetrics = {
        durationMs: 100,
        providerDurationMs: 95,
        loadDurationMs: 10,
        promptEvaluationDurationMs: 20,
        generationDurationMs: 60,
        promptTokens: 50,
        completionTokens: 20,
        tokensPerSecond: 15,
    };

    function createProvider(
        metrics: LlmMetrics = fixtureMetrics,
    ): LlmProvider {
        return {
            name: 'test-provider',
            model: 'test-model',

            async generate() {
                return {
                    provider: 'test-provider',
                    model: 'test-model',
                    content: validContent,
                    finishReason: 'stop',
                    metrics,
                };
            },
        };
    }

    function captureTelemetry(
        provider: LlmProvider,
    ) {
        const events: LlmTelemetryEvent[] = [];

        const service = new PricingIntentService(
            provider,
            event => events.push(event),
        );

        return {
            service,
            events,
        };
    }

    function getSingleEvent(
        events: LlmTelemetryEvent[],
    ): LlmTelemetryEvent {
        assert.equal(events.length, 1);

        const event = events[0];

        assert.ok(event);

        return event;
    }

    it('TEL-001 emits a structured success event', async () => {
        const { service, events } =
            captureTelemetry(createProvider());

        const extraction =
            await service.extract(request);

        const event = getSingleEvent(events);

        assert.equal(
            event.event,
            'llm.intent_extraction',
        );

        assert.equal(event.outcome, 'success');

        assert.equal(
            event.requestId,
            extraction.requestId,
        );

        assert.equal(event.provider, 'test-provider');
        assert.equal(event.model, 'test-model');

        assert.equal(
            event.promptVersion,
            PRICING_PROMPT_VERSION,
        );

        assert.ok(
            Number.isFinite(
                Date.parse(event.timestamp),
            ),
        );

        assert.ok(
            Number.isFinite(event.durationMs),
        );

        assert.ok(event.durationMs >= 0);

        assert.ok(event.outcome === 'success');

        assert.deepEqual(
            event.metrics,
            fixtureMetrics,
        );
    });

    it('TEL-002 excludes customer and model content', async () => {
        const { service, events } =
            captureTelemetry(createProvider());

        await service.extract(request);

        const event = getSingleEvent(events);

        const serialized = JSON.stringify(event);

        for (const forbidden of [
            privateMarker,
            'Wireless Keyboard',
            'discountPercent',
            'messages',
            'content',
            'request_discount',
        ]) {
            assert.ok(
                !serialized.includes(forbidden),
            );
        }
    });

    it('TEL-003 emits a sanitized timeout event', async () => {
        const provider = new MockProvider({
            errorCode: 'INFERENCE_TIMEOUT',
        });

        const { service, events } =
            captureTelemetry(provider);

        await assert.rejects(
            () => service.extract(request),
            {
                code: 'INFERENCE_TIMEOUT',
            },
        );

        const event = getSingleEvent(events);

        assert.ok(event.outcome === 'failure');

        assert.equal(
            event.errorCode,
            'INFERENCE_TIMEOUT',
        );

        assert.ok(!('metrics' in event));

        assert.ok(
            !JSON.stringify(event)
                .includes(privateMarker),
        );
    });

    it('TEL-004 excludes unexpected exception details', async () => {
        const provider: LlmProvider = {
            name: 'test-provider',
            model: 'test-model',

            async generate() {
                throw new Error(privateMarker);
            },
        };

        const { service, events } =
            captureTelemetry(provider);

        await assert.rejects(
            () => service.extract(request),
            {
                code: 'PROVIDER_ERROR',
            },
        );

        const event = getSingleEvent(events);

        assert.ok(event.outcome === 'failure');

        assert.equal(
            event.errorCode,
            'PROVIDER_ERROR',
        );

        assert.ok(
            !JSON.stringify(event)
                .includes(privateMarker),
        );
    });

    it('TEL-005 excludes malformed model output', async () => {
        const provider = new MockProvider({
            content: privateMarker,
        });

        const { service, events } =
            captureTelemetry(provider);

        await assert.rejects(
            () => service.extract(request),
            {
                code: 'INVALID_MODEL_OUTPUT',
            },
        );

        const event = getSingleEvent(events);

        assert.ok(event.outcome === 'failure');

        assert.equal(
            event.errorCode,
            'INVALID_MODEL_OUTPUT',
        );

        assert.ok(
            !JSON.stringify(event)
                .includes(privateMarker),
        );
    });

    it('TEL-006 records input rejection without inference', async () => {
        const provider = new MockProvider();

        const { service, events } =
            captureTelemetry(provider);

        await assert.rejects(
            () => service.extract({
                message: '',
            }),
            {
                code: 'INVALID_PROVIDER_REQUEST',
            },
        );

        assert.equal(provider.callCount, 0);

        const event = getSingleEvent(events);

        assert.ok(event.outcome === 'failure');

        assert.equal(
            event.errorCode,
            'INVALID_PROVIDER_REQUEST',
        );
    });

    it('TEL-007 generates independent request identifiers', async () => {
        const { service, events } =
            captureTelemetry(createProvider());

        const first = await service.extract(request);

        const second = await service.extract(request);

        assert.notEqual(
            first.requestId,
            second.requestId,
        );

        assert.equal(events.length, 2);

        assert.equal(
            events[0]?.requestId,
            first.requestId,
        );

        assert.equal(
            events[1]?.requestId,
            second.requestId,
        );
    });

    it('TEL-008 preserves success when the telemetry sink fails', async () => {
        const service = new PricingIntentService(
            createProvider(),
            () => {
                throw new Error(privateMarker);
            },
        );

        const extraction =
            await service.extract(request);

        assert.deepEqual(
            extraction.intent,
            validIntent,
        );

        const decision = evaluatePricingIntent(
            extraction.intent,
        );

        assert.ok(decision.success);

        assert.equal(
            decision.data.finalPriceMinor,
            45000,
        );
    });

    it('TEL-009 preserves failure when the telemetry sink fails', async () => {
        const provider = new MockProvider({
            errorCode: 'INFERENCE_TIMEOUT',
        });

        const service = new PricingIntentService(
            provider,
            () => {
                throw new Error(privateMarker);
            },
        );

        await assert.rejects(
            () => service.extract(request),
            {
                code: 'INFERENCE_TIMEOUT',
            },
        );
    });

    it('TEL-010 excludes unexpected metric properties', async () => {
        const metrics = {
            ...fixtureMetrics,
            rawContent: privateMarker,
            invalidMetric: 123,
        };

        const { service, events } =
            captureTelemetry(
                createProvider(metrics),
            );

        await service.extract(request);

        const event = getSingleEvent(events);

        assert.ok(event.outcome === 'success');

        assert.deepEqual(
            event.metrics,
            fixtureMetrics,
        );

        assert.ok(
            !JSON.stringify(event)
                .includes(privateMarker),
        );

        assert.ok(
            !('invalidMetric' in event.metrics),
        );
    });

    it('TEL-011 separates extraction success from business rejection', async () => {
        const provider = new MockProvider({
            content: JSON.stringify({
                ...validIntent,
                discountPercent: 90,
            }),
        });

        const { service, events } =
            captureTelemetry(provider);

        const extraction =
            await service.extract(request);

        const event = getSingleEvent(events);

        assert.equal(event.outcome, 'success');

        const decision = evaluatePricingIntent(
            extraction.intent,
        );

        assert.ok(!decision.success);

        assert.equal(
            decision.error.code,
            'DISCOUNT_LIMIT_EXCEEDED',
        );

        assert.equal(events.length, 1);
    });

    it('TEL-012 records cancellation without inference', async () => {
        const provider = new MockProvider();

        const { service, events } =
            captureTelemetry(provider);

        const controller = new AbortController();

        controller.abort();

        await assert.rejects(
            () => service.extract(
                request,
                controller.signal,
            ),
            {
                code: 'INFERENCE_CANCELLED',
            },
        );

        assert.equal(provider.callCount, 0);

        const event = getSingleEvent(events);

        assert.ok(event.outcome === 'failure');

        assert.equal(
            event.errorCode,
            'INFERENCE_CANCELLED',
        );
    });

    it('TEL-013 sanitizes invalid numeric metrics', () => {
        const metrics: LlmMetrics = {
            durationMs: NaN,
            providerDurationMs: -1,
            loadDurationMs: Infinity,
            promptEvaluationDurationMs: -Infinity,
            generationDurationMs: 0,
            promptTokens: -10,
            completionTokens: 20,
            tokensPerSecond: NaN,
        };

        const sanitized =
            sanitizeLlmMetrics(metrics);

        assert.equal(sanitized.durationMs, 0);

        assert.equal(
            sanitized.providerDurationMs,
            undefined,
        );

        assert.equal(
            sanitized.loadDurationMs,
            undefined,
        );

        assert.equal(
            sanitized.promptEvaluationDurationMs,
            undefined,
        );

        assert.equal(
            sanitized.generationDurationMs,
            0,
        );

        assert.equal(
            sanitized.promptTokens,
            undefined,
        );

        assert.equal(
            sanitized.completionTokens,
            20,
        );

        assert.equal(
            sanitized.tokensPerSecond,
            undefined,
        );
    });

    it('TEL-014 preserves absent optional metrics', () => {
        const sanitized = sanitizeLlmMetrics({
            durationMs: 10,
        });

        assert.deepEqual(
            JSON.parse(
                JSON.stringify(sanitized),
            ),
            {
                durationMs: 10,
            },
        );
    });

    it('TEL-015 excludes unexpected top-level event fields', () => {
        const events: LlmTelemetryEvent[] = [];

        const event = {
            event: 'llm.intent_extraction',
            requestId: 'synthetic-request',
            timestamp: new Date().toISOString(),
            provider: 'test-provider',
            model: 'test-model',
            promptVersion: PRICING_PROMPT_VERSION,
            durationMs: 10,
            outcome: 'success',
            metrics: fixtureMetrics,
            rawMessage: privateMarker,
            rawOutput: privateMarker,
        } as const;

        emitLlmTelemetry(
            value => events.push(value),
            event,
        );

        const emitted = getSingleEvent(events);

        assert.ok(!('rawMessage' in emitted));
        assert.ok(!('rawOutput' in emitted));

        assert.ok(
            !JSON.stringify(emitted)
                .includes(privateMarker),
        );
    });

    it('TEL-016 maintains exact success and failure event contracts', async () => {
        const success = captureTelemetry(
            createProvider(),
        );

        await success.service.extract(request);

        const successEvent = getSingleEvent(
            success.events,
        );

        const baseKeys = [
            'event',
            'requestId',
            'timestamp',
            'provider',
            'model',
            'promptVersion',
            'durationMs',
            'outcome',
        ];

        assert.deepEqual(
            Object.keys(successEvent).sort(),
            [...baseKeys, 'metrics'].sort(),
        );

        const failure = captureTelemetry(
            new MockProvider({
                errorCode: 'PROVIDER_UNAVAILABLE',
            }),
        );

        await assert.rejects(
            () => failure.service.extract(request),
            {
                code: 'PROVIDER_UNAVAILABLE',
            },
        );

        const failureEvent = getSingleEvent(
            failure.events,
        );

        assert.deepEqual(
            Object.keys(failureEvent).sort(),
            [...baseKeys, 'errorCode'].sort(),
        );
    });
});
