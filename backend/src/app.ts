import "dotenv/config";
import express from "express";
import cors from "cors";
import reviewRoutes from "./routes/reviewRoutes.js";

const app = express();

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || "http://localhost:5173",
  })
);

app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "ai-code-review-copilot-backend",
    ollamaBaseUrl:
      process.env.OLLAMA_BASE_URL || "https://dev-ollama.guidizy.com",
    model: process.env.OLLAMA_MODEL || "qwen3",
  });
});

app.use("/api/reviews", reviewRoutes);

export default app;