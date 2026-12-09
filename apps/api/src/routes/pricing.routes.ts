import { Router } from 'express';

import {
    createPricingController,
    type PricingApplicationProcessor,
} from '../controllers/pricing.controller.js';

// ============================================================
// 1. Pricing router factory
// ============================================================

export function createPricingRouter(
    applicationService: PricingApplicationProcessor,
): Router {
    const router = Router();

    // ========================================================
    // 2. Pricing response cache policy
    // ========================================================

    router.use((_req, res, next) => {
        res.setHeader(
            'Cache-Control',
            'no-store',
        );

        next();
    });

    // ========================================================
    // 3. Pricing endpoint
    // ========================================================

    router.post(
        '/',
        createPricingController(
            applicationService,
        ),
    );

    return router;
}