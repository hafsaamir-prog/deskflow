class AppError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

class NotFoundError extends AppError {
  constructor(msg = 'Resource not found') {
    super(404, 'NOT_FOUND', msg);
  }
}
class ForbiddenError extends AppError {
  constructor(msg = 'Forbidden') {
    super(403, 'FORBIDDEN', msg);
  }
}
class UnauthorizedError extends AppError {
  constructor(msg = 'Unauthorized') {
    super(401, 'UNAUTHORIZED', msg);
  }
}
class ConflictError extends AppError {
  constructor(msg = 'Conflict') {
    super(409, 'CONFLICT', msg);
  }
}
class ValidationError extends AppError {
  constructor(details) {
    super(400, 'VALIDATION_ERROR', 'Validation failed', details);
  }
}

module.exports = {
  AppError,
  NotFoundError,
  ForbiddenError,
  UnauthorizedError,
  ConflictError,
  ValidationError,
};