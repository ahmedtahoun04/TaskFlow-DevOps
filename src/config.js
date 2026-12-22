const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'];

// Reads the settings and fails early with a clear message if one is wrong.
export function readConfig(env) {
  const port = env.PORT || '3000';
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error(`PORT must be a number from 1 to 65535, got "${port}"`);
  }

  const logLevel = env.LOG_LEVEL || 'info';
  if (!LOG_LEVELS.includes(logLevel)) {
    throw new Error(`LOG_LEVEL must be one of ${LOG_LEVELS.join(', ')}, got "${logLevel}"`);
  }

  return {
    port: Number(port),
    logLevel,
    owner: env.APP_OWNER || 'unknown',
    faultInjection: env.ENABLE_FAULT_INJECTION === 'true',
  };
}
