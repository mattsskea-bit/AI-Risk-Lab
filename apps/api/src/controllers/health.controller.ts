import type { Request, Response } from 'express';
import type { HealthResponse } from '@ai-risk-lab/shared';

export function getHealth(
  _req: Request,
  res: Response<HealthResponse>,
): void {
  const response: HealthResponse = {
    status: 'ok',
    service: 'ai-risk-lab-api',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  };

  res.status(200).json(response);
}