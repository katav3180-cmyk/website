const { Router } = require("express");
const authRoutes = require("./auth.routes");
const userRoutes = require("./user.routes");
const softwareRoutes = require("./software.routes");
const auditoryRoutes = require("./auditory.routes");
const recordRoutes = require("./record.routes");

const router = Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/software", softwareRoutes);
router.use("/auditories", auditoryRoutes);
router.use("/records", recordRoutes);

module.exports = router;
