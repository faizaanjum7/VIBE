import { env } from '../config/env.js';

const PG_ERROR_MAP = {
  23505: { statusCode: 409, message: 'Resource already exists' },
  23503: { statusCode: 400, message: 'Invalid reference' },
  23514: { statusCode: 400, message: 'Constraint violation' },
  '22P02': { statusCode: 400, message: 'Invalid input syntax' },
};

/**
 * Normalize known error types into an HTTP status code and JSON body.
 * @param {any} err
 * @returns {{ statusCode: number, body: { error: string, details?: unknown } }}
 */
function normalizeError(err) {
  if (err?.isOperational && typeof err.statusCode === 'number') {
    const body = { error: err.message };
    if (err.details !== undefined) {
      body.details = err.details;
    }
    return { statusCode: err.statusCode, body };
  }

  if (err?.name === 'ZodError') {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return {
      statusCode: 400,
      body: { error: 'Validation failed', details },
    };
  }

  if (
    err?.name === 'JsonWebTokenError' ||
    err?.name === 'TokenExpiredError'
  ) {
    return {
      statusCode: 401,
      body: { error: 'Invalid or expired token' },
    };
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return {
      statusCode: 400,
      body: { error: 'Invalid JSON payload' },
    };
  }

  if (err?.code && PG_ERROR_MAP[err.code]) {
    const mapped = PG_ERROR_MAP[err.code];
    return {
      statusCode: mapped.statusCode,
      body: { error: mapped.message },
    };
  }

  return {
    statusCode: 500,
    body: { error: 'Internal server error' },
  };
}

/**
 * Global Express error-handling middleware.
 */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const { statusCode, body } = normalizeError(err);
  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error(err);
  }

  return res.status(statusCode).json(body);
}
