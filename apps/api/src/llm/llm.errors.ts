
export const LLM_ERROR_MESSAGES = Object.freeze({
    PROVIDER_UNAVAILABLE:
        'The language model provider is unavailable.',

    MODEL_NOT_FOUND:
        'The configured language model is unavailable.',

    INFERENCE_TIMEOUT:
        'The language model request timed out.',

    INFERENCE_CANCELLED:
        'The language model request was cancelled.',

    INVALID_PROVIDER_REQUEST:
        'The language model request was invalid.',

    INVALID_PROVIDER_RESPONSE:
        'The language model provider returned an invalid response.',

    INVALID_MODEL_OUTPUT:
        'The language model returned invalid output.',

    INCOMPLETE_MODEL_OUTPUT:
        'The language model did not complete its response.',

    PROVIDER_ERROR:
        'The language model provider encountered an error.',
});

export type LlmErrorCode =
    keyof typeof LLM_ERROR_MESSAGES;

export class LlmError extends Error {
    public readonly code: LlmErrorCode;

    constructor(code: LlmErrorCode) {
        super(LLM_ERROR_MESSAGES[code]);

        this.name = 'LlmError';
        this.code = code;
    }
}
