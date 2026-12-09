import { randomUUID } from 'node:crypto';

import type {
    ErrorRequestHandler,
    Response,
} from 'express';

import {
    getRequestId,
    REQUEST_ID_HEADER,
} from './request-context.middleware.js';

import {
    mapPricingTransportError,
    type PricingTransportErrorCode,
} from '../controllers/pricing-http.mapper.js';

// ============================================================
// 1. Safe error type extraction
// ============================================================

function getErrorType(
    error: unknown,
): string | undefined {
    if (
        typeof error !== 'object' ||
        error === null ||
        !('type' in error)
    ) {
        return undefined;
    }

    return typeof error.type === 'string'
        ? error.type
        : undefined;
}

// ============================================================
// 2. Controlled transport error classification
// ============================================================

function classifyTransportError(
    error: unknown,
): PricingTransportErrorCode {
    switch (getErrorType(error)) {
        case 'entity.parse.failed':
        case 'request.size.invalid':
        case 'request.aborted':
        case 'encoding.unsupported':
        case 'charset.unsupported':
            return 'INVALID_REQUEST';

        case 'entity.too.large':
            return 'REQUEST_TOO_LARGE';

        default:
            return 'INTERNAL_ERROR';
    }
}

// ============================================================
// 3. Error response correlation
// ============================================================

function resolveErrorRequestId(
    response: Response,
): string {
    try {
        return getRequestId(response);
    } catch {
        // Defensive fallback when request context
        // initialization failed or was unavailable.

        const requestId = randomUUID();

        response.locals.requestId = requestId;

        response.setHeader(
            REQUEST_ID_HEADER,
            requestId,
        );

        return requestId;
    }
}

// ============================================================
// 4. Controlled Express error middleware
// ============================================================

export const errorMiddleware: ErrorRequestHandler = (
    error: unknown,
    req,
    res,
    next,
) => {
    // Do not attempt delivery to a closed connection.

    if (
        res.destroyed ||
        req.socket.destroyed ||
        res.writableEnded
    ) {
        return;
    }

    // Delegate partially transmitted responses to
    // Express's default connection error handling.

    if (res.headersSent) {
        next(error);
        return;
    }

    // Prevent caching of controlled error responses.

    res.setHeader(
        'Cache-Control',
        'no-store',
    );

    // Resolve a trusted correlation identifier.

    const requestId =
        resolveErrorRequestId(res);

    // Classify without exposing raw exception details.

    const errorCode =
        classifyTransportError(error);

    // Construct an independently validated response.

    const response =
        mapPricingTransportError(
            requestId,
            errorCode,
        );

    res.status(response.status).json(
        response.body,
    );
};