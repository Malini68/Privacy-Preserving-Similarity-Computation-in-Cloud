import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDb } from "./config/db.js";
import { createCryptoClient } from "./services/cryptoClient.js";
import { authMiddleware } from "./middleware/auth.js";
import { authRoutes } from "./routes/auth.js";
import { apiRoutes } from "./routes/api.js";
import { connectRoutes } from "./routes/connect.js";


const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/css_privacy";
const JWT_SECRET = process.env.JWT_SECRET || "dev-insecure-change-me";
const CRYPTO_SERVICE_URL = process.env.CRYPTO_SERVICE_URL || "http://127.0.0.1:5050";

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "2mb" }));

const crypto = createCryptoClient(CRYPTO_SERVICE_URL);
const auth = authMiddleware(JWT_SECRET);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "backend" });
});

const authRouter = authRoutes({ jwtSecret: JWT_SECRET });
// Spec: /register and /login; also available under /api/*
app.use(authRouter);
app.use("/api", authRouter);

app.use("/api", apiRoutes({ crypto, authMiddleware: auth }));
app.use("/api/connect", connectRoutes({ authMiddleware: auth }));

async function main() {
  await connectDb(MONGODB_URI);
  app.listen(PORT, () => {
    console.log(`Backend listening on http://127.0.0.1:${PORT}`);
    console.log(`Crypto service: ${CRYPTO_SERVICE_URL}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
