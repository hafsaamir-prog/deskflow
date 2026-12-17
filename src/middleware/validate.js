const { ValidationError } = require('../utils/errors');

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    params: req.params,
    query: req.query,
  });
  if (!result.success) {
    return next(new ValidationError(result.error.errors));
  }
  req.validated = result.data;
  next();
};

module.exports = validate;