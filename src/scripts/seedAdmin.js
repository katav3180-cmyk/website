const bcrypt = require("bcryptjs");
const { z } = require("zod");
const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const userRepository = require("../repositories/user.repository");

const seedSchema = z.object({
  SEED_ADMIN_NAME: z.string().trim().min(2).max(120).default("System Administrator"),
  SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().email("Некоректний SEED_ADMIN_EMAIL"),
  SEED_ADMIN_PASSWORD: z
    .string()
    .min(8, "SEED_ADMIN_PASSWORD має містити щонайменше 8 символів"),
});

async function seedAdmin() {
  const parsed = seedSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error(
      "❌ Помилка параметрів SEED_ADMIN_*:\n" +
        parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n")
    );
    process.exit(1);
  }

  const { SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = parsed.data;

  try {
    await connectDB(env.mongodbUri);

    const passwordHash = await bcrypt.hash(SEED_ADMIN_PASSWORD, env.bcryptRounds);
    const existing = await userRepository.findByEmail(SEED_ADMIN_EMAIL);

    if (existing) {
      await userRepository.updateById(existing._id, {
        fullName: SEED_ADMIN_NAME,
        passwordHash,
        role: "admin",
      });
      console.log(`✅ Адміністратора оновлено: ${SEED_ADMIN_EMAIL}`);
    } else {
      await userRepository.create({
        fullName: SEED_ADMIN_NAME,
        email: SEED_ADMIN_EMAIL,
        passwordHash,
        role: "admin",
      });
      console.log(`✅ Адміністратора створено: ${SEED_ADMIN_EMAIL}`);
    }
  } catch (err) {
    console.error("❌ Помилка seedAdmin:", err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seedAdmin();
