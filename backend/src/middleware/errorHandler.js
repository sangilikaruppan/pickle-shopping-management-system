export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (err, req, res, _next) => {
  if (err?.name === 'ZodError') {
    return res.status(400).json({
      message: err.issues?.[0]?.message || 'Validation error',
      errors: err.issues,
    });
  }

  if (err?.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message || 'Database validation failed';
    return res.status(400).json({ message: firstMsg });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      message: `A record with this ${field} already exists.`,
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid identifier format.' });
  }

  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Image file size must be 5 MB or smaller.' });
  }

  const status = err.statusCode || 500;
  const response = {
    message: err.message || 'Internal server error',
  };
  if (err.details) response.details = err.details;

  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[Server Error]', err);
  }

  res.status(status).json(response);
};
