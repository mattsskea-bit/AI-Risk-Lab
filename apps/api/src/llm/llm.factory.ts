
import type {
    LlmConfig,
} from './llm.config.js';

import type {
    LlmProvider,
} from './llm.provider.js';

import {
    LlmError,
} from './llm.errors.js';

import {
    OllamaProvider,
} from './providers/ollama.provider.js';

import {
    MockProvider,
} from './providers/mock.provider.js';

export function createLlmProvider(
    config: LlmConfig,
): LlmProvider {
    switch (config.provider) {
        case 'ollama':
            return new OllamaProvider(config);

        case 'mock':
            return new MockProvider();

        default:
            throw new LlmError(
                'INVALID_PROVIDER_REQUEST',
            );
    }
}
