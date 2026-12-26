// Express 4 ignores rejected promises, so pass them to the error handler.
module.exports = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
