import type { Request, Response } from 'express';

export function getHealth(
  _req: Request,
  res: Response
): void {
  res.status(200).json({
    status: 'ok',
    service: 'ai-risk-lab-api',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
}
