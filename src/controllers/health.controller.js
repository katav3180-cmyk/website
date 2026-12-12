const mongoose = require("mongoose");
const { sendData } = require("../utils/response");

const READY_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

function getHealth(req, res) {
  const dbStateCode = mongoose.connection.readyState;
  const dbStatus = READY_STATES[dbStateCode] || "unknown";
  const isHealthy = dbStateCode === 1;

  return sendData(
    res,
    {
      status: isHealthy ? "ok" : "degraded",
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: dbStatus,
    },
    isHealthy ? 200 : 503
  );
}

module.exports = { getHealth };
