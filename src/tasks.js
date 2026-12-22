import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { ApiError } from './errors.js';

export const STATUSES = ['todo', 'in_progress', 'done'];
const FIELDS = ['title', 'description', 'status'];
const TITLE_MAX = 200;
const DESCRIPTION_MAX = 2000;

// Returns only the valid, writable fields, or throws a 400 error.
function validateTask(body, { partial }) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Request body must be a JSON object');
  }

  const details = [];
  const fail = (field, message) => details.push({ field, message });
  const task = {};

  for (const field of Object.keys(body)) {
    if (!FIELDS.includes(field)) fail(field, 'is not a writable field');
  }

  if (body.title !== undefined || !partial) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 1 || title.length > TITLE_MAX) {
      fail('title', `must be a string of 1 to ${TITLE_MAX} characters`);
    }
    task.title = title;
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.length > DESCRIPTION_MAX) {
      fail('description', `must be a string of up to ${DESCRIPTION_MAX} characters`);
    }
    task.description = body.description;
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      fail('status', `must be one of: ${STATUSES.join(', ')}`);
    }
    task.status = body.status;
  }

  if (details.length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Task is not valid', details);
  }
  if (Object.keys(task).length === 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Provide at least one field to update');
  }
  return task;
}

// Tasks live in memory (a Map of id to task) and are lost on restart.
export function createTaskRouter(tasks) {
  const router = Router();

  function findTask(id) {
    const task = tasks.get(id);
    if (!task) throw new ApiError(404, 'NOT_FOUND', 'Task not found');
    return task;
  }

  router.get('/api/tasks', (req, res) => {
    const { status } = req.query;
    if (status !== undefined && !STATUSES.includes(status)) {
      throw new ApiError(400, 'VALIDATION_ERROR', `status must be one of: ${STATUSES.join(', ')}`);
    }
    const data = [...tasks.values()].filter((task) => !status || task.status === status);
    res.json({ data, count: data.length });
  });

  router.post('/api/tasks', (req, res) => {
    const fields = validateTask(req.body ?? {}, { partial: false });
    const now = new Date().toISOString();
    const task = {
      id: randomUUID(),
      title: fields.title,
      description: fields.description ?? '',
      status: fields.status ?? 'todo',
      createdAt: now,
      updatedAt: now,
    };
    tasks.set(task.id, task);
    res.status(201).location(`/api/tasks/${task.id}`).json({ data: task });
  });

  router.get('/api/tasks/:id', (req, res) => {
    res.json({ data: findTask(req.params.id) });
  });

  router.patch('/api/tasks/:id', (req, res) => {
    const current = findTask(req.params.id);
    const fields = validateTask(req.body ?? {}, { partial: true });
    const task = { ...current, ...fields, updatedAt: new Date().toISOString() };
    tasks.set(task.id, task);
    res.json({ data: task });
  });

  router.delete('/api/tasks/:id', (req, res) => {
    tasks.delete(findTask(req.params.id).id);
    res.status(204).end();
  });

  return router;
}
