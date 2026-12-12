const { Router } = require("express");
const recordController = require("../controllers/record.controller");
const { authenticate, authorize } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { idParamSchema } = require("../validators/common.validator");
const {
  listRecordsQuerySchema,
  scheduleQuerySchema,
  createRecordBodySchema,
  replaceRecordBodySchema,
  patchRecordBodySchema,
} = require("../validators/record.validator");

const router = Router();

router.use(authenticate, authorize("teacher", "admin"));

router.get(
  "/schedule",
  validate({ query: scheduleQuerySchema }),
  recordController.getSchedule
);

router.get(
  "/",
  validate({ query: listRecordsQuerySchema }),
  recordController.listRecords
);

router.get(
  "/:id",
  validate({ params: idParamSchema }),
  recordController.getRecordById
);

router.post(
  "/",
  validate({ body: createRecordBodySchema }),
  recordController.createRecord
);

router.put(
  "/:id",
  validate({ params: idParamSchema, body: replaceRecordBodySchema }),
  recordController.replaceRecord
);

router.patch(
  "/:id",
  validate({ params: idParamSchema, body: patchRecordBodySchema }),
  recordController.updateRecord
);

router.delete(
  "/:id",
  validate({ params: idParamSchema }),
  recordController.deleteRecord
);

module.exports = router;
