import { createApp } from './app.js';

import { env } from './config/env.js';

import {
    createLlmProvider,
} from './llm/llm.factory.js';

import {
    PricingIntentService,
} from './llm/pricing-intent.service.js';

import {
    PricingApplicationService,
} from './services/pricing-application.service.js';

// ============================================================
// 1. LLM provider composition
// ============================================================

const llmProvider = createLlmProvider(
    env.llm,
);

// ============================================================
// 2. Intent extraction composition
// ============================================================

const pricingIntentService =
    new PricingIntentService(
        llmProvider,
    );

// ============================================================
// 3. Application service composition
// ============================================================

const pricingApplicationService =
    new PricingApplicationService(
        pricingIntentService,
    );

// ============================================================
// 4. Express application composition
// ============================================================

const app = createApp(
    pricingApplicationService,
);

// ============================================================
// 5. HTTP server startup
// ============================================================

app.listen(env.port, env.host, () => {
    console.info(
        `AI Risk Lab API running at http://${env.host}:${env.port}`,
    );

    console.info(
        `Environment: ${env.nodeEnv}`,
    );

    console.info(
        `LLM provider: ${llmProvider.name}`,
    );

    console.info(
        `LLM model: ${llmProvider.model}`,
    );
});