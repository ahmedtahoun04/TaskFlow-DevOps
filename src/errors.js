// An error whose message is safe to show to the client.
export class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function toApiError(err) {
  if (err instanceof ApiError) return err;
  if (err.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  // Other client errors raised by Express, such as a body that is too large.
  if (err.status >= 400 && err.status < 500) {
    return new ApiError(err.status, 'BAD_REQUEST', err.message);
  }
  return new ApiError(500, 'INTERNAL_ERROR', 'Internal server error');
}

export function notFoundHandler(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', 'Route not found'));
}

// Express recognises an error handler by its four arguments.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const { status, code, message, details } = toApiError(err);
  if (status >= 500) res.locals.error = err; // log the real cause, never send it

  res.status(status).json({
    error: { code, message, details, requestId: res.locals.requestId },
  });
}
