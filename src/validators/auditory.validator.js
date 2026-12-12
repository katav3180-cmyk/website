const { z } = require("zod");
const { createListQuerySchema, objectIdSchema } = require("./common.validator");

const listAuditoriesQuerySchema = createListQuerySchema({
  allowedSortFields: ["roomNumber", "name", "capacity", "createdAt"],
  defaultSort: "roomNumber",
  extraFilters: {
    roomNumber: z.string().trim().max(20).optional(),
    softwareId: objectIdSchema.optional(),
    search: z.string().trim().max(100).optional(),
  },
});

const createAuditoryBodySchema = z
  .object({
    roomNumber: z
      .string({ required_error: "Номер аудиторії є обов'язковим" })
      .trim()
      .min(1, "Номер аудиторії не може бути порожнім")
      .max(20, "Номер аудиторії занадто довгий"),
    name: z
      .string({ required_error: "Назва аудиторії є обов'язковою" })
      .trim()
      .min(1, "Назва аудиторії не може бути порожньою")
      .max(120, "Назва аудиторії занадто довга"),
    specialization: z.string().trim().max(160).default(""),
    responsiblePerson: z.string().trim().max(120).default(""),
    capacity: z.coerce.number().int().min(1).max(200).default(15),
    softwareIds: z.array(objectIdSchema).max(100).default([]),
  })
  .strict();

const replaceAuditoryBodySchema = z
  .object({
    roomNumber: z.string().trim().min(1).max(20),
    name: z.string().trim().min(1).max(120),
    specialization: z.string().trim().max(160),
    responsiblePerson: z.string().trim().max(120),
    capacity: z.coerce.number().int().min(1).max(200),
    softwareIds: z.array(objectIdSchema).max(100),
  })
  .strict();

const patchAuditoryBodySchema = z
  .object({
    roomNumber: z.string().trim().min(1).max(20).optional(),
    name: z.string().trim().min(1).max(120).optional(),
    specialization: z.string().trim().max(160).optional(),
    responsiblePerson: z.string().trim().max(120).optional(),
    capacity: z.coerce.number().int().min(1).max(200).optional(),
    softwareIds: z.array(objectIdSchema).max(100).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Необхідно передати щонайменше одне поле для оновлення"
  );

module.exports = {
  listAuditoriesQuerySchema,
  createAuditoryBodySchema,
  replaceAuditoryBodySchema,
  patchAuditoryBodySchema,
};
