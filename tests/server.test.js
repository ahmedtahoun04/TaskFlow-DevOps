import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { createInterface } from 'node:readline';
import { test } from 'node:test';

// Starts the real server as its own process, the way Docker does.
function startServer(t, env) {
  const child = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, ...env } });
  t.after(() => child.kill());
  return { child, exited: once(child, 'exit'), lines: createInterface({ input: child.stdout }) };
}

async function findFreePort() {
  const server = createServer().listen(0);
  await once(server, 'listening');
  const { port } = server.address();
  server.close();
  await once(server, 'close');
  return port;
}

test('the server uses its settings and stops cleanly', { timeout: 15_000 }, async (t) => {
  const port = await findFreePort();
  const { child, exited, lines } = startServer(t, {
    PORT: String(port),
    LOG_LEVEL: 'info',
    APP_OWNER: 'Ada',
    ENABLE_FAULT_INJECTION: 'true',
  });

  const [line] = await once(lines, 'line');
  const log = JSON.parse(line);
  assert.equal(log.msg, 'server started');
  assert.equal(log.port, port);
  assert.equal(log.owner, 'Ada');

  const res = await fetch(`http://localhost:${port}/api/tasks`, { headers: { 'X-Simulate': 'error' } });
  assert.equal(res.status, 500);

  child.kill('SIGTERM');
  const [code] = await exited;
  // Windows has no SIGTERM and always kills the process immediately.
  if (process.platform !== 'win32') assert.equal(code, 0);
});

test('the server refuses to start with an invalid setting', { timeout: 15_000 }, async (t) => {
  const { exited, lines } = startServer(t, { PORT: 'abc' });
  const [[line], [code]] = await Promise.all([once(lines, 'line'), exited]);

  assert.equal(code, 1);
  assert.equal(JSON.parse(line).level, 'error');
  assert.match(JSON.parse(line).msg, /invalid configuration: PORT must be/);
});
