import type {
    RequestHandler,
} from 'express';

import type {
    PricingApplicationService,
} from '../services/pricing-application.service.js';

import {
    getRequestId,
} from '../middleware/request-context.middleware.js';

import {
    mapPricingApplicationOutcome,
} from './pricing-http.mapper.js';

// ============================================================
// 1. Controller dependency contract
// ============================================================

export type PricingApplicationProcessor = Pick<
    PricingApplicationService,
    'process'
>;

// ============================================================
// 2. Pricing controller factory
// ============================================================

export function createPricingController(
    applicationService: PricingApplicationProcessor,
): RequestHandler {
    return async (req, res, next) => {
        const abortController = new AbortController();

        // ====================================================
        // 3. HTTP lifecycle cancellation
        // ====================================================

        const handleResponseClose = (): void => {
            if (!res.writableFinished) {
                abortController.abort();
            }
        };

        res.once(
            'close',
            handleResponseClose,
        );

        try {
            // Prevent storage of pricing responses by caches.

            res.setHeader(
                'Cache-Control',
                'no-store',
            );

            // Handle connections that closed before
            // application processing began.

            if (res.destroyed || req.socket.destroyed) {
                abortController.abort();
                return;
            }

            // =================================================
            // 4. Trusted application request context
            // =================================================

            const requestId = getRequestId(res);

            // =================================================
            // 5. Application orchestration
            // =================================================

            const outcome =
                await applicationService.process(
                    req.body,
                    {
                        requestId,
                        signal: abortController.signal,
                    },
                );

            // =================================================
            // 6. Suppress responses after disconnection
            // =================================================

            if (
                abortController.signal.aborted ||
                res.destroyed ||
                req.socket.destroyed ||
                res.writableEnded
            ) {
                return;
            }

            // =================================================
            // 7. Controlled HTTP response mapping
            // =================================================

            const response =
                mapPricingApplicationOutcome(
                    outcome,
                );

            res.status(response.status).json(
                response.body,
            );
        } catch (error) {
            // Do not attempt error delivery to a
            // disconnected HTTP client.

            if (
                abortController.signal.aborted ||
                res.destroyed ||
                req.socket.destroyed
            ) {
                return;
            }

            // Delegate unexpected failures to the
            // controlled Express error middleware.

            next(error);
        } finally {
            // =================================================
            // 8. Request lifecycle cleanup
            // =================================================

            res.off(
                'close',
                handleResponseClose,
            );
        }
    };
}