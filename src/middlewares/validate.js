const AppError = require("../errors/AppError");

function formatZodIssues(error, source) {
  return error.issues.map((issue) => ({
    field: issue.path.length ? `${source}.${issue.path.join(".")}` : source,
    message: issue.message,
  }));
}

function validate({ body, params, query } = {}) {
  return (req, _res, next) => {
    const details = [];

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        details.push(...formatZodIssues(result.error, "params"));
      } else {
        req.params = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        details.push(...formatZodIssues(result.error, "query"));
      } else {
        req.query = result.data;
      }
    }

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        details.push(...formatZodIssues(result.error, "body"));
      } else {
        req.body = result.data;
      }
    }

    if (details.length > 0) {
      return next(
        new AppError(400, "Помилка валідації вхідних даних", details)
      );
    }

    return next();
  };
}

module.exports = validate;
