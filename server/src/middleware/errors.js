import { ApiError } from '../utils/ApiError.js';

const send = (res, status, message, fields) => res.status(status).json({ error: { message, ...(fields && { fields }) } });

/** Unknown /api address. */
export function notFound(req, res) {
  send(res, 404, `Not found: ${req.method} ${req.originalUrl}`);
}

/** Turns any error into a JSON answer: { error: { message, fields? } }.
 *  Express knows this is the error handler because it takes four arguments. */
export function errorHandler(error, req, res, _next) {
  if (error instanceof ApiError) return send(res, error.status, error.message, error.fields);
  if (error.type === 'entity.parse.failed') return send(res, 400, 'The request body is not valid JSON.');
  if (error.type === 'entity.too.large') return send(res, 413, 'The request is too large.');

  // Mongoose schema rules (required, maxlength…)
  if (error.name === 'ValidationError') {
    const fields = Object.fromEntries(Object.entries(error.errors).map(([path, item]) => [path, item.message]));
    return send(res, 400, Object.values(fields)[0] ?? 'Please check the form.', fields);
  }
  if (error.name === 'CastError') return send(res, 400, 'That id is not valid.');
  if (error.code === 11000) return send(res, 409, 'This already exists.');

  console.error(error);
  return send(res, 500, 'Something went wrong on the server. Please try again.');
}