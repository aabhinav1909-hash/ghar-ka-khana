function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || (err.name === 'MulterError' ? 400 : 500);
  const message =
    err.message || 'An unexpected server error occurred. Please try again.';

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    console.error('[Error]', err);
  }

  res.status(statusCode).json({
    message,
    ...(err.errors ? { errors: err.errors } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
