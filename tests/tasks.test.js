import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { createTestApp } from './helpers.js';

async function createTask(app, body = { title: 'Write report' }) {
  const res = await request(app).post('/api/tasks').send(body).expect(201);
  return res.body.data;
}

test('creates a task with defaults and a trimmed title', async () => {
  const { app } = createTestApp();
  const res = await request(app).post('/api/tasks').send({ title: '  Write report  ' }).expect(201);
  const task = res.body.data;

  assert.equal(task.title, 'Write report');
  assert.equal(task.description, '');
  assert.equal(task.status, 'todo');
  assert.equal(task.createdAt, task.updatedAt);
  assert.equal(res.headers.location, `/api/tasks/${task.id}`);
});

test('lists tasks and filters them by status', async () => {
  const { app } = createTestApp();
  await createTask(app);
  const done = await createTask(app, { title: 'Finished', status: 'done' });

  const all = await request(app).get('/api/tasks').expect(200);
  assert.equal(all.body.count, 2);

  const filtered = await request(app).get('/api/tasks?status=done').expect(200);
  assert.deepEqual(filtered.body, { data: [done], count: 1 });

  await request(app).get('/api/tasks?status=wrong').expect(400);
});

test('reads one task', async () => {
  const { app } = createTestApp();
  const task = await createTask(app);
  const res = await request(app).get(`/api/tasks/${task.id}`).expect(200);
  assert.deepEqual(res.body.data, task);
});

test('keeps the description and status given on create', async () => {
  const { app } = createTestApp();
  const task = await createTask(app, { title: 'A', description: 'Details', status: 'in_progress' });
  assert.equal(task.description, 'Details');
  assert.equal(task.status, 'in_progress');
});

test('an update changes updatedAt but not createdAt', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-01-01T10:00:00Z') });
  const { app } = createTestApp();
  const task = await createTask(app);
  t.mock.timers.tick(60_000);
  const res = await request(app).patch(`/api/tasks/${task.id}`).send({ status: 'done' }).expect(200);

  assert.equal(res.body.data.createdAt, '2026-01-01T10:00:00.000Z');
  assert.equal(res.body.data.updatedAt, '2026-01-01T10:01:00.000Z');
});

test('updates only the given fields', async () => {
  const { app } = createTestApp();
  const task = await createTask(app, { title: 'Original', description: 'Keep me' });
  const res = await request(app).patch(`/api/tasks/${task.id}`).send({ status: 'done' }).expect(200);

  const { updatedAt, ...rest } = res.body.data;
  const { updatedAt: before, ...original } = task;
  assert.deepEqual(rest, { ...original, status: 'done' });
  assert.ok(updatedAt >= before);

  const saved = await request(app).get(`/api/tasks/${task.id}`);
  assert.deepEqual(saved.body.data, res.body.data);
});

test('deletes a task', async () => {
  const { app } = createTestApp();
  const task = await createTask(app);
  await request(app).delete(`/api/tasks/${task.id}`).expect(204);
  await request(app).get(`/api/tasks/${task.id}`).expect(404);
});

test('returns 404 for a task that does not exist', async () => {
  const { app } = createTestApp();
  await request(app).get('/api/tasks/missing').expect(404);
  await request(app).patch('/api/tasks/missing').send({ status: 'done' }).expect(404);
  await request(app).delete('/api/tasks/missing').expect(404);
});

const invalidTasks = [
  ['missing title', {}],
  ['blank title', { title: '   ' }],
  ['title that is not text', { title: 5 }],
  ['title over 200 characters', { title: 'a'.repeat(201) }],
  ['description over 2000 characters', { title: 'ok', description: 'a'.repeat(2001) }],
  ['description that is not text', { title: 'ok', description: 5 }],
  ['unknown status', { title: 'ok', status: 'later' }],
  ['read-only field', { title: 'ok', id: 'mine' }],
  ['array body', []],
];

for (const [name, body] of invalidTasks) {
  test(`rejects a new task: ${name}`, async () => {
    const { app } = createTestApp();
    const res = await request(app).post('/api/tasks').send(body).expect(400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    const list = await request(app).get('/api/tasks');
    assert.equal(list.body.count, 0);
  });
}

test('accepts values exactly at the length limits', async () => {
  const { app } = createTestApp();
  await createTask(app, { title: 'a'.repeat(200), description: 'b'.repeat(2000) });
});

test('rejects an invalid or empty update and keeps the task unchanged', async () => {
  const { app } = createTestApp();
  const task = await createTask(app);
  for (const body of [{}, { title: '' }, { title: null }, { createdAt: 'now' }]) {
    await request(app).patch(`/api/tasks/${task.id}`).send(body).expect(400);
  }
  const res = await request(app).get(`/api/tasks/${task.id}`);
  assert.deepEqual(res.body.data, task);
});

test('rejects malformed JSON', async () => {
  const { app, logs } = createTestApp();
  const res = await request(app)
    .post('/api/tasks')
    .set('Content-Type', 'application/json')
    .send('{"title":')
    .expect(400);
  assert.equal(res.body.error.code, 'INVALID_JSON');
  assert.equal(logs[0].level, 'warn');
});

test('rejects a body that is too large', async () => {
  const { app } = createTestApp();
  const res = await request(app).post('/api/tasks').send({ title: 'a'.repeat(200_000) }).expect(413);
  assert.equal(res.body.error.code, 'BAD_REQUEST');
});
