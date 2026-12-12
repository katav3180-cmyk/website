const { z } = require("zod");

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Має бути валідним 24-символьним MongoDB ObjectId");

const idParamSchema = z
  .object({
    id: objectIdSchema,
  })
  .strict();

const dateSchema = z
  .string()
  .trim()
  .regex(DATE_REGEX, "Дата має бути у форматі YYYY-MM-DD")
  .refine((val) => {
    const [y, m, d] = val.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }, "Вказано неіснуючу календарну дату");

function createListQuerySchema({
  allowedSortFields,
  defaultSort = "-createdAt",
  extraFilters = {},
}) {
  const allowedSortValues = new Set();
  for (const field of allowedSortFields) {
    allowedSortValues.add(field);
    allowedSortValues.add(`-${field}`);
  }

  return z
    .object({
      page: z.coerce
        .number({ invalid_type_error: "page має бути числом" })
        .int("page має бути цілим числом")
        .min(1, "page має бути >= 1")
        .default(1),
      limit: z.coerce
        .number({ invalid_type_error: "limit має бути числом" })
        .int("limit має бути цілим числом")
        .min(1, "limit має бути >= 1")
        .max(100, "limit не може перевищувати 100")
        .default(20),
      sort: z
        .string()
        .trim()
        .default(defaultSort)
        .refine(
          (val) => allowedSortValues.has(val),
          `Дозволені поля сортування: ${allowedSortFields.join(", ")} (із опціональним префіксом '-' для спадання)`
        ),
      ...extraFilters,
    })
    .strict();
}

function parseSort(sortStr) {
  if (sortStr.startsWith("-")) {
    return { [sortStr.slice(1)]: -1 };
  }
  return { [sortStr]: 1 };
}

function buildMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = {
  objectIdSchema,
  idParamSchema,
  dateSchema,
  createListQuerySchema,
  parseSort,
  buildMeta,
  escapeRegex,
};
