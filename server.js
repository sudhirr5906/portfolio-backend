import app from "./src/app.js";
import { connectDB, disconnectDB } from "./src/config/db.js";
import { env, validateEnv } from "./src/config/env.js";
import { recoverInterruptedMigrations } from "./src/services/migration.service.js";

validateEnv();

let server;

const startServer = async () => {
  try {
    await connectDB();
    await recoverInterruptedMigrations();
    server = app.listen(env.PORT, () => {
      console.log(
        `Portfolio API server running on port ${env.PORT} (${env.NODE_ENV})`
      );
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason instanceof Error ? reason.message : reason);
  shutdown("unhandledRejection");
});
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error.message);
  shutdown("uncaughtException");
});

startServer();
