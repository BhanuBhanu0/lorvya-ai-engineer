
import express from "express";
import path from "node:path";
import { rateLimit } from "express-rate-limit";

import { runAgent } from "../agent/agent";
import fs from "node:fs";
import { runTests } from "../tools/testRunner";
import authRoutes from "../auth/authRoutes";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../auth/authMiddleware";
import { getUserWorkspace } from "./workspaceManager";
import { scanProject } from "../tools/projectScanner";
import { runLocalProjectTests } from "../tools/localProjectTestRunner";
import { uploadHandler } from "./uploadHandler";
import {
  listConversations,
  getConversation,
  saveConversation,
  deleteConversation,
  type ConversationMessage,
} from "./conversationStore";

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


/* Local development project information â€” loopback only */
app.get("/api/local-project", (req, res) => {
  const remoteAddress = req.socket.remoteAddress ?? "";
  const isLoopback = [
    "127.0.0.1",
    "::1",
    "::ffff:127.0.0.1",
  ].includes(remoteAddress);

  const host = (req.hostname ?? "").toLowerCase();

  if (!isLoopback || !["localhost", "127.0.0.1", "::1"].includes(host)) {
    return res.status(403).json({
      success: false,
      error: "Local project information is available only on this computer.",
    });
  }

  try {
    const projectPath = path.resolve(process.cwd());
    const packageFile = path.join(projectPath, "package.json");
    const testsPath = path.join(projectPath, "tests");

    const files = scanProject(projectPath).filter(
      (item) => item.type === "file",
    ).length;

    const testFiles = fs.existsSync(testsPath)
      ? fs.readdirSync(testsPath, { withFileTypes: true }).filter(
          (entry) =>
            entry.isFile() &&
            /\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs)$/i.test(entry.name),
        ).length
      : 0;

    res.setHeader("Cache-Control", "no-store");

    return res.json({
      success: true,
      name: path.basename(projectPath),
      path: projectPath,
      fileCount: files,
      testFileCount: testFiles,
      status: fs.existsSync(packageFile) ? "Ready" : "Setup needed",
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: "Could not read local project information.",
    });
  }
});
/* Local development project file listing — loopback only */
app.get("/api/local-project/files", (req, res) => {
  const remoteAddress = req.socket.remoteAddress ?? "";
  const isLoopback = [
    "127.0.0.1",
    "::1",
    "::ffff:127.0.0.1",
  ].includes(remoteAddress);

  const host = (req.hostname ?? "").toLowerCase();

  if (!isLoopback || !["localhost", "127.0.0.1", "::1"].includes(host)) {
    return res.status(403).json({
      success: false,
      error: "Local project files are available only on this computer.",
    });
  }

  try {
    const projectPath = path.resolve(process.cwd());
    const files = scanProject(projectPath).map((item) => ({
      name: item.name,
      path: path.relative(projectPath, item.path).split(path.sep).join("/"),
      type: item.type,
    }));

    res.setHeader("Cache-Control", "no-store");

    return res.json({
      success: true,
      project: path.basename(projectPath),
      files,
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: "Could not read local project files.",
    });
  }
});
/* Local development project read-only file preview — loopback only */
app.get("/api/local-project/read", (req, res) => {
  const remoteAddress = req.socket.remoteAddress ?? "";
  const isLoopback = [
    "127.0.0.1",
    "::1",
    "::ffff:127.0.0.1",
  ].includes(remoteAddress);

  const host = (req.hostname ?? "").toLowerCase();

  if (!isLoopback || !["localhost", "127.0.0.1", "::1"].includes(host)) {
    return res.status(403).json({
      success: false,
      error: "Local project preview is available only on this computer.",
    });
  }

  try {
    const requestedPath = req.query.path;

    if (typeof requestedPath !== "string" || !requestedPath.trim()) {
      return res.status(400).json({
        success: false,
        error: "A relative file path is required.",
      });
    }

    const parts = requestedPath.split(/[\\/]+/);

    if (
      path.isAbsolute(requestedPath) ||
      parts.some((part) => !part || part === "." || part === "..")
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid project file path.",
      });
    }

    const blockedNames = new Set([
      ".env",
      ".env.example",
      "users.json",
      "sessions.json",
      ".agent-history.json",
      ".agent-memory.json",
    ]);

    if (parts.some((part) =>
      part.startsWith(".env.") ||
      blockedNames.has(part) ||
      /\.(pem|key|p12|pfx)$/i.test(part) ||
      part === "id_rsa" ||
      part === "id_ed25519" ||
      part === ".git"
    )) {
      return res.status(403).json({
        success: false,
        error: "This file is not available for preview.",
      });
    }

    const projectRoot = fs.realpathSync(path.resolve(process.cwd()));
    const targetPath = path.resolve(projectRoot, ...parts);
    const relativePath = path.relative(projectRoot, targetPath);

    if (
      !relativePath ||
      relativePath === ".." ||
      relativePath.startsWith(".." + path.sep) ||
      path.isAbsolute(relativePath)
    ) {
      return res.status(400).json({
        success: false,
        error: "File path is outside the local project.",
      });
    }

    let currentPath = projectRoot;

    for (const part of parts) {
      currentPath = path.join(currentPath, part);

      if (!fs.existsSync(currentPath)) {
        return res.status(404).json({
          success: false,
          error: "File not found.",
        });
      }

      const stats = fs.lstatSync(currentPath);

      if (stats.isSymbolicLink()) {
        return res.status(403).json({
          success: false,
          error: "Symbolic links cannot be previewed.",
        });
      }
    }

    const stats = fs.statSync(targetPath);

    if (!stats.isFile()) {
      return res.status(400).json({
        success: false,
        error: "Only regular files can be previewed.",
      });
    }

    const MAX_PREVIEW_BYTES = 256 * 1024;

    if (stats.size > MAX_PREVIEW_BYTES) {
      return res.status(413).json({
        success: false,
        error: "File is too large for preview (maximum 256 KB).",
      });
    }

    const buffer = fs.readFileSync(targetPath);

    if (buffer.includes(0)) {
      return res.status(415).json({
        success: false,
        error: "Binary files cannot be previewed as text.",
      });
    }

    res.setHeader("Cache-Control", "no-store");

    return res.json({
      success: true,
      path: relativePath.split(path.sep).join("/"),
      name: path.basename(targetPath),
      size: buffer.length,
      content: buffer.toString("utf8"),
      readOnly: true,
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: "Could not read the requested project file.",
    });
  }
});
/* Local development project read-only file preview — loopback only */
app.get("/api/local-project/read", (req, res) => {
  const remoteAddress = req.socket.remoteAddress ?? "";
  const isLoopback = [
    "127.0.0.1",
    "::1",
    "::ffff:127.0.0.1",
  ].includes(remoteAddress);

  const host = (req.hostname ?? "").toLowerCase();

  if (!isLoopback || !["localhost", "127.0.0.1", "::1"].includes(host)) {
    return res.status(403).json({
      success: false,
      error: "Local project preview is available only on this computer.",
    });
  }

  try {
    const requestedPath = req.query.path;

    if (typeof requestedPath !== "string" || !requestedPath.trim()) {
      return res.status(400).json({
        success: false,
        error: "A relative file path is required.",
      });
    }

    const parts = requestedPath.split(/[\\/]+/);

    if (
      path.isAbsolute(requestedPath) ||
      parts.some((part) => !part || part === "." || part === "..")
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid project file path.",
      });
    }

    const blockedNames = new Set([
      ".env",
      ".env.example",
      "users.json",
      "sessions.json",
      ".agent-history.json",
      ".agent-memory.json",
    ]);

    if (parts.some((part) =>
      part.startsWith(".env.") ||
      blockedNames.has(part) ||
      /\.(pem|key|p12|pfx)$/i.test(part) ||
      part === "id_rsa" ||
      part === "id_ed25519" ||
      part === ".git"
    )) {
      return res.status(403).json({
        success: false,
        error: "This file is not available for preview.",
      });
    }

    const projectRoot = fs.realpathSync(path.resolve(process.cwd()));
    const targetPath = path.resolve(projectRoot, ...parts);
    const relativePath = path.relative(projectRoot, targetPath);

    if (
      !relativePath ||
      relativePath === ".." ||
      relativePath.startsWith(".." + path.sep) ||
      path.isAbsolute(relativePath)
    ) {
      return res.status(400).json({
        success: false,
        error: "File path is outside the local project.",
      });
    }

    let currentPath = projectRoot;

    for (const part of parts) {
      currentPath = path.join(currentPath, part);

      if (!fs.existsSync(currentPath)) {
        return res.status(404).json({
          success: false,
          error: "File not found.",
        });
      }

      const stats = fs.lstatSync(currentPath);

      if (stats.isSymbolicLink()) {
        return res.status(403).json({
          success: false,
          error: "Symbolic links cannot be previewed.",
        });
      }
    }

    const stats = fs.statSync(targetPath);

    if (!stats.isFile()) {
      return res.status(400).json({
        success: false,
        error: "Only regular files can be previewed.",
      });
    }

    const MAX_PREVIEW_BYTES = 256 * 1024;

    if (stats.size > MAX_PREVIEW_BYTES) {
      return res.status(413).json({
        success: false,
        error: "File is too large for preview (maximum 256 KB).",
      });
    }

    const buffer = fs.readFileSync(targetPath);

    if (buffer.includes(0)) {
      return res.status(415).json({
        success: false,
        error: "Binary files cannot be previewed as text.",
      });
    }

    res.setHeader("Cache-Control", "no-store");

    return res.json({
      success: true,
      path: relativePath.split(path.sep).join("/"),
      name: path.basename(targetPath),
      size: buffer.length,
      content: buffer.toString("utf8"),
      readOnly: true,
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: "Could not read the requested project file.",
    });
  }
});
/* Local development project test runner — loopback only */
app.post("/api/local-project/run-tests", async (req, res) => {
  const remoteAddress = req.socket.remoteAddress ?? "";
  const isLoopback = [
    "127.0.0.1",
    "::1",
    "::ffff:127.0.0.1",
  ].includes(remoteAddress);

  const host = (req.hostname ?? "").toLowerCase();

  if (!isLoopback || !["localhost", "127.0.0.1", "::1"].includes(host)) {
    return res.status(403).json({
      success: false,
      error: "Local project actions are available only on this computer.",
    });
  }

  try {
    const result = await runLocalProjectTests();
    res.setHeader("Cache-Control", "no-store");
    return res.json({ success: true, result });
  } catch {
    return res.status(500).json({
      success: false,
      error: "Could not run local project tests.",
    });
  }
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

/* Authenticated conversation history */
app.get("/api/conversations", requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }

    const conversations = listConversations(req.userId).map(
      ({ id, title, createdAt, updatedAt, messages }) => ({
        id, title, createdAt, updatedAt, messageCount: messages.length,
      })
    );
    return res.json({ success: true, conversations });
  } catch (error) {
    console.error("Conversation list failed:", error instanceof Error ? error.message : "Unknown error.");
    return res.status(500).json({ success: false, error: "Could not load conversations." });
  }
});

