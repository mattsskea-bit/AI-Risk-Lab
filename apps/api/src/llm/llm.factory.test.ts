
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    loadLlmConfig,
    type LlmConfig,
} from './llm.config.js';

import {
    createLlmProvider,
} from './llm.factory.js';

import {
    OllamaProvider,
} from './providers/ollama.provider.js';

import {
    MockProvider,
} from './providers/mock.provider.js';

describe('LLM provider factory', () => {

    it('FAC-001 selects Ollama by default', () => {
        const config = loadLlmConfig({});

        const provider = createLlmProvider(config);

        assert.ok(provider instanceof OllamaProvider);
        assert.equal(provider.name, 'ollama');
        assert.equal(provider.model, 'qwen2.5:3b');
    });

    it('FAC-002 selects mock only when explicitly configured', () => {
        const config = loadLlmConfig({
            LLM_PROVIDER: 'mock',
        });

        const provider = createLlmProvider(config);

        assert.ok(provider instanceof MockProvider);
        assert.equal(provider.name, 'mock');

        assert.equal(
            provider.model,
            'mock-pricing-intent-v1',
        );
    });

    it('FAC-003 rejects unsupported runtime provider values', () => {
        const invalidConfig = {
            ...loadLlmConfig({}),
            provider: 'unsupported',
        } as unknown as LlmConfig;

        assert.throws(
            () => createLlmProvider(invalidConfig),
            {
                name: 'LlmError',
                code: 'INVALID_PROVIDER_REQUEST',
            },
        );
    });

    it('FAC-004 creates independent provider instances', () => {
        const config = loadLlmConfig({
            LLM_PROVIDER: 'mock',
        });

        const first = createLlmProvider(config);
        const second = createLlmProvider(config);

        assert.ok(first instanceof MockProvider);
        assert.ok(second instanceof MockProvider);

        assert.notStrictEqual(first, second);

        assert.equal(first.callCount, 0);
        assert.equal(second.callCount, 0);
    });
});
