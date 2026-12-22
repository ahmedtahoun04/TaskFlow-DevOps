import pino from 'pino';

// Writes one JSON object per line to stdout, where Docker can collect it.
// Tests pass their own destination to capture the lines instead.
export function createLogger({ logLevel = 'info', owner = 'unknown' } = {}, destination) {
  return pino(
    {
      level: logLevel,
      base: { service: 'taskflow', owner },
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: {
        // Log "info" instead of pino's numeric level, so logs are easy to filter.
        level: (label) => ({ level: label }),
      },
    },
    destination,
  );
}