app.get("/api/conversations/:id", requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }
    const conversationId = req.params.id;
    if (typeof conversationId !== "string") {
      return res.status(400).json({ success: false, error: "Invalid conversation ID." });
    }

    const conversation = getConversation(req.userId, conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, error: "Conversation not found." });
    }

    const { id, title, messages, createdAt, updatedAt } = conversation;
    return res.json({ success: true, conversation: { id, title, messages, createdAt, updatedAt } });
  } catch (error) {
    console.error("Conversation load failed:", error instanceof Error ? error.message : "Unknown error.");
    return res.status(500).json({ success: false, error: "Could not load conversation." });
  }
});

app.post("/api/conversations", requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }

    const body = req.body ?? {};
    if (
      !Array.isArray(body.messages) ||
      body.messages.length > 200 ||
      body.messages.some((item: unknown) => {
        if (!item || typeof item !== "object") return true;
        const message = item as { role?: unknown; content?: unknown; createdAt?: unknown };
        return (
          (message.role !== "user" && message.role !== "assistant") ||
          typeof message.content !== "string" ||
          message.content.length > 10000 ||
          (message.createdAt !== undefined &&
            (typeof message.createdAt !== "string" ||
              Number.isNaN(Date.parse(message.createdAt))))
        );
      }) ||
      (body.id !== undefined && typeof body.id !== "string") ||
      (body.title !== undefined && typeof body.title !== "string")
    ) {
      return res.status(400).json({ success: false, error: "Invalid conversation data." });
    }

    const messages: ConversationMessage[] = body.messages.map((item: {
      role: "user" | "assistant";
      content: string;
      createdAt?: string;
    }) => ({
      role: item.role,
      content: item.content,
      createdAt: item.createdAt ?? new Date().toISOString(),
    }));

    const conversation = saveConversation(req.userId, {
      id: body.id,
      title: body.title,
      messages,
    });

    const { id, title, createdAt, updatedAt } = conversation;
    return res.status(body.id ? 200 : 201).json({
      success: true,
      conversation: { id, title, createdAt, updatedAt, messages: conversation.messages },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Conversation not found.") {
      return res.status(404).json({ success: false, error: "Conversation not found." });
    }
    if (error instanceof Error && error.message === "Conversation limit reached.") {
      return res.status(409).json({ success: false, error: error.message });
    }
    console.error("Conversation save failed:", error instanceof Error ? error.message : "Unknown error.");
    return res.status(500).json({ success: false, error: "Could not save conversation." });
  }
});

