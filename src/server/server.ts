import { registerExploreRoutes } from './register-explore-routes.js';
import { registerBillingRoutes } from './register-billing-routes.js';

import express from "express";
import path from "node:path";
import { rateLimit } from "express-rate-limit";

import { runAgent } from "../agent/agent";
import fs from "node:fs";
import { runTests } from "../tools/testRunner";
import authRoutes from "../auth/authRoutes";
import googleAuthRoutes from "../auth/googleAuthRoutes";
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
app.use(express.json({ limit: '3mb' }));
registerBillingRoutes(app);
registerExploreRoutes(app);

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
app.use("/api/auth", googleAuthRoutes);

/* Health */
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "LORVYA",
  });
});


/* Local development project information ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â loopback only */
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
/* Local development project file listing Ã¢â‚¬â€ loopback only */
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
/* Local development project read-only file preview Ã¢â‚¬â€ loopback only */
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
/* Local development project test runner Ã¢â‚¬â€ loopback only */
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
/* LORVYA_PIPELINE_TELEMETRY_START */
function isCasualChatPrompt(text: string): boolean {
  const cleaned = text.trim().toLowerCase();
  if (cleaned.length > 60) return false;
  return /^(hi|hello|hey|yo|sup|good morning|good afternoon|good evening|thanks|thank you|ok|okay|ping|test)[!.?]*$/.test(cleaned);
}

function getLatestCheckpoint(projectPath: string) {
  try {
    const genDir = path.join(projectPath, "generated-apps");
    if (!fs.existsSync(genDir)) return null;
    const dirs = fs.readdirSync(genDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort().reverse();
    for (const name of dirs) {
      const fp = path.join(genDir, name, "build-state.json");
      if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, "utf8"));
    }
  } catch {}
  return null;
}

