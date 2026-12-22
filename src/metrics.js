import { Counter, Gauge, Histogram, Registry, collectDefaultMetrics } from 'prom-client';
import { STATUSES } from './tasks.js';

// Each app gets its own registry, so tests do not share metric values.
export function createMetrics(tasks) {
  const registry = new Registry();
  collectDefaultMetrics({ register: registry });

  const labelNames = ['method', 'route', 'status_code'];

  const requests = new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames,
    registers: [registry],
  });

  const duration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames,
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
    registers: [registry],
  });

  new Gauge({
    name: 'taskflow_tasks',
    help: 'Current number of tasks by status',
    labelNames: ['status'],
    registers: [registry],
    // Counted when Prometheus asks, so it can never drift from the real data.
    collect() {
      for (const status of STATUSES) this.set({ status }, 0);
      for (const task of tasks.values()) this.inc({ status: task.status });
    },
  });

  function recordRequest({ method, route, statusCode, seconds }) {
    const labels = { method, route, status_code: statusCode };
    requests.inc(labels);
    duration.observe(labels, seconds);
  }

  return { registry, recordRequest };
}
