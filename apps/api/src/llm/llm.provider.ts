
import type {
    LlmRequest,
    LlmResponse,
} from './llm.contracts.js';

export interface LlmProvider {
    readonly name: string;
    readonly model: string;

    generate(request: LlmRequest): Promise<LlmResponse>;
}
