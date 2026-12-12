const { z } = require("zod");
const { createListQuerySchema } = require("./common.validator");

const listUsersQuerySchema = createListQuerySchema({
  allowedSortFields: ["fullName", "email", "role", "createdAt"],
  defaultSort: "-createdAt",
  extraFilters: {
    role: z.enum(["pending", "teacher", "admin"]).optional(),
    search: z.string().trim().max(100).optional(),
  },
});

const patchUserBodySchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    role: z.enum(["pending", "teacher", "admin"]).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Необхідно передати щонайменше одне поле для оновлення"
  );

module.exports = {
  listUsersQuerySchema,
  patchUserBodySchema,
};
