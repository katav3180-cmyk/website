const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const AppError = require("../errors/AppError");
const userRepository = require("../repositories/user.repository");

const INVALID_CREDENTIALS_MSG = "Невірний email або пароль";

function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register({ fullName, email, password }) {
  if (
    env.allowedEmailDomain &&
    !email.toLowerCase().endsWith(env.allowedEmailDomain.toLowerCase())
  ) {
    throw new AppError(
      403,
      `Реєстрація дозволена лише для домену ${env.allowedEmailDomain}`
    );
  }

  const existing = await userRepository.findByEmail(email);
  if (existing) {
    throw new AppError(409, "Користувач із таким email уже зареєстрований", [
      { field: "body.email", message: "Email вже зайнятий" },
    ]);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  // Реєстрація ЗАВЖДИ створює роль "pending" (очікування підтвердження адміном)
  const user = await userRepository.create({
    fullName,
    email,
    passwordHash,
    role: "pending",
  });

  const token = signToken(user);
  return { token, user: user.toJSON() };
}

async function login({ email, password }) {
  const user = await userRepository.findByEmail(email, {
    includePassword: true,
  });

  if (!user) {
    throw new AppError(401, INVALID_CREDENTIALS_MSG);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, INVALID_CREDENTIALS_MSG);
  }

  const token = signToken(user);
  return { token, user: user.toJSON() };
}

async function getMe(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError(404, "Користувача не знайдено");
  }
  return user.toJSON();
}

async function updateMe(userId, { fullName }) {
  const updated = await userRepository.updateById(userId, { fullName });
  if (!updated) {
    throw new AppError(404, "Користувача не знайдено");
  }
  return updated.toJSON();
}

module.exports = {
  register,
  login,
  getMe,
  updateMe,
};
