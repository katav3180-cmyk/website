const AppError = require("../errors/AppError");

function notFound(req, res, next) {
  next(
    new AppError(
      404,
      `Маршрут ${req.method} ${req.originalUrl} не знайдено`
    )
  );
}

module.exports = notFound;
