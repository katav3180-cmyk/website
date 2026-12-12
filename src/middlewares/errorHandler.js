const AppError = require("../errors/AppError");

function errorHandler(err, req, res, _next) {
  // 1. Власна прикладна помилка
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        details: err.details,
      },
    });
  }

  // 2. Перевищення ліміту розміру тіла запиту (413)
  if (err.type === "entity.too.large" || err.status === 413) {
    return res.status(413).json({
      error: {
        message: "Розмір тіла запиту перевищує дозволений ліміт",
        details: [],
      },
    });
  }

  // 3. Битий JSON у тілі запиту (400)
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      error: {
        message: "Некоректний формат JSON у тілі запиту",
        details: [],
      },
    });
  }

  // 4. Помилка CORS
  if (err.message === "CORS_NOT_ALLOWED") {
    return res.status(403).json({
      error: {
        message: "Запит заблоковано політикою CORS",
        details: [],
      },
    });
  }

  // 5. Некоректний MongoDB ObjectId (CastError)
  if (err.name === "CastError") {
    return res.status(400).json({
      error: {
        message: "Некоректний ідентифікатор ресурсу",
        details: [{ field: err.path || "id", message: "Невірний формат ObjectId" }],
      },
    });
  }

  // 6. Помилка валідації Mongoose
  if (err.name === "ValidationError" && err.errors) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      error: {
        message: "Помилка валідації даних",
        details,
      },
    });
  }

  // 7. Дублікат унікального індексу MongoDB (E11000)
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const details = fields.map((field) => ({
      field,
      message: "Значення вже існує",
    }));
    return res.status(409).json({
      error: {
        message: "Конфлікт даних: такий запис уже існує",
        details,
      },
    });
  }

  // 8. Помилки JWT
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      error: {
        message:
          err.name === "TokenExpiredError"
            ? "Термін дії токена минув"
            : "Недійсний токен авторизації",
        details: [],
      },
    });
  }

  // 9. Непередбачена помилка (без витоку stack trace клієнту)
  console.error("[UNHANDLED_ERROR]", {
    method: req.method,
    path: req.originalUrl,
    name: err.name,
    message: err.message,
  });

  return res.status(500).json({
    error: {
      message: "Внутрішня помилка сервера",
      details: [],
    },
  });
}

module.exports = errorHandler;
