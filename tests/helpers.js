import pino from 'pino';
import { createApp } from '../src/app.js';

// Creates a fresh app and collects its log lines instead of printing them.
export function createTestApp(options = {}) {
  const logs = [];
  const logger = pino(
    { level: 'debug', formatters: { level: (label) => ({ level: label }) } },
    { write: (line) => logs.push(JSON.parse(line)) },
  );
  return { app: createApp({ logger, ...options }), logs };
}
