
export type LlmMessageRole = 'system' | 'user';

export interface LlmMessage {
    readonly role: LlmMessageRole;
    readonly content: string;
}

export type LlmJsonSchema = Readonly<
    Record<string, unknown>
>;

export interface LlmRequest {
    readonly messages: readonly LlmMessage[];
    readonly responseSchema: LlmJsonSchema;
    readonly signal?: AbortSignal;
}

export interface LlmMetrics {
    readonly durationMs: number;
    readonly providerDurationMs?: number;
    readonly loadDurationMs?: number;
    readonly promptEvaluationDurationMs?: number;
    readonly generationDurationMs?: number;
    readonly promptTokens?: number;
    readonly completionTokens?: number;
    readonly tokensPerSecond?: number;
}

export interface LlmResponse {
    readonly provider: string;
    readonly model: string;
    readonly content: string;
    readonly finishReason: string;
    readonly metrics: LlmMetrics;
}
