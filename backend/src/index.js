import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";

import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { registerSocketHandlers } from "./sockets/index.js";

dotenv.config();

const PORT = process.env.PORT || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/oura_chat";

async function bootstrap() {
  await connectDB(MONGODB_URI);

  const app = createApp();
  const server = http.createServer(app);

  // Socket.io server (real-time messaging)
  const io = new Server(server, {
    cors: {
      origin: CLIENT_ORIGIN,
      credentials: true
    }
  });

  registerSocketHandlers(io);

  server.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Fatal startup error:", err);
  process.exit(1);
});


