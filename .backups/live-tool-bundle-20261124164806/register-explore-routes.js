"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync } = require("child_process");
const exploreConfig = require("../shared/explore-config");
const exploreService = require("./explore-service");

function extractUserId(req) {
  if (req.headers["x-lorvya-user"]) return req.headers["x-lorvya-user"];
  if (req.user && req.user.email) return req.user.email;
  if (req.user && req.user.id) return req.user.id;
  if (req.query && req.query.userId) return req.query.userId;
  if (req.body && req.body.userId) return req.body.userId;
  return "";
}

function registerExploreRoutes(app) {
  if (!app || typeof app.get !== "function" || app.__lorvyaExploreRoutesRegistered) return;
  app.__lorvyaExploreRoutesRegistered = true;

  app.get("/api/explore/thumbnails/:file", (req, res) => {
    const filePath = exploreService.resolveThumbnailFile(req.params.file);
    if (!filePath) return res.status(404).end();
    return res.sendFile(filePath);
  });

  app.get("/api/explore/meta", (req, res) => {
    const userId = extractUserId(req);
    res.json({
      ok: true,
      categories: exploreConfig.CATEGORIES,
      statuses: exploreConfig.STATUSES,
      isAdmin: exploreService.isAuthorizedAdmin(userId),
      eligibleProjects: exploreService.getEligibleProjectsForUser(userId ? userId : "guest@lorvya.local")
    });
  });

  app.post("/api/explore/register-project", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.registerUserProjectRecord(userId, req.body ? req.body : {});
    return res.status(result.status ? result.status : 200).json(result);
  });

  app.get("/api/explore/projects", (req, res) => {
    const userId = extractUserId(req);
    return res.json(exploreService.listPublicApprovedProjects(req.query ? req.query : {}, userId));
  });

  app.get("/api/explore/projects/:id", (req, res) => {
    const userId = extractUserId(req);
    const sessionKey = req.headers["x-lorvya-session"] ? req.headers["x-lorvya-session"] : (req.ip ? req.ip : "anon");
    const result = exploreService.getProjectDetails(req.params.id, userId, sessionKey);
    return res.status(result.status ? result.status : 200).json(result);
  });

  app.post("/api/explore/submissions", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.submitProject(userId, req.body ? req.body : {});
    return res.status(result.status ? result.status : 200).json(result);
  });

  app.get("/api/explore/my-submissions", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.getOwnSubmissions(userId);
    return res.status(result.status ? result.status : 200).json(result);
  });

  app.patch("/api/explore/my-submissions/:id", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.updateOwnSubmission(userId, req.params.id, req.body ? req.body : {});
    return res.status(result.status ? result.status : 200).json(result);
  });

  app.post("/api/explore/projects/:id/like", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.toggleLike(userId, req.params.id);
    return res.status(result.status ? result.status : 200).json(result);
  });

  app.post("/api/explore/projects/:id/report", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.reportProject(userId, req.params.id, req.body && req.body.reason);
    return res.status(result.status ? result.status : 200).json(result);
  });

  app.get("/api/explore/admin/submissions", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.listAdminSubmissions(userId);
    return res.status(result.status ? result.status : 200).json(result);
  });

  app.post("/api/explore/admin/submissions/:id/review", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.reviewSubmission(userId, req.params.id, req.body ? req.body : {});
    return res.status(result.status ? result.status : 200).json(result);
  });

  
  // Serve approved interactive tool directly so any user can run it in full browser mode
  app.get("/api/explore/live/:submissionId", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.getProjectDetails(req.params.submissionId, userId, req.ip || "anon");
    if (!result.ok || !result.project) {
      return res.status(result.status || 404).send("Tool not found or awaiting admin approval.");
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Security-Policy", "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: https:; frame-ancestors 'self';");
    return res.send(result.project.previewHtml || "<!doctype html><html><body><h3>No interactive HTML preview available.</h3></body></html>");
  });
  app.get("/api/explore/download/:projectId", (req, res) => {
    const rawId = String(req.params.projectId ? req.params.projectId : "").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!rawId) return res.status(400).json({ ok: false, error: "Invalid project ID." });

    const repoRoot = path.resolve(__dirname, "../..");
    const workspacesDir = path.join(repoRoot, "workspaces");
    let matchedDir = null;

    if (fs.existsSync(workspacesDir)) {
      for (const ws of fs.readdirSync(workspacesDir, { withFileTypes: true })) {
        if (!ws.isDirectory()) continue;
        const genDir = path.join(workspacesDir, ws.name, "generated-apps");
        if (!fs.existsSync(genDir)) continue;
        for (const appDir of fs.readdirSync(genDir, { withFileTypes: true })) {
          if (!appDir.isDirectory()) continue;
          const candidateId = `ws_${ws.name}_${appDir.name}`.replace(/[^a-zA-Z0-9_-]/g, "_");
          if (candidateId === rawId) {
            matchedDir = path.join(genDir, appDir.name);
            break;
          }
        }
        if (matchedDir) break;
      }
    }

    const tmpZip = path.join(os.tmpdir(), `${rawId}-${Date.now()}.zip`);

    try {
      if (matchedDir && matchedDir.startsWith(workspacesDir)) {
        execFileSync("powershell.exe", [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          `Compress-Archive -Path '${matchedDir.replace(/'/g, "''")}\\*' -DestinationPath '${tmpZip.replace(/'/g, "''")}' -Force`
        ]);
      } else {
        const userId = extractUserId(req) ? extractUserId(req) : "guest@lorvya.local";
        const eligible = exploreService.getEligibleProjectsForUser(userId);
        const found = eligible.find((p) => p.id === rawId);
        if (!found) return res.status(404).json({ ok: false, error: "Project archive not found." });

        const stageDir = path.join(os.tmpdir(), `stage-${rawId}-${Date.now()}`);
        fs.mkdirSync(stageDir, { recursive: true });
        if (found.previewHtml) {
          fs.writeFileSync(path.join(stageDir, "index.html"), found.previewHtml, "utf8");
        }
        fs.writeFileSync(
          path.join(stageDir, "README.md"),
          `# ${found.name}\n\n${found.description ? found.description : "Exported from LORVYA AI"}\n`,
          "utf8"
        );
        execFileSync("powershell.exe", [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          `Compress-Archive -Path '${stageDir.replace(/'/g, "''")}\\*' -DestinationPath '${tmpZip.replace(/'/g, "''")}' -Force`
        ]);
        fs.rmSync(stageDir, { recursive: true, force: true });
      }

      res.download(tmpZip, `${rawId}.zip`, () => {
        try { if (fs.existsSync(tmpZip)) fs.unlinkSync(tmpZip); } catch (_) {}
      });
    } catch (err) {
      try { if (fs.existsSync(tmpZip)) fs.unlinkSync(tmpZip); } catch (_) {}
      return res.status(500).json({ ok: false, error: "Failed to create ZIP archive." });
    }
  });
}

module.exports = { registerExploreRoutes };