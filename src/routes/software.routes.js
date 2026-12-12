const { Router } = require("express");
const softwareController = require("../controllers/software.controller");
const { authenticate, authorize } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { idParamSchema } = require("../validators/common.validator");
const {
  listSoftwareQuerySchema,
  createSoftwareBodySchema,
  replaceSoftwareBodySchema,
  patchSoftwareBodySchema,
} = require("../validators/software.validator");

const router = Router();

router.use(authenticate);

router.get(
  "/",
  authorize("teacher", "admin"),
  validate({ query: listSoftwareQuerySchema }),
  softwareController.listSoftware
);

router.get(
  "/:id",
  authorize("teacher", "admin"),
  validate({ params: idParamSchema }),
  softwareController.getSoftwareById
);

router.post(
  "/",
  authorize("admin"),
  validate({ body: createSoftwareBodySchema }),
  softwareController.createSoftware
);

router.put(
  "/:id",
  authorize("admin"),
  validate({ params: idParamSchema, body: replaceSoftwareBodySchema }),
  softwareController.replaceSoftware
);

router.patch(
  "/:id",
  authorize("admin"),
  validate({ params: idParamSchema, body: patchSoftwareBodySchema }),
  softwareController.updateSoftware
);

router.delete(
  "/:id",
  authorize("admin"),
  validate({ params: idParamSchema }),
  softwareController.deleteSoftware
);

module.exports = router;
