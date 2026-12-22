import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import request from 'supertest';
import { createTestApp } from './helpers.js';

test('GET /health reports the application status', async () => {
  const { app } = createTestApp();
  const res = await request(app).get('/health').expect(200);

  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.service, 'taskflow');
  assert.equal(typeof res.body.version, 'string');
  assert.equal(typeof res.body.uptimeSeconds, 'number');
});

test('GET /metrics counts and times requests', async () => {
  const { app } = createTestApp();
  await request(app).get('/health');
  const res = await request(app).get('/metrics').expect(200);

  assert.match(res.headers['content-type'], /^text\/plain/);
  const labels = '{method="GET",route="/health",status_code="200"}';
  assert.ok(res.text.includes(`http_requests_total${labels} 1`));
  assert.ok(res.text.includes(`http_request_duration_seconds_count${labels} 1`));
});

test('unknown routes return a JSON 404 and log a warning', async () => {
  const { app, logs } = createTestApp();
  const res = await request(app).get('/nope?secret=1').expect(404);

  assert.equal(res.body.error.code, 'NOT_FOUND');
  assert.equal(logs.length, 1);
  assert.equal(logs[0].level, 'warn');
  assert.equal(logs[0].path, '/nope');
  assert.equal(logs[0].route, 'unmatched');
  assert.equal(logs[0].statusCode, 404);
  assert.equal(logs[0].requestId, res.body.error.requestId);
  assert.equal(res.headers['x-request-id'], logs[0].requestId);
});

test('health checks are logged at debug level', async () => {
  const { app, logs } = createTestApp();
  await request(app).get('/health');
  assert.equal(logs[0].level, 'debug');
});

test('normal requests are logged at info level with the agreed fields', async () => {
  const { app, logs } = createTestApp();
  await request(app).get('/api/tasks').expect(200);

  const { time, requestId, durationMs, ...rest } = logs[0];
  assert.ok(!Number.isNaN(Date.parse(time)));
  assert.equal(typeof requestId, 'string');
  assert.equal(typeof durationMs, 'number');
  assert.deepEqual(rest, {
    level: 'info',
    service: 'taskflow',
    owner: 'Test Owner',
    method: 'GET',
    path: '/api/tasks',
    route: '/api/tasks',
    statusCode: 200,
    msg: 'request completed',
  });
});

test('task metrics use the route pattern and count tasks by status', async () => {
  const { app } = createTestApp();
  const { body } = await request(app).post('/api/tasks').send({ title: 'One' });
  await request(app).get(`/api/tasks/${body.data.id}`);
  const { text } = await request(app).get('/metrics');

  assert.ok(text.includes('http_requests_total{method="GET",route="/api/tasks/:id",status_code="200"} 1'));
  assert.ok(!text.includes(body.data.id));
  assert.ok(text.includes('taskflow_tasks{status="todo"} 1'));
  assert.ok(text.includes('taskflow_tasks{status="done"} 0'));
});

test('a simulated error is logged in full but hidden from the client', async () => {
  const { app, logs } = createTestApp({ faultInjection: true });
  const res = await request(app).get('/api/tasks/1').set('X-Simulate', 'error').expect(500);

  assert.equal(res.body.error.code, 'INTERNAL_ERROR');
  assert.ok(!res.text.includes('Simulated failure'));
  assert.equal(logs[0].level, 'error');
  assert.equal(logs[0].route, '/api/tasks/:id');
  assert.equal(logs[0].err.message, 'Simulated failure');
});

test('a simulated slow request is delayed and still succeeds', async () => {
  const { app, logs } = createTestApp({ faultInjection: true });
  await request(app).get('/api/tasks').set('X-Simulate', 'slow').expect(200);
  assert.ok(logs[0].durationMs >= 1400);

  // Prometheus durations are in seconds, so about 1.5 and not 1500.
  const { text } = await request(app).get('/metrics');
  const seconds = Number(text.match(/^http_request_duration_seconds_sum\{.*\/api\/tasks.*\} (.+)$/m)[1]);
  assert.ok(seconds >= 1.4 && seconds < 10);
});

test('the X-Simulate header is ignored when fault injection is off', async () => {
  const { app } = createTestApp({ faultInjection: false });
  await request(app).get('/api/tasks').set('X-Simulate', 'error').expect(200);
});

test('a client that disconnects early is still recorded', async (t) => {
  const { app, logs } = createTestApp({ faultInjection: true });
  const server = app.listen(0);
  t.after(() => server.close());
  await once(server, 'listening');

  await assert.rejects(
    fetch(`http://localhost:${server.address().port}/api/tasks`, {
      headers: { 'X-Simulate': 'slow' },
      signal: AbortSignal.timeout(300),
    }),
  );
  for (let i = 0; i < 100 && logs.length === 0; i += 1) await delay(20);

  assert.equal(logs[0].level, 'warn');
  assert.equal(logs[0].msg, 'client disconnected');
  assert.equal(logs[0].statusCode, 499);
  const { text } = await request(app).get('/metrics');
  assert.ok(text.includes('http_requests_total{method="GET",route="/api/tasks",status_code="499"} 1'));
});
