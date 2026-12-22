// Sends a mix of normal, invalid, failing and slow requests, so there is
// something to see in Prometheus, Grafana and the logs.
// Usage: node scripts/generate-traffic.js [seconds] [url]
// Server errors and slow requests need ENABLE_FAULT_INJECTION=true in the app.
import { setTimeout as delay } from 'node:timers/promises';

const seconds = Number(process.argv[2] ?? 120);
const baseUrl = process.argv[3] ?? 'http://localhost:3000';
if (!(seconds > 0)) {
  console.error('Usage: node scripts/generate-traffic.js [seconds] [url]');
  process.exit(1);
}

const totals = {};

async function send(method, path, { body, headers } = {}) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body && JSON.stringify(body),
  });
  totals[res.status] = (totals[res.status] ?? 0) + 1;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

async function normalRound(round) {
  const { data: task } = await send('POST', '/api/tasks', { body: { title: `Task ${round}` } });
  await send('GET', '/api/tasks');
  await send('GET', `/api/tasks/${task.id}`);
  const status = round % 20 ? 'in_progress' : 'done';
  await send('PATCH', `/api/tasks/${task.id}`, { body: { status } });
  // Keep every tenth task, so the task panel shows something without growing fast.
  if (round % 10) await send('DELETE', `/api/tasks/${task.id}`);
}

try {
  const end = Date.now() + seconds * 1000;
  for (let round = 1; Date.now() < end; round += 1) {
    await normalRound(round);
    if (round % 4 === 0) await send('POST', '/api/tasks', { body: { title: '' } }); // 400
    if (round % 5 === 0) await send('GET', '/api/tasks/does-not-exist'); // 404
    if (round % 3 === 0) await send('GET', '/api/tasks', { headers: { 'X-Simulate': 'error' } });
    if (round % 15 === 0) await send('GET', '/api/tasks', { headers: { 'X-Simulate': 'slow' } });
    await delay(200);
  }
} catch (err) {
  console.error(`Could not reach ${baseUrl}: ${err.cause?.code ?? err.message}`);
  process.exit(1);
}

console.log('Responses by status code:', totals);
if (!totals[500]) console.log('No server errors: set ENABLE_FAULT_INJECTION=true to simulate them.');
