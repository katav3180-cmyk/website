const { z } = require("zod");
const {
  createListQuerySchema,
  objectIdSchema,
  dateSchema,
} = require("./common.validator");

const listRecordsQuerySchema = createListQuerySchema({
  allowedSortFields: ["date", "pairNumber", "createdAt"],
  defaultSort: "-date",
  extraFilters: {
    date: dateSchema.optional(),
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    auditoryId: objectIdSchema.optional(),
    pairNumber: z.coerce.number().int().min(1).max(4).optional(),
    userId: objectIdSchema.optional(),
  },
});

const scheduleQuerySchema = z
  .object({
    from: dateSchema.optional(),
    to: dateSchema.optional(),
    auditoryId: objectIdSchema.optional(),
  })
  .strict();

const createRecordBodySchema = z
  .object({
    date: dateSchema,
    pairNumber: z.coerce
      .number({ required_error: "Номер пари є обов'язковим" })
      .int("Номер пари має бути цілим числом")
      .min(1, "Номер пари має бути від 1 до 4")
      .max(4, "Номер пари має бути від 1 до 4"),
    auditoryId: objectIdSchema,
    notes: z.string().trim().max(300).default(""),
    targetUserId: objectIdSchema.optional(),
  })
  .strict();

const replaceRecordBodySchema = z
  .object({
    date: dateSchema,
    pairNumber: z.coerce.number().int().min(1).max(4),
    auditoryId: objectIdSchema,
    notes: z.string().trim().max(300),
    targetUserId: objectIdSchema.optional(),
  })
  .strict();

const patchRecordBodySchema = z
  .object({
    date: dateSchema.optional(),
    pairNumber: z.coerce.number().int().min(1).max(4).optional(),
    auditoryId: objectIdSchema.optional(),
    notes: z.string().trim().max(300).optional(),
    targetUserId: objectIdSchema.optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Необхідно передати щонайменше одне поле для оновлення"
  );

module.exports = {
  listRecordsQuerySchema,
  scheduleQuerySchema,
  createRecordBodySchema,
  replaceRecordBodySchema,
  patchRecordBodySchema,
};
