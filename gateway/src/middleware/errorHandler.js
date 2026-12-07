function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || err.status || 500;
  const correlationId = req.correlationId || 'unknown';

  const response = {
    error: {
      code: err.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'API_ERROR'),
      message: err.message || 'An unexpected error occurred.',
      request_id: correlationId,
    },
  };

  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    console.error(`[Error ${correlationId}]`, err);
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;

