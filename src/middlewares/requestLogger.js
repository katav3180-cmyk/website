/**
 * Безпечний журнал HTTP-запитів.
 * Ніколи не логує тіло запиту, паролі, JWT-токени, заголовки Authorization чи Cookie.
 */
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    // Відрізаємо query-параметри, якщо там випадково опиняться чутливі значення
    const safePath = req.baseUrl ? `${req.baseUrl}${req.path}` : req.path;

    const entry = {
      ts: new Date().toISOString(),
      method: req.method,
      path: safePath,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 10) / 10,
      userId: req.user?.id || null,
    };

    console.log(JSON.stringify(entry));
  });

  next();
}

module.exports = requestLogger;
