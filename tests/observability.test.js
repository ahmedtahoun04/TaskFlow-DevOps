import assert from 'node:assert/strict';
import { test } from 'node:test';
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
});

test('the X-Simulate header is ignored when fault injection is off', async () => {
  const { app } = createTestApp({ faultInjection: false });
  await request(app).get('/api/tasks').set('X-Simulate', 'error').expect(200);
});
