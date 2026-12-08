// Converts every thrown error into a consistent JSON response: { error, details? }.
import { HttpError } from '../utils/httpError.js';

export function notFound(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars -- Express needs the 4-arg signature.
export function errorHandler(err, _req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message;
  let details = err.details;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON.';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid id.';
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = 'Please check the submitted fields.';
    details = Object.fromEntries(Object.entries(err.errors).map(([key, value]) => [key, value.message]));
  } else if (err.code === 11000) {
    status = 409;
    message = 'That value is already in use.';
  }

  if (status >= 500) console.error('[error]', err);
  // Never leak internals for unexpected errors.
  if (status === 500 && !(err instanceof HttpError)) message = 'Something went wrong. Please try again.';

  res.status(status).json({ error: message, ...(details && { details }) });
}
