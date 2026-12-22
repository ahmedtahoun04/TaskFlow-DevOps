import { setTimeout as delay } from 'node:timers/promises';
import { Router } from 'express';

const SLOW_MS = 1500;

// Demo only: lets us produce real errors and slow requests for the dashboards.
// Registered only when ENABLE_FAULT_INJECTION is true.
export function createSimulateRouter() {
  const router = Router();

  async function simulate(req, res, next) {
    const mode = req.get('X-Simulate');
    if (mode === 'error') throw new Error('Simulated failure');
    if (mode === 'slow') await delay(SLOW_MS);
    next();
  }

  // Same paths as the task routes, so metrics carry the correct route label.
  router.all('/api/tasks', simulate);
  router.all('/api/tasks/:id', simulate);
  return router;
}