app.delete("/api/conversations/:id", requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }
    const conversationId = req.params.id;
    if (typeof conversationId !== "string") {
      return res.status(400).json({ success: false, error: "Invalid conversation ID." });
    }

    const deleted = deleteConversation(req.userId, conversationId);
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Conversation not found." });
    }
    return res.json({ success: true });
  } catch (error) {
    console.error("Conversation deletion failed:", error instanceof Error ? error.message : "Unknown error.");
    return res.status(500).json({ success: false, error: "Could not delete conversation." });
  }
});
/* Authenticated project file uploads */
app.post("/api/upload", uploadRateLimit, ...uploadHandler);
/* Authenticated project test runner */
app.post(
  "/api/tools/run-tests",
  requireAuth,
  agentRateLimit,
  async (req: AuthenticatedRequest, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({
          success: false,
          error: "Authentication required.",
        });
      }

      const projectPath = getUserWorkspace(req.userId);
      const packageFile = path.join(projectPath, "package.json");

      if (
        !fs.existsSync(projectPath) ||
        !fs.statSync(projectPath).isDirectory() ||
        !fs.existsSync(packageFile) ||
        !fs.statSync(packageFile).isFile()
      ) {
        return res.status(400).json({
          success: false,
          error: "No project package.json found in your workspace. Upload or create a project first.",
        });
      }

      const rawResult = await runTests(projectPath);
      let result: unknown;

      try {
        result = JSON.parse(rawResult);
      } catch {
        return res.status(500).json({
          success: false,
          error: "The test runner returned an invalid response.",
        });
      }

      return res.json({ success: true, result });
    } catch (error) {
      console.error(
        "Project test request failed:",
        error instanceof Error ? error.message : "Unknown server error.",
      );
      return res.status(500).json({
        success: false,
        error: "Could not run project tests.",
      });
    }
  },
);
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


