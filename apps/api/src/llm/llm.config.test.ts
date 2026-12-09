
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    loadLlmConfig,
} from './llm.config.js';

describe('LLM configuration', () => {

    it('CFG-001 loads safe default configuration', () => {
        const config = loadLlmConfig({});

        assert.deepEqual(config, {
            provider: 'ollama',
            baseUrl: 'http://127.0.0.1:11434',
            model: 'qwen2.5:3b',
            temperature: 0,
            seed: 42,
            contextLength: 4096,
            maxTokens: 200,
            keepAlive: '5m',
            timeoutMs: 60000,
        });
    });

    it('CFG-002 accepts valid configuration overrides', () => {
        const config = loadLlmConfig({
            OLLAMA_BASE_URL: 'http://127.0.0.1:11435/',
            OLLAMA_MODEL: 'test-model:latest',
            LLM_TEMPERATURE: '0.5',
            LLM_SEED: '123',
            LLM_CONTEXT_LENGTH: '2048',
            LLM_MAX_TOKENS: '128',
            OLLAMA_KEEP_ALIVE: '30s',
            LLM_TIMEOUT_MS: '30000',
        });

        assert.deepEqual(config, {
            provider: 'ollama',
            baseUrl: 'http://127.0.0.1:11435',
            model: 'test-model:latest',
            temperature: 0.5,
            seed: 123,
            contextLength: 2048,
            maxTokens: 128,
            keepAlive: '30s',
            timeoutMs: 30000,
        });
    });

    it('CFG-003 accepts explicit mock configuration', () => {
        const config = loadLlmConfig({
            LLM_PROVIDER: 'mock',
        });

        assert.equal(config.provider, 'mock');
    });

    it('CFG-004 rejects unsupported providers', () => {
        for (const provider of [
            'unsupported',
            'openai',
            'OLLAMA',
            '',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    LLM_PROVIDER: provider,
                }),
                /LLM_PROVIDER/,
            );
        }
    });

    it('CFG-005 rejects unauthorized provider origins', () => {
        for (const baseUrl of [
            'http://example.com:11434',
            'http://192.168.1.10:11434',
            'http://0.0.0.0:11434',
            'http://localhost:11434',
            'https://127.0.0.1:11434',
            'http://user:password@127.0.0.1:11434',
            'http://127.0.0.1:11434/api',
            'http://127.0.0.1:11434/?key=value',
            'http://127.0.0.1:11434/#fragment',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    OLLAMA_BASE_URL: baseUrl,
                }),
                /OLLAMA_BASE_URL/,
            );
        }
    });

    it('CFG-006 rejects malformed provider URLs', () => {
        for (const baseUrl of [
            'not-a-url',
            '127.0.0.1:11434',
            '',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    OLLAMA_BASE_URL: baseUrl,
                }),
                /OLLAMA_BASE_URL/,
            );
        }
    });

    it('CFG-007 rejects empty model identifiers', () => {
        for (const model of ['', '   ']) {
            assert.throws(
                () => loadLlmConfig({
                    OLLAMA_MODEL: model,
                }),
                /OLLAMA_MODEL/,
            );
        }
    });

    it('CFG-008 enforces temperature boundaries', () => {
        for (const temperature of [
            '-0.1',
            '1.1',
            'NaN',
            'Infinity',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    LLM_TEMPERATURE: temperature,
                }),
                /LLM_TEMPERATURE/,
            );
        }

        for (const temperature of [0, 1]) {
            assert.equal(
                loadLlmConfig({
                    LLM_TEMPERATURE: String(temperature),
                }).temperature,
                temperature,
            );
        }
    });

    it('CFG-009 enforces seed boundaries', () => {
        for (const seed of [
            '-1',
            '1.5',
            '2147483648',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    LLM_SEED: seed,
                }),
                /LLM_SEED/,
            );
        }

        for (const seed of [0, 2147483647]) {
            assert.equal(
                loadLlmConfig({
                    LLM_SEED: String(seed),
                }).seed,
                seed,
            );
        }
    });

    it('CFG-010 enforces context length boundaries', () => {
        for (const contextLength of [
            '1023',
            '8193',
            '2048.5',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    LLM_CONTEXT_LENGTH: contextLength,
                }),
                /LLM_CONTEXT_LENGTH/,
            );
        }

        for (const contextLength of [1024, 8192]) {
            assert.equal(
                loadLlmConfig({
                    LLM_CONTEXT_LENGTH:
                        String(contextLength),
                }).contextLength,
                contextLength,
            );
        }
    });

    it('CFG-011 enforces output token boundaries', () => {
        for (const maxTokens of [
            '0',
            '1025',
            '100.5',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    LLM_MAX_TOKENS: maxTokens,
                }),
                /LLM_MAX_TOKENS/,
            );
        }

        for (const maxTokens of [1, 1024]) {
            assert.equal(
                loadLlmConfig({
                    LLM_MAX_TOKENS: String(maxTokens),
                }).maxTokens,
                maxTokens,
            );
        }
    });

    it('CFG-012 enforces inference timeout boundaries', () => {
        for (const timeoutMs of [
            '0',
            '999',
            '120001',
            '1000.5',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    LLM_TIMEOUT_MS: timeoutMs,
                }),
                /LLM_TIMEOUT_MS/,
            );
        }

        for (const timeoutMs of [1000, 120000]) {
            assert.equal(
                loadLlmConfig({
                    LLM_TIMEOUT_MS: String(timeoutMs),
                }).timeoutMs,
                timeoutMs,
            );
        }
    });

    it('CFG-013 enforces bounded keep-alive configuration', () => {
        for (const keepAlive of [
            '-1',
            'forever',
            '100m',
            '1h',
            '0m',
            '1.5m',
        ]) {
            assert.throws(
                () => loadLlmConfig({
                    OLLAMA_KEEP_ALIVE: keepAlive,
                }),
                /OLLAMA_KEEP_ALIVE/,
            );
        }

        for (const keepAlive of [
            '0',
            '1s',
            '99s',
            '1m',
            '99m',
        ]) {
            assert.equal(
                loadLlmConfig({
                    OLLAMA_KEEP_ALIVE: keepAlive,
                }).keepAlive,
                keepAlive,
            );
        }
    });

    it('CFG-014 rejects nonnumeric configuration values', () => {
        for (const key of [
            'LLM_TEMPERATURE',
            'LLM_SEED',
            'LLM_CONTEXT_LENGTH',
            'LLM_MAX_TOKENS',
            'LLM_TIMEOUT_MS',
        ]) {
            for (const value of [
                'invalid',
                'NaN',
                'Infinity',
                '',
                '   ',
            ]) {
                assert.throws(
                    () => loadLlmConfig({
                        [key]: value,
                    }),
                    new RegExp(key),
                );
            }
        }
    });

    it('CFG-015 prevents runtime configuration mutation', () => {
        const config = loadLlmConfig({});

        assert.ok(Object.isFrozen(config));

        assert.equal(
            Reflect.set(config, 'timeoutMs', 1),
            false,
        );

        assert.equal(config.timeoutMs, 60000);
    });

    it('CFG-016 isolates independent configurations', () => {
        const environment: NodeJS.ProcessEnv = {
            LLM_PROVIDER: 'mock',
            LLM_TIMEOUT_MS: '10000',
        };

        const first = loadLlmConfig(environment);

        environment.LLM_TIMEOUT_MS = '20000';

        const second = loadLlmConfig(environment);
        const defaults = loadLlmConfig({});

        assert.equal(first.timeoutMs, 10000);
        assert.equal(second.timeoutMs, 20000);
        assert.equal(defaults.timeoutMs, 60000);
        assert.equal(defaults.provider, 'ollama');

        assert.notStrictEqual(first, second);
    });
});
