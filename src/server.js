const env = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const { createApp } = require("./app");

let server;

async function start() {
  try {
    await connectDB(env.mongodbUri);
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        event: "db_connected",
        env: env.nodeEnv,
      })
    );

    const app = createApp();
    server = app.listen(env.port, () => {
      console.log(
        JSON.stringify({
          ts: new Date().toISOString(),
          event: "server_started",
          port: env.port,
          docs: `http://localhost:${env.port}/docs`,
          health: `http://localhost:${env.port}/health`,
        })
      );
    });
  } catch (err) {
    console.error("❌ Не вдалося запустити сервер:", err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(
    JSON.stringify({
      ts: new Date().toISOString(),
      event: "shutdown_initiated",
      signal,
    })
  );

  const forceExitTimer = setTimeout(() => {
    console.error("Примусове завершення роботи через таймаут");
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDB();
    console.log(
      JSON.stringify({
        ts: new Date().toISOString(),
        event: "shutdown_complete",
      })
    );
    process.exit(0);
  } catch (err) {
    console.error("Помилка під час зупинки:", err.message);
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

start();
