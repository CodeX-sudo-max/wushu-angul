export function errorHandler(err, req, res, _next) {
  const status = Number(err.status) || 500;
  const message =
    status >= 500
      ? err.publicMessage || 'An unexpected server error occurred. Please try again later.'
      : err.message;

  if (status >= 500) {
    console.error('[ServerError]', err);
  }

  res.status(status).json({ error: message });
}
