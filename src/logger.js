import pino from 'pino';

// Writes one JSON object per line to stdout, where Docker can collect it.
export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { service: 'taskflow', owner: process.env.APP_OWNER || 'unknown' },
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    // Log "info" instead of pino's numeric level, so logs are easy to filter.
    level: (label) => ({ level: label }),
  },
});
