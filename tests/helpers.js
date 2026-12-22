import { createApp } from '../src/app.js';
import { createLogger } from '../src/logger.js';

// Creates a fresh app and collects its log lines instead of printing them.
export function createTestApp({ faultInjection } = {}) {
  const logs = [];
  const logger = createLogger(
    { logLevel: 'debug', owner: 'Test Owner' },
    { write: (line) => logs.push(JSON.parse(line)) },
  );
  return { app: createApp({ logger, faultInjection }), logs };
}
