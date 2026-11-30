
import express from "express";
import path from "node:path";
import { rateLimit } from "express-rate-limit";

import { runAgent } from "../agent/agent";
import authRoutes from "../auth/authRoutes";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../auth/authMiddleware";
import { getUserWorkspace } from "./workspaceManager";
import { uploadHandler } from "./uploadHandler";

const app = express();

const MAX_TASK_LENGTH = 10_000;

app.disable("x-powered-by");

app.use(express.json({ limit: "1mb" }));

const webPath = path.join(process.cwd(), "src/web");

app.use(express.static(webPath));

app.get("/", (_req, res) => {
  res.sendFile(path.join(webPath, "index.html"));
});

/* Authentication */
app.use("/api/auth", authRoutes);

/* Health */
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "LORVYA",
  });
});


/* Agent request rate limiter */
const agentRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many agent requests. Please try again later.",
  },
});

/* Upload request rate limiter */
const uploadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many upload requests. Please try again later.",
  },
});

/* Authenticated project file uploads */
app.post("/api/upload", uploadRateLimit, ...uploadHandler);
/* AI Agent */
app.post(
  "/api/agent",
  requireAuth,
  agentRateLimit,
  async (req: AuthenticatedRequest, res) => {
    try {
      const { task } = req.body ?? {};

      if (
        typeof task !== "string" ||
        task.trim().length === 0
      ) {
        return res.status(400).json({
          success: false,
          error: "A non-empty task is required.",
        });
      }

      if (task.length > MAX_TASK_LENGTH) {
        return res.status(400).json({
          success: false,
          error: `Task must not exceed ${MAX_TASK_LENGTH} characters.`,
        });
      }

      if (!req.userId) {
        return res.status(401).json({
          success: false,
          error: "Authentication required.",
        });
      }

      // Always select the workspace using the authenticated user.
      // Never trust a project path supplied by the browser.
      const projectPath = getUserWorkspace(req.userId);

      const conversationHistory = Array.isArray(req.body?.history)

        ? req.body.history

            .filter((item: unknown): item is { role: "user" | "assistant"; content: string } => {

              if (!item || typeof item !== "object") return false;

              const entry = item as { role?: unknown; content?: unknown };

              return (

                (entry.role === "user" || entry.role === "assistant") &&

                typeof entry.content === "string" &&

                entry.content.length <= 4000

              );

            })

            .slice(-12)

        : [];

      const result = await runAgent(

        task.trim(),

        projectPath,

        conversationHistory

      );

      return res.json({
        success: true,
        result,
      });
    } catch (error) {
      console.error(
        "Agent request failed:",
        error instanceof Error
          ? error.message
          : "Unknown server error.",
      );

      return res.status(500).json({
        success: false,
        error: "The agent could not complete the request.",
      });
    }
  },
);

export default app;

// Start the server only when this file is run directly.
const entryFile = process.argv[1]
  ? path.resolve(process.argv[1])
  : "";

const currentFile = path.resolve(__filename);

if (entryFile === currentFile) {
  const PORT = Number(process.env.PORT) || 3000;

  app.listen(PORT, () => {
    console.log(
      `LORVYA API running on http://localhost:${PORT}`,
    );
  });
}
