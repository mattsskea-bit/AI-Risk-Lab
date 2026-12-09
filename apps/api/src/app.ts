import express, {
    type Express,
} from 'express';

import helmet from 'helmet';

import healthRoutes from './routes/health.routes.js';

import {
    createPricingRouter,
} from './routes/pricing.routes.js';

import type {
    PricingApplicationProcessor,
} from './controllers/pricing.controller.js';

import {
    requestContextMiddleware,
} from './middleware/request-context.middleware.js';

import {
    errorMiddleware,
} from './middleware/error.middleware.js';

// ============================================================
// 1. Express application factory
// ============================================================

export function createApp(
    applicationService: PricingApplicationProcessor,
): Express {
    const app = express();

    // ========================================================
    // 2. Application security configuration
    // ========================================================

    app.disable('x-powered-by');

    // Generate trusted correlation identifiers before
    // any middleware that could reject the request.

    app.use(requestContextMiddleware);

    app.use(helmet());

    // ========================================================
    // 3. Request body parsing
    // ========================================================

    app.use(
        express.json({
            limit: '100kb',
        }),
    );

    // ========================================================
    // 4. API route registration
    // ========================================================

    app.use(
        '/api/health',
        healthRoutes,
    );

    app.use(
        '/api/pricing',
        createPricingRouter(
            applicationService,
        ),
    );

    // ========================================================
    // 5. Unknown route handling
    // ========================================================

    app.use((_req, res) => {
        res.status(404).json({
            error: {
                code: 'NOT_FOUND',
                message:
                    'The requested resource was not found.',
            },
        });
    });

    // ========================================================
    // 6. Controlled error handling
    // ========================================================

    app.use(errorMiddleware);

    return app;
}