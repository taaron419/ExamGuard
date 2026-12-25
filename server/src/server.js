require("dotenv").config();

const app = require("./app");
const { connectDatabase } = require("./config/database");

const port = Number(process.env.PORT) || 3000;

const start = async () => {
  await connectDatabase();

  const server = app.listen(port, () => {
    console.log(`ExamGuard API listening on port ${port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received; shutting down gracefully`);
    server.close(() => process.exit(0));
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
};

start().catch((error) => {
  console.error("ExamGuard API failed to start", error);
  process.exit(1);
});
