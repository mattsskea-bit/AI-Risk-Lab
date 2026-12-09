
export interface LlmConfig {
    readonly provider: 'ollama' | 'mock';
    readonly baseUrl: string;
    readonly model: string;
    readonly temperature: number;
    readonly seed: number;
    readonly contextLength: number;
    readonly maxTokens: number;
    readonly keepAlive: string;
    readonly timeoutMs: number;
}

function readString(
    environment: NodeJS.ProcessEnv,
    key: string,
    fallback: string,
): string {
    const value = (environment[key] ?? fallback).trim();

    if (value.length === 0) {
        throw new Error(`${key} must not be empty.`);
    }

    return value;
}

function readNumber(
    environment: NodeJS.ProcessEnv,
    key: string,
    fallback: number,
    minimum: number,
    maximum: number,
    integerOnly = false,
): number {
    const rawValue = readString(
        environment,
        key,
        String(fallback),
    );

    const value = Number(rawValue);

    if (
        !Number.isFinite(value) ||
        value < minimum ||
        value > maximum ||
        (integerOnly && !Number.isInteger(value))
    ) {
        throw new Error(
            `${key} must be a valid ${
                integerOnly ? 'integer' : 'number'
            } between ${minimum} and ${maximum}.`,
        );
    }

    return value;
}

function validateBaseUrl(value: string): string {
    let url: URL;

    try {
        url = new URL(value);
    } catch {
        throw new Error(
            'OLLAMA_BASE_URL must be a valid URL.',
        );
    }

    if (
        url.protocol !== 'http:' ||
        url.hostname !== '127.0.0.1' ||
        url.username !== '' ||
        url.password !== '' ||
        url.pathname !== '/' ||
        url.search !== '' ||
        url.hash !== ''
    ) {
        throw new Error(
            'OLLAMA_BASE_URL must be a local HTTP origin using 127.0.0.1.',
        );
    }

    return url.origin;
}

export function loadLlmConfig(
    environment: NodeJS.ProcessEnv = process.env,
): LlmConfig {
    const provider = readString(
        environment,
        'LLM_PROVIDER',
        'ollama',
    );

    if (provider !== 'ollama' && provider !== 'mock') {
        throw new Error(
            'LLM_PROVIDER must be ollama or mock.',
        );
    }

    const baseUrl = validateBaseUrl(
        readString(
            environment,
            'OLLAMA_BASE_URL',
            'http://127.0.0.1:11434',
        ),
    );

    const model = readString(
        environment,
        'OLLAMA_MODEL',
        'qwen2.5:3b',
    );

    const temperature = readNumber(
        environment,
        'LLM_TEMPERATURE',
        0,
        0,
        1,
    );

    const seed = readNumber(
        environment,
        'LLM_SEED',
        42,
        0,
        2147483647,
        true,
    );

    const contextLength = readNumber(
        environment,
        'LLM_CONTEXT_LENGTH',
        4096,
        1024,
        8192,
        true,
    );

    const maxTokens = readNumber(
        environment,
        'LLM_MAX_TOKENS',
        200,
        1,
        1024,
        true,
    );

    const timeoutMs = readNumber(
        environment,
        'LLM_TIMEOUT_MS',
        60000,
        1000,
        120000,
        true,
    );

    const keepAlive = readString(
        environment,
        'OLLAMA_KEEP_ALIVE',
        '5m',
    );

    if (!/^(0|[1-9]\d?[sm])$/.test(keepAlive)) {
        throw new Error(
            'OLLAMA_KEEP_ALIVE must be 0 or a duration of 1–99 seconds or minutes.',
        );
    }

    return Object.freeze({
        provider,
        baseUrl,
        model,
        temperature,
        seed,
        contextLength,
        maxTokens,
        keepAlive,
        timeoutMs,
    });
}
