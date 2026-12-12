class AppError extends Error {
  constructor(statusCode, message, details = []) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = Array.isArray(details) ? details : [];
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
