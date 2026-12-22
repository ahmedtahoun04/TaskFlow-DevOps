import express from 'express';
import packageInfo from '../package.json' with { type: 'json' };
import { errorHandler, notFoundHandler } from './errors.js';
import { logger as defaultLogger } from './logger.js';
import { createMetrics } from './metrics.js';
import { observeRequests } from './observeRequests.js';

// Builds the app without opening a port, so tests can use it directly.
export function createApp({ logger = defaultLogger } = {}) {
  const app = express();
  const metrics = createMetrics();

  app.disable('x-powered-by');

  // Order matters: observe first so every request is recorded, errors last.
  app.use(observeRequests({ logger, recordRequest: metrics.recordRequest }));
  app.use(express.json());

  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'taskflow',
      version: packageInfo.version,
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', metrics.registry.contentType);
    res.send(await metrics.registry.metrics());
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
