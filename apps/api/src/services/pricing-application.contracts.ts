import type {
    PricingResult,
} from '@ai-risk-lab/shared';

import type {
    PricingErrorCode,
} from '../domain/pricing/pricing.errors.js';

import type {
    LlmErrorCode,
} from '../llm/llm.errors.js';

// ============================================================
// 1. Application request context
// ============================================================

export interface PricingApplicationContext {
    readonly requestId: string;
    readonly signal?: AbortSignal;
}

// ============================================================
// 2. Application processing outcomes
// ============================================================

export type PricingApplicationOutcome =
    | {
        readonly kind: 'success';
        readonly requestId: string;
        readonly data: PricingResult;
    }
    | {
        readonly kind: 'invalid_request';
        readonly requestId: string;
    }
    | {
        readonly kind: 'rejected';
        readonly requestId: string;
        readonly errorCode: PricingErrorCode;
    }
    | {
        readonly kind: 'llm_failure';
        readonly requestId: string;
        readonly errorCode: LlmErrorCode;
    }
    | {
        readonly kind: 'internal_failure';
        readonly requestId: string;
    };