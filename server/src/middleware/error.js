export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
export const notFound = (req, res, next) => next(new HttpError(404, 'Route not found'));

export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;
  if (err.name === 'CastError') { status = 400; message = `Invalid ${err.path}`; }
  if (err.name === 'ValidationError') status = 400;
  if (err.code === 11000) { status = 400; message = 'That value already exists'; }
  if (status >= 500) { console.error(err); message = 'Something went wrong'; }
  res.status(status).json({ error: message });
}