
import { loadLlmConfig } from '../llm/llm.config.js';

const port = Number(process.env.PORT ?? '3001');

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port number.');
}

export const env = {
    port,
    host: process.env.HOST ?? '127.0.0.1',
    nodeEnv: process.env.NODE_ENV ?? 'development',
    llm: loadLlmConfig(),
} as const;
