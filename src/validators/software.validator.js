const { z } = require("zod");
const { createListQuerySchema } = require("./common.validator");

const listSoftwareQuerySchema = createListQuerySchema({
  allowedSortFields: ["name", "version", "category", "createdAt"],
  defaultSort: "name",
  extraFilters: {
    category: z.string().trim().max(80).optional(),
    search: z.string().trim().max(100).optional(),
  },
});

const createSoftwareBodySchema = z
  .object({
    name: z
      .string({ required_error: "Назва ПЗ є обов'язковою" })
      .trim()
      .min(1, "Назва ПЗ не може бути порожньою")
      .max(100, "Назва ПЗ не може перевищувати 100 символів"),
    version: z
      .string({ required_error: "Версія ПЗ є обов'язковою" })
      .trim()
      .min(1, "Версія ПЗ не може бути порожньою")
      .max(50, "Версія ПЗ не може перевищувати 50 символів"),
    category: z.string().trim().min(1).max(80).default("Загальне"),
    description: z.string().trim().max(500).default(""),
  })
  .strict();

const replaceSoftwareBodySchema = z
  .object({
    name: z
      .string({ required_error: "Назва ПЗ є обов'язковою" })
      .trim()
      .min(1)
      .max(100),
    version: z
      .string({ required_error: "Версія ПЗ є обов'язковою" })
      .trim()
      .min(1)
      .max(50),
    category: z
      .string({ required_error: "Категорія ПЗ є обов'язковою для PUT" })
      .trim()
      .min(1)
      .max(80),
    description: z
      .string({ required_error: "Опис ПЗ є обов'язковим для PUT" })
      .trim()
      .max(500),
  })
  .strict();

const patchSoftwareBodySchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    version: z.string().trim().min(1).max(50).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Необхідно передати щонайменше одне поле для оновлення"
  );

module.exports = {
  listSoftwareQuerySchema,
  createSoftwareBodySchema,
  replaceSoftwareBodySchema,
  patchSoftwareBodySchema,
};
