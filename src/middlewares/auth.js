const jwt = require("jsonwebtoken");
const env = require("../config/env");
const AppError = require("../errors/AppError");
const userRepository = require("../repositories/user.repository");

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError(401, "Необхідна авторизація (Bearer токен відсутній)");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, "Необхідна авторизація (порожній токен)");
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      throw new AppError(
        401,
        err.name === "TokenExpiredError"
          ? "Термін дії токена минув"
          : "Недійсний токен авторизації"
      );
    }

    const user = await userRepository.findById(payload.sub);
    if (!user) {
      throw new AppError(401, "Користувача не знайдено або токен недійсний");
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, "Необхідна авторизація"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, "Недостатньо прав для виконання цієї дії")
      );
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorize,
};
