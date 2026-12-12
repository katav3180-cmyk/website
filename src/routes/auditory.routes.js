const { Router } = require("express");
const auditoryController = require("../controllers/auditory.controller");
const { authenticate, authorize } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { idParamSchema } = require("../validators/common.validator");
const {
  listAuditoriesQuerySchema,
  createAuditoryBodySchema,
  replaceAuditoryBodySchema,
  patchAuditoryBodySchema,
} = require("../validators/auditory.validator");

const router = Router();

router.use(authenticate);

router.get(
  "/",
  authorize("teacher", "admin"),
  validate({ query: listAuditoriesQuerySchema }),
  auditoryController.listAuditories
);

router.get(
  "/:id",
  authorize("teacher", "admin"),
  validate({ params: idParamSchema }),
  auditoryController.getAuditoryById
);

router.post(
  "/",
  authorize("admin"),
  validate({ body: createAuditoryBodySchema }),
  auditoryController.createAuditory
);

router.put(
  "/:id",
  authorize("admin"),
  validate({ params: idParamSchema, body: replaceAuditoryBodySchema }),
  auditoryController.replaceAuditory
);

router.patch(
  "/:id",
  authorize("admin"),
  validate({ params: idParamSchema, body: patchAuditoryBodySchema }),
  auditoryController.updateAuditory
);

router.delete(
  "/:id",
  authorize("admin"),
  validate({ params: idParamSchema }),
  auditoryController.deleteAuditory
);

module.exports = router;
