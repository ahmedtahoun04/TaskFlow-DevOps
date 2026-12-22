import { randomUUID } from 'node:crypto';

// Not an official HTTP status, but widely used (it comes from nginx) for a
// client that disconnected before it got a response.
const CLIENT_CLOSED_REQUEST = 499;
const QUIET_ROUTES = ['/health', '/metrics'];

function describe(statusCode, route) {
  if (statusCode >= 500) return { level: 'error', msg: 'request failed' };
  if (statusCode === CLIENT_CLOSED_REQUEST) return { level: 'warn', msg: 'client disconnected' };
  if (statusCode >= 400) return { level: 'warn', msg: 'request rejected' };
  // Docker and Prometheus call these every few seconds, so keep them quiet.
  if (QUIET_ROUTES.includes(route)) return { level: 'debug', msg: 'request completed' };
  return { level: 'info', msg: 'request completed' };
}

// Records one log line and one metric for every request.
export function observeRequests({ logger, recordRequest }) {
  return (req, res, next) => {
    const start = performance.now();
    res.locals.requestId = randomUUID();
    res.set('X-Request-Id', res.locals.requestId);

    // The status code and duration are only known at the end. 'close' also fires
    // when the client gives up early, which 'finish' does not.
    res.on('close', () => {
      const durationMs = performance.now() - start;
      const { method } = req;
      const statusCode = res.writableFinished ? res.statusCode : CLIENT_CLOSED_REQUEST;
      // The pattern (/api/tasks/:id), not the real URL: one metric series per
      // route instead of one per task.
      const route = req.route?.path ?? 'unmatched';

      recordRequest({ method, route, statusCode, seconds: durationMs / 1000 });

      const { level, msg } = describe(statusCode, route);
      logger[level](
        {
          requestId: res.locals.requestId,
          method,
          path: req.originalUrl.split('?')[0],
          route,
          statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
          err: res.locals.error, // set by the error handler for 5xx only
        },
        msg,
      );
    });

    next();
  };
}
