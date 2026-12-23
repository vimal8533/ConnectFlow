import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  const dbStatus = getDatabaseStatus();
  const isHealthy = dbStatus === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    database: dbStatus,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});