/* Authenticated, workspace-isolated generated-app preview files */
app.get(
  "/api/preview/:appId/:filename",
  requireAuth,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId;
      const appId = String(req.params.appId ?? "");
      const filename = String(req.params.filename ?? "");

      if (!userId) {
        res.status(401).json({ error: "Authentication required." });
        return;
      }

      if (!/^app-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/.test(appId)) {
        res.status(400).json({ error: "Invalid app ID." });
        return;
      }

      const contentTypes: Record<string, string> = {
        "index.html": "text/html; charset=utf-8",
        "style.css": "text/css; charset=utf-8",
        "script.js": "text/javascript; charset=utf-8",
      };

      if (!Object.prototype.hasOwnProperty.call(contentTypes, filename)) {
        res.status(400).json({ error: "Unsupported preview filename." });
        return;
      }

      const workspace = getUserWorkspace(userId);
      const workspaceReal = fs.realpathSync(workspace);
      const generatedRoot = path.resolve(workspaceReal, "generated-apps");

      if (!fs.existsSync(generatedRoot) || fs.lstatSync(generatedRoot).isSymbolicLink()) {
        res.status(404).json({ error: "Generated app not found." });
        return;
      }

      const generatedReal = fs.realpathSync(generatedRoot);
      if (path.dirname(generatedReal) !== workspaceReal) {
        res.status(403).json({ error: "Preview path rejected." });
        return;
      }

      const appDirectory = path.resolve(generatedReal, appId);
      if (path.dirname(appDirectory) !== generatedReal || !fs.existsSync(appDirectory)) {
        res.status(404).json({ error: "Generated app not found." });
        return;
      }

      const appStats = fs.lstatSync(appDirectory);
      if (appStats.isSymbolicLink() || !appStats.isDirectory()) {
        res.status(403).json({ error: "Preview path rejected." });
        return;
      }

      const appReal = fs.realpathSync(appDirectory);
      if (path.dirname(appReal) !== generatedReal) {
        res.status(403).json({ error: "Preview path rejected." });
        return;
      }

      const filePath = path.resolve(appReal, filename);
      if (path.dirname(filePath) !== appReal || !fs.existsSync(filePath)) {
        res.status(404).json({ error: "Preview file not found." });
        return;
      }

      const fileStats = fs.lstatSync(filePath);
      if (fileStats.isSymbolicLink() || !fileStats.isFile()) {
        res.status(403).json({ error: "Preview file rejected." });
        return;
      }

      const fileReal = fs.realpathSync(filePath);
      if (path.dirname(fileReal) !== appReal) {
        res.status(403).json({ error: "Preview file rejected." });
        return;
      }

      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Referrer-Policy", "no-referrer");
      res.type(contentTypes[filename]).send(fs.readFileSync(fileReal, "utf8"));
    } catch {
      res.status(404).json({ error: "Preview file unavailable." });
    }
  }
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