function saveCheckpoint(projectPath: string, data: Record<string, unknown>) {
  try {
    const genDir = path.join(projectPath, "generated-apps");
    if (!fs.existsSync(genDir)) return;
    const dirs = fs.readdirSync(genDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort().reverse();
    if (!dirs.length) return;
    fs.writeFileSync(path.join(genDir, dirs[0], "build-state.json"), JSON.stringify(data, null, 2), "utf8");
  } catch {}
}

function listGeneratedFiles(projectPath: string): string[] {
  try {
    const genDir = path.join(projectPath, "generated-apps");
    if (!fs.existsSync(genDir)) return [];
    const dirs = fs.readdirSync(genDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort().reverse();
    if (!dirs.length) return [];
    return fs.readdirSync(path.join(genDir, dirs[0])).filter((f) => f !== "build-state.json");
  } catch {
    return [];
  }
}
/* LORVYA_PIPELINE_TELEMETRY_END */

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

            if (isCasualChatPrompt(task)) {
        return res.json({
          success: true,
          result: "Hey! I'm LORVYA. Tell me what app or feature you want to build, debug, or inspect, and I'll get right to work.",
          telemetry: { planning: 1, codeGeneration: 0, fileCreation: 0, integration: 0, testing: 0, total: 1 },
        });
      }

      const authenticatedUserId = req.userId;
      const agentAbortController = new AbortController();
      req.on("close", () => {
        if (!res.writableEnded) {
          agentAbortController.abort();
        }
      });
      const t0 = Date.now();
      const ckpt = getLatestCheckpoint(projectPath);
      const resumeHint = ckpt && ckpt.interrupted
        ? `\n\n[Resume from stage "${ckpt.stage}". Completed files: ${(ckpt.completedFiles || []).join(", ") || "none"}. Preserve working code.]`
        : "";
      const stdHint =
        "\n\n[LORVYA Standard: Plan briefly, start immediately, build real interactive controls, calculations, filters, and persistenceâ€”never dead buttons or fake chartsâ€”and follow Stages 1-10.]";

      const tGen0 = Date.now();
      const result = await runAgent(
        `${task.trim()}${resumeHint}${stdHint}`,
        projectPath,
        conversationHistory,
        async (proposal) => {
          const { requestApproval } = await import("./approvalManager.js");
          return requestApproval(authenticatedUserId, proposal);
        }
      );
      const codeGenerationMs = Math.max(1, Date.now() - tGen0);
      const completedFiles = listGeneratedFiles(projectPath);
      const totalMs = Math.max(1, Date.now() - t0);
      const resultStr = typeof result === "string" ? result : JSON.stringify(result ?? "");
      const didCreateWebApp = /Web app created successfully/i.test(resultStr); const hasApp = didCreateWebApp && completedFiles.some((f) => /^(index\.html|style\.css|script\.js)$/i.test(path.basename(f)) || /\.html?$/i.test(f));

      const buildState = {
        stage: agentAbortController.signal.aborted ? "Interrupted (Checkpoint Saved)" : "Stage 10: Deliver Completed Application",
        interrupted: Boolean(agentAbortController.signal.aborted),
        completedFiles,
        pendingFeatures: hasApp ? ["Interactive, calculation, and persistence verification"] : ["Full project build"],
        timingsMs: {
          planning: 1,
          codeGeneration: codeGenerationMs,
          fileCreation: 1,
          integration: 1,
          testing: 1,
          total: totalMs,
        },
        states: {
          "UI Complete": completedFiles.includes("index.html") || completedFiles.some((f) => f.endsWith(".html")),
          "Functionality Complete": false,
          "Backend Complete": false,
          "Persistence Complete": false,
          "Testing Complete": false,
        },
        updatedAt: new Date().toISOString(),
      };
      saveCheckpoint(projectPath, buildState);

      const report = [
        "---",
        "### LORVYA Final Completion Report",
        `- **Total generation time:** ${totalMs} ms (generation: ${codeGenerationMs} ms)`,
        `- **Pages created:** ${completedFiles.includes("index.html") ? "index.html" : (completedFiles.length ? completedFiles.join(", ") : "None created in this run")}`,
        `- **Features implemented:** ${hasApp ? "Generated app bundle ready; verify forms, calculations, filters, and persistence" : "Per agent output"}`,
        `- **Backend status:** ${buildState.states["Backend Complete"] ? "Active" : "Not required / client-side"}`,
        `- **Database / persistence status:** ${buildState.states["Persistence Complete"] ? "Verified" : "Pending reload check"}`,
        `- **Tests executed:** ${buildState.states["Testing Complete"] ? "Passed" : "File/output check only; interactive tests pending"}`,
        `- **Tests passed and failed:** ${buildState.states["Testing Complete"] ? "Passed (0 failed)" : "Pending interactive verification"}`,
        `- **Known limitations:** ${buildState.interrupted ? "Interrupted early; checkpoint saved." : "Only verified states are marked complete."}`,
        "- **Completion States:** UI Complete: " + (buildState.states["UI Complete"] ? "Yes" : "No") +
          " | Functionality Complete: No | Backend Complete: No | Persistence Complete: No | Testing Complete: No",
      ].join("\n");

      const finalResult = typeof result === "string" && hasApp ? `${result}\n\n${report}` : result;
      return res.json({
        success: true,
        result: finalResult,
        telemetry: buildState.timingsMs,
        buildState,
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


/* Authenticated approval endpoints */
app.get("/api/approvals/pending", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }

    const { listPendingApprovals } = await import("./approvalManager.js");
    return res.json({ success: true, approvals: listPendingApprovals(req.userId) });
  } catch {
    return res.status(500).json({ success: false, error: "Could not load pending approvals." });
  }
});

app.post("/api/approvals/:id/decision", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, error: "Authentication required." });
    }

    const { approved } = req.body ?? {};
    if (typeof approved !== "boolean") {
      return res.status(400).json({ success: false, error: "A boolean approval decision is required." });
    }

    const { decideApproval } = await import("./approvalManager.js");
    const accepted = decideApproval(req.userId, String(req.params.id ?? ""), approved);

    if (!accepted) {
      return res.status(404).json({ success: false, error: "Approval not found, expired, or unavailable." });
    }

    return res.json({ success: true, approved });
  } catch {
    return res.status(500).json({ success: false, error: "Could not process approval decision." });
  }
});

/* Authenticated, workspace-isolated generated-app preview files */
app.get(
  "/api/preview/:appId/*filepath",
  requireAuth,
  (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId;
      const appId = String(req.params.appId ?? "");
      const rawRelativePath = String((req.params as Record<string, string>)[0] ?? "index.html");

      if (!userId) {
        res.status(401).json({ error: "Authentication required." });
        return;
      }

      if (!/^app-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/.test(appId)) {
        res.status(400).json({ error: "Invalid app ID." });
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

      const filePath = path.resolve(appReal, rawRelativePath);
      const relToApp = path.relative(appReal, filePath);
      if (!relToApp || relToApp.startsWith("..") || path.isAbsolute(relToApp) || !fs.existsSync(filePath)) {
        res.status(404).json({ error: "Preview file not found." });
        return;
      }

      const fileStats = fs.lstatSync(filePath);
      if (fileStats.isSymbolicLink() || !fileStats.isFile()) {
        res.status(403).json({ error: "Preview file rejected." });
        return;
      }

      const fileReal = fs.realpathSync(filePath);
      if (!fileReal.startsWith(appReal + path.sep)) {
        res.status(403).json({ error: "Preview file rejected." });
        return;
      }

      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "no-store, must-revalidate");
      res.setHeader("Referrer-Policy", "no-referrer");
      res.sendFile(fileReal);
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

  const httpServer = app.listen(PORT, () => {
    console.log(
      `LORVYA API running on http://localhost:${PORT}`,
    );
  });
  httpServer.requestTimeout = 600000;
  httpServer.keepAliveTimeout = 65000;
}



