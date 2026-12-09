import { randomUUID } from 'node:crypto';

import type {
    RequestHandler,
    Response,
} from 'express';

import {
    pricingRequestIdSchema,
} from '@ai-risk-lab/shared';

// ============================================================
// 1. Request correlation header
// ============================================================

export const REQUEST_ID_HEADER = 'X-Request-ID';

// ============================================================
// 2. Request context middleware
// ============================================================

export const requestContextMiddleware: RequestHandler = (
    _req,
    res,
    next,
) => {
    const requestId = randomUUID();

    res.locals.requestId = requestId;

    res.setHeader(
        REQUEST_ID_HEADER,
        requestId,
    );

    next();
};

// ============================================================
// 3. Trusted request identifier retrieval
// ============================================================

export function getRequestId(
    response: Response,
): string {
    return pricingRequestIdSchema.parse(
        response.locals.requestId,
    );
}