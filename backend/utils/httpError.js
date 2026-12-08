// An error with an HTTP status. Thrown from controllers/services and turned
// into a JSON response by the error handler middleware.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}
