const express = require("express");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");

const env = require("./config/env");
const openApiSpec = require("./docs/openapi");
const requestLogger = require("./middlewares/requestLogger");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");
const { getHealth } = require("./controllers/health.controller");
const apiRoutes = require("./routes");

const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function createApp() {
  const app = express();

  app.disable("x-powered-by");

  // Заголовки безпеки (CSP налаштовано так, щоб працювали Swagger UI та шрифти Google на фронтенді)
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // CORS із білим списком дозволених адрес
  app.use(
    cors({
      origin(origin, callback) {
        // Запити без Origin (curl, Postman, same-origin навігація) дозволяємо
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes("*") || env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("CORS_NOT_ALLOWED"));
      },
      credentials: true,
    })
  );

  // Ліміт тіла запиту (перевищення поверне 413 через errorHandler)
  app.use(express.json({ limit: env.bodyLimit }));
  app.use(express.urlencoded({ extended: false, limit: env.bodyLimit }));

  // Безпечний журнал запитів
  app.use(requestLogger);

  // Службовий healthcheck
  app.get("/health", getHealth);

  // Документація OpenAPI + Swagger UI
  app.get("/docs/openapi.json", (_req, res) => {
    res.json(openApiSpec);
  });
  app.use(
    "/docs",
    swaggerUi.serve,
    swaggerUi.setup(openApiSpec, {
      explorer: true,
      swaggerOptions: {
        persistAuthorization: true,
      },
    })
  );

  // REST API
  app.use("/api", apiRoutes);

  // Статичний фронтенд лише з public/
  app.use(express.static(PUBLIC_DIR));

  app.get("/", (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "zero.html"));
  });

  // 404 та єдиний обробник помилок
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
