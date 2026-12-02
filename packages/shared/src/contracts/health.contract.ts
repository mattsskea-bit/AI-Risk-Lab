import { z } from 'zod';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('ai-risk-lab-api'),
  timestamp: z.iso.datetime(),
  uptime: z.number().finite().nonnegative(),
});

export type HealthResponse = z.infer<
  typeof healthResponseSchema
>;