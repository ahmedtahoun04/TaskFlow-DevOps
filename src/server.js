import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createLogger } from './logger.js';

const SHUTDOWN_TIMEOUT_MS = 8000; // Docker kills the container after 10 seconds

function loadConfig() {
  try {
    return readConfig(process.env);
  } catch (err) {
    createLogger().error(`invalid configuration: ${err.message}`);
    process.exit(1);
  }
}

const config = loadConfig();
const { port, faultInjection } = config;
const logger = createLogger(config);

const server = createApp({ logger, faultInjection }).listen(port, (err) => {
  if (err) {
    logger.error({ err, port }, 'server failed to start');
    process.exit(1);
  }
  logger.info({ port }, 'server started');
});

function shutdown(signal) {
  logger.info({ signal }, 'server stopping');
  // Stop accepting connections and let current requests finish.
  server.close(() => {
    logger.info('server stopped');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
}

process.once('SIGTERM', () => shutdown('SIGTERM')); // docker stop
process.once('SIGINT', () => shutdown('SIGINT')); // Ctrl+C
