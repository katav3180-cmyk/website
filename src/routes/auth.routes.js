const { Router } = require("express");
const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  registerBodySchema,
  loginBodySchema,
  updateMeBodySchema,
} = require("../validators/auth.validator");

const router = Router();

router.post(
  "/register",
  validate({ body: registerBodySchema }),
  authController.register
);

router.post("/login", validate({ body: loginBodySchema }), authController.login);

router.get("/me", authenticate, authController.getMe);

router.patch(
  "/me",
  authenticate,
  validate({ body: updateMeBodySchema }),
  authController.updateMe
);

module.exports = router;
