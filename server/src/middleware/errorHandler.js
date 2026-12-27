const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  // eslint-disable-next-line no-param-reassign
  error.status = 404;
  next(error);
};

const errorHandler = (err, req, res, next) => {
  // eslint-disable-next-line no-console
  console.error(err);

  // Bad input from the client: a malformed ID or value, a failed schema check, or a duplicate.
  if (err.name === 'CastError' || err.name === 'ValidationError') {
    return res.status(400).json({ message: 'Invalid input' });
  }
  if (err.code === 11000) return res.status(409).json({ message: 'Already exists' });

  // Never send internal error text to the client.
  const statusCode = err.status || 500;
  res.status(statusCode).json({ message: statusCode < 500 ? err.message : 'Server error' });
};

module.exports = { notFound, errorHandler };