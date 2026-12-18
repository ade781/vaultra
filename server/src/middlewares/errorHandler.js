function errorHandler(err, req, res, next) {
  console.error('Unhandled Error:', err);
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  // Prisma specific error codes
  if (err.code === 'P2002') {
    const target = !isProd && err.meta?.target ? ` (${err.meta.target})` : '';
    return res.status(409).json({
      error: `Conflict: Data with this value already exists${target}.`,
      ...(!isProd && { details: err.meta }),
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      error: 'Not Found: The requested record does not exist.',
      ...(!isProd && { details: err.meta }),
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const message =
    isProd && statusCode >= 500
      ? 'Internal Server Error'
      : err.message || 'Internal Server Error';

  return res.status(statusCode).json({
    error: message,
    ...(!isProd && { stack: err.stack }),
  });
}

module.exports = errorHandler;
