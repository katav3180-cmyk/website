const { Router } = require("express");
const userController = require("../controllers/user.controller");
const { authenticate, authorize } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { idParamSchema } = require("../validators/common.validator");
const {
  listUsersQuerySchema,
  patchUserBodySchema,
} = require("../validators/user.validator");

const router = Router();

router.use(authenticate, authorize("admin"));

router.get(
  "/",
  validate({ query: listUsersQuerySchema }),
  userController.listUsers
);

router.get(
  "/:id",
  validate({ params: idParamSchema }),
  userController.getUserById
);

router.patch(
  "/:id",
  validate({ params: idParamSchema, body: patchUserBodySchema }),
  userController.updateUser
);

router.delete(
  "/:id",
  validate({ params: idParamSchema }),
  userController.deleteUser
);

module.exports = router;
