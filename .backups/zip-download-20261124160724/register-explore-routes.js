"use strict";

const exploreConfig = require("../shared/explore-config");
const exploreService = require("./explore-service");

function extractUserId(req) {
  return (
    req.headers["x-lorvya-user"] ||
    (req.user && (req.user.email || req.user.id)) ||
    (req.query && req.query.userId) ||
    (req.body && req.body.userId) ||
    ""
  );
}

function registerExploreRoutes(app) {
  if (!app || typeof app.get !== "function" || app.__lorvyaExploreRoutesRegistered) return;
  app.__lorvyaExploreRoutesRegistered = true;

  // Serve validated image thumbnails safely
  app.get("/api/explore/thumbnails/:file", (req, res) => {
    const filePath = exploreService.resolveThumbnailFile(req.params.file);
    if (!filePath) return res.status(404).end();
    return res.sendFile(filePath);
  });

  // Public gallery metadata + user role & eligible projects
  app.get("/api/explore/meta", (req, res) => {
    const userId = extractUserId(req);
    res.json({
      ok: true,
      categories: exploreConfig.CATEGORIES,
      statuses: exploreConfig.STATUSES,
      isAdmin: exploreService.isAuthorizedAdmin(userId),
      eligibleProjects: exploreService.getEligibleProjectsForUser(userId || "guest@lorvya.local")
    });
  });

  // Register a LORVYA-built project so ownership can be verified for Explore submission
  app.post("/api/explore/register-project", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.registerUserProjectRecord(userId, req.body || {});
    return res.status(result.status || 200).json(result);
  });

  // Public Explore listing (Approved projects only)
  app.get("/api/explore/projects", (req, res) => {
    const userId = extractUserId(req);
    return res.json(exploreService.listPublicApprovedProjects(req.query || {}, userId));
  });

  // Single project details (Approved only for public; owners/admins can inspect their own)
  app.get("/api/explore/projects/:id", (req, res) => {
    const userId = extractUserId(req);
    const sessionKey = req.headers["x-lorvya-session"] || req.ip || "anon";
    const result = exploreService.getProjectDetails(req.params.id, userId, sessionKey);
    return res.status(result.status || 200).json(result);
  });

  // Submit project (enters Pending Review; never immediately public)
  app.post("/api/explore/submissions", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.submitProject(userId, req.body || {});
    return res.status(result.status || 200).json(result);
  });

  // Creator's own submissions
  app.get("/api/explore/my-submissions", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.getOwnSubmissions(userId);
    return res.status(result.status || 200).json(result);
  });

  // Update, resubmit, or withdraw own submission
  app.patch("/api/explore/my-submissions/:id", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.updateOwnSubmission(userId, req.params.id, req.body || {});
    return res.status(result.status || 200).json(result);
  });

  // Like / Unlike approved project
  app.post("/api/explore/projects/:id/like", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.toggleLike(userId, req.params.id);
    return res.status(result.status || 200).json(result);
  });

  // Report approved project
  app.post("/api/explore/projects/:id/report", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.reportProject(userId, req.params.id, req.body && req.body.reason);
    return res.status(result.status || 200).json(result);
  });

  // Protected Admin Moderation Queue
  app.get("/api/explore/admin/submissions", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.listAdminSubmissions(userId);
    return res.status(result.status || 200).json(result);
  });

  // Protected Admin Review Decision (Approve, Reject, Request Changes, Remove, Feature)
  app.post("/api/explore/admin/submissions/:id/review", (req, res) => {
    const userId = extractUserId(req);
    const result = exploreService.reviewSubmission(userId, req.params.id, req.body || {});
    return res.status(result.status || 200).json(result);
  });
}

module.exports = { registerExploreRoutes };