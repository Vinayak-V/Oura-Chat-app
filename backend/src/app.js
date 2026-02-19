import express from "express";
import cors from "cors";
import morgan from "morgan";

import { authRouter } from "./routes/auth.routes.js";
import { chatRouter } from "./routes/chat.routes.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true
    })
  );
  app.use(express.json());
  app.use(morgan("dev"));

  app.get("/health", (req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRouter);
  app.use("/api/chat", chatRouter);

  // Basic error handler (kept simple for beginners)
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(err.status || 500).json({
      message: err.message || "Server error"
    });
  });

  return app;
}


