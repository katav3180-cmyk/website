const dns = require("dns");
const mongoose = require("mongoose");

async function connectDB(uri) {
  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    return mongoose.connection;
  } catch (err) {
    // На Windows локальний DNS роутера часто блокує SRV-запити для mongodb+srv://
    const isSrvDnsError =
      uri.startsWith("mongodb+srv://") &&
      err &&
      typeof err.message === "string" &&
      (err.message.includes("querySrv") || err.code === "ECONNREFUSED");

    if (!isSrvDnsError) {
      throw err;
    }

    dns.setServers(["1.1.1.1", "8.8.8.8"]);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    return mongoose.connection;
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
};
