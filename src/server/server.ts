import express from "express";
import path from "path";
import { runAgent } from "../agent/agent";
import authRoutes from "../auth/authRoutes";

const app = express();

app.use(express.json());

const webPath = path.join(
  process.cwd(),
  "src/web"
);

app.use(express.static(webPath));

app.get("/", (_req, res) => {
  res.sendFile(
    path.join(webPath, "index.html")
  );
});

/* Authentication */

app.use(
  "/api/auth",
  authRoutes
);

/* Health */

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "AI Software Engineer"
  });
});

/* AI Agent */

app.post("/api/agent", async (req, res) => {
  try {
    const { task, projectPath } = req.body;

    if (
      typeof task !== "string" ||
      typeof projectPath !== "string"
    ) {
      return res.status(400).json({
        error:
          "task and projectPath must both be strings."
      });
    }

    const result = await runAgent(
      task,
      projectPath
    );

    return res.json({
      success: true,
      result
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unknown server error.";

    return res.status(500).json({
      success: false,
      error: message
    });
  }
});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(
    `AI Software Engineer API running on http://localhost:${PORT}`
  );
});