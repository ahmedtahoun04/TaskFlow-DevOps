import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readConfig } from '../src/config.js';

test('uses safe defaults when nothing is set', () => {
  const defaults = { port: 3000, logLevel: 'info', owner: 'unknown', faultInjection: false };
  assert.deepEqual(readConfig({}), defaults);
  // Docker Compose passes unset variables as empty strings.
  const empty = { PORT: '', LOG_LEVEL: '', APP_OWNER: '', ENABLE_FAULT_INJECTION: '' };
  assert.deepEqual(readConfig(empty), defaults);
});

test('reads every setting', () => {
  const env = { PORT: '8080', LOG_LEVEL: 'warn', APP_OWNER: 'Ada', ENABLE_FAULT_INJECTION: 'true' };
  assert.deepEqual(readConfig(env), {
    port: 8080,
    logLevel: 'warn',
    owner: 'Ada',
    faultInjection: true,
  });
});

test('rejects invalid settings with a clear message', () => {
  for (const PORT of ['abc', '0', '65536', '-1', '30.5']) {
    assert.throws(() => readConfig({ PORT }), /PORT must be a number from 1 to 65535/);
  }
  assert.throws(() => readConfig({ LOG_LEVEL: 'loud' }), /LOG_LEVEL must be one of/);
});
