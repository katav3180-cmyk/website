const { z } = require("zod");

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, "MONGODB_URI є обов'язковою змінною")
    .refine(
      (v) => v.startsWith("mongodb://") || v.startsWith("mongodb+srv://"),
      "MONGODB_URI має починатися з mongodb:// або mongodb+srv://"
    ),
  JWT_SECRET: z
    .string()
    .trim()
    .min(16, "JWT_SECRET має містити щонайменше 16 символів"),
  JWT_EXPIRES_IN: z.string().trim().min(1).default("24h"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(14).default(10),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  BODY_LIMIT: z.string().trim().min(1).default("100kb"),
  ALLOWED_EMAIL_DOMAIN: z.string().trim().default(""),
});

function loadEnv(source = process.env) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const errors = parsed.error.issues.map(
      (i) => `  - ${i.path.join(".")}: ${i.message}`
    );
    console.error("❌ Помилка конфігурації змінних середовища (.env):\n" + errors.join("\n"));
    process.exit(1);
  }

  const data = parsed.data;
  const corsOrigins = data.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  return {
    nodeEnv: data.NODE_ENV,
    port: data.PORT,
    mongodbUri: data.MONGODB_URI,
    jwtSecret: data.JWT_SECRET,
    jwtExpiresIn: data.JWT_EXPIRES_IN,
    bcryptRounds: data.BCRYPT_ROUNDS,
    corsOrigins,
    bodyLimit: data.BODY_LIMIT,
    allowedEmailDomain: data.ALLOWED_EMAIL_DOMAIN,
  };
}

const env = loadEnv();

module.exports = env;
