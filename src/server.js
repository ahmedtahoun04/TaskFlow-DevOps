import { createApp } from './app.js';
import { logger } from './logger.js';

const SHUTDOWN_TIMEOUT_MS = 8000; // Docker kills the container after 10 seconds
const port = Number(process.env.PORT || 3000);

const server = createApp().listen(port, (err) => {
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
