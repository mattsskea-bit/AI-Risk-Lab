import {
    healthResponseSchema,
    type HealthResponse,
} from '@ai-risk-lab/shared';

import { getJson } from './http.client';

export function getHealth(
    signal?: AbortSignal,
): Promise<HealthResponse> {
    return getJson('/api/health', healthResponseSchema, {
        signal,
        timeoutMs: 5000,
    });
}