const { z } = require("zod");

const registerBodySchema = z
  .object({
    fullName: z
      .string({ required_error: "Поле fullName є обов'язковим" })
      .trim()
      .min(2, "ПІБ має містити щонайменше 2 символи")
      .max(120, "ПІБ не може перевищувати 120 символів"),
    email: z
      .string({ required_error: "Поле email є обов'язковим" })
      .trim()
      .toLowerCase()
      .email("Некоректний формат email")
      .max(160, "Email занадто довгий"),
    password: z
      .string({ required_error: "Поле password є обов'язковим" })
      .min(8, "Пароль має містити щонайменше 8 символів")
      .max(128, "Пароль не може перевищувати 128 символів"),
  })
  .strict();

const loginBodySchema = z
  .object({
    email: z
      .string({ required_error: "Поле email є обов'язковим" })
      .trim()
      .toLowerCase()
      .email("Некоректний формат email"),
    password: z
      .string({ required_error: "Поле password є обов'язковим" })
      .min(1, "Пароль є обов'язковим"),
  })
  .strict();

const updateMeBodySchema = z
  .object({
    fullName: z
      .string({ required_error: "Поле fullName є обов'язковим" })
      .trim()
      .min(2, "ПІБ має містити щонайменше 2 символи")
      .max(120, "ПІБ не може перевищувати 120 символів"),
  })
  .strict();

module.exports = {
  registerBodySchema,
  loginBodySchema,
  updateMeBodySchema,
};
