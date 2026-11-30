"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const cfg = require("../shared/explore-config");

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "community-explore.json");
const THUMB_DIR = path.join(DATA_DIR, "explore-thumbnails");
const PROJECTS_STORE_PATH = path.join(DATA_DIR, "projects.json");
const USERS_STORE_PATH = path.join(DATA_DIR, "users.json");

const rateBuckets = new Map();

function orVal(a, b) {
  return a ? a : b;
}

function anyTrue() {
  for (let i = 0; i < arguments.length; i += 1) {
    if (arguments[i]) return true;
  }
  return false;
}

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(THUMB_DIR)) fs.mkdirSync(THUMB_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(
      STORE_PATH,
      JSON.stringify({ submissions: [], reviews: [], interactions: [], reports: [], registeredProjects: [] }, null, 2),
      "utf8"
    );
  }
}

function readStore() {
  ensureDirs();
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
    return {
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      interactions: Array.isArray(parsed.interactions) ? parsed.interactions : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      registeredProjects: Array.isArray(parsed.registeredProjects) ? parsed.registeredProjects : []
    };
  } catch (_) {
    return { submissions: [], reviews: [], interactions: [], reports: [], registeredProjects: [] };
  }
}

function writeStore(data) {
  ensureDirs();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

function sanitizeUserId(raw) {
  const clean = String(orVal(raw, "")).trim().toLowerCase().replace(/[^a-z0-9@._-]/g, "");
  return clean ? clean : null;
}

function checkRateLimit(key, limitPerMinute) {
  const now = Date.now();
  const windowStart = now - 60000;
  const entries = orVal(rateBuckets.get(key), []).filter((t) => t > windowStart);
  if (entries.length >= limitPerMinute) return false;
  entries.push(now);
  rateBuckets.set(key, entries);
  return true;
}

function isAuthorizedAdmin(userId) {
  const clean = sanitizeUserId(userId);
  if (!clean) return false;

  const envAdmins = String(orVal(process.env.LORVYA_ADMIN_EMAILS, ""))
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (envAdmins.includes(clean)) return true;

  try {
    if (fs.existsSync(USERS_STORE_PATH)) {
      const usersData = JSON.parse(fs.readFileSync(USERS_STORE_PATH, "utf8"));
      const rawUsers = orVal(usersData.users, usersData);
      const list = Array.isArray(usersData) ? usersData : Object.values(orVal(rawUsers, {}));
      const found = list.find((u) => u && String(orVal(u.email, orVal(u.id, ""))).toLowerCase() === clean);
      if (found && found.role === "admin") return true;
    }
  } catch (_) {}

  return false;
}

function registerUserProjectRecord(userId, projectPayload) {
  const cleanUser = sanitizeUserId(userId);
  if (!cleanUser) return { ok: false, status: 401, error: "Authentication required." };

  const projectId = cfg.sanitizeText(orVal(projectPayload.id, projectPayload.projectId), 80);
  const name = cfg.sanitizeText(orVal(projectPayload.name, projectPayload.title), 100);
  if (!projectId) return { ok: false, status: 400, error: "Valid LORVYA project ID is required." };
  if (!name) return { ok: false, status: 400, error: "Valid LORVYA project name is required." };

  const store = readStore();
  const existing = store.registeredProjects.find((p) => p.id === projectId);
  if (existing && existing.ownerUserId !== cleanUser) {
    return { ok: false, status: 403, error: "Project belongs to another user." };
  }

  const record = {
    id: projectId,
    ownerUserId: cleanUser,
    name,
    description: cfg.sanitizeText(orVal(projectPayload.description, ""), 300),
    createdWithLorvya: true,
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    Object.assign(existing, record);
  } else {
    store.registeredProjects.push(record);
  }
  writeStore(store);
  return { ok: true, project: record };
}



function buildSelfContainedAppHtml(appDir) {
  const indexFile = path.join(appDir, "index.html");
  if (!fs.existsSync(indexFile)) return "";
  let html = "";
  try { html = fs.readFileSync(indexFile, "utf8"); } catch (_) { return ""; }

  // Inline local <link rel="stylesheet" href="..."> files
  html = html.replace(/<link\b[^>]*href=["']([^"':]+)["'][^>]*>/gi, (fullTag, relHref) => {
    if (!/rel=["']stylesheet["']/i.test(fullTag)) return fullTag;
    const target = path.resolve(appDir, relHref.split("?")[0]);
    if (target.startsWith(appDir) && fs.existsSync(target) && fs.statSync(target).isFile()) {
      try {
        const css = fs.readFileSync(target, "utf8");
        return `<style>\n${css}\n</style>`;
      } catch (_) {}
    }
    return fullTag;
  });

  // Inline local <script src="..."></script> files
  html = html.replace(/<script\b[^>]*src=["']([^"':]+)["'][^>]*><\/script>/gi, (fullTag, relSrc) => {
    const target = path.resolve(appDir, relSrc.split("?")[0]);
    if (target.startsWith(appDir) && fs.existsSync(target) && fs.statSync(target).isFile()) {
      try {
        const js = fs.readFileSync(target, "utf8");
        return `<script>\n${js}\n<\/script>`;
      } catch (_) {}
    }
    return fullTag;
  });

  return html;
}

function scanAllLorvyaBuildArtifacts() {
  const repoRoot = path.resolve(__dirname, "../..");
  const rootsToCheck = Array.from(new Set([process.cwd(), repoRoot]));
  const found = [];
  const seen = new Set();

  function addItem(id, name, description, previewHtml) {
    const safeId = String(id || "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
    if (!safeId || seen.has(safeId)) return;
    seen.add(safeId);
    found.push({
      id: safeId,
      name: cfg.sanitizeText(name || safeId, 100),
      description: cfg.sanitizeText(description || "Created with LORVYA AI", 300),
      previewHtml: typeof previewHtml === "string" ? previewHtml.slice(0, 250000) : ""
    });
  }

  function walkForGeneratedApps(dir, depth) {
    if (depth > 5 || !fs.existsSync(dir)) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }

    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      if (ent.name === "node_modules" || ent.name === ".git" || ent.name === ".backups" || ent.name === ".venv") continue;

      const full = path.join(dir, ent.name);
      const indexFile = path.join(full, "index.html");
      const isGeneratedApp = full.includes("generated-apps") && fs.existsSync(indexFile);

      if (isGeneratedApp) {
        let title = ent.name;
        let htmlContent = "";
        try {
          htmlContent = buildSelfContainedAppHtml(full);
          const m = htmlContent.match(/<title[^>]*>([^<]+)<\/title>/i);
          if (m && m[1].trim()) title = m[1].trim();
        } catch (_) {}

        const parentWs = path.basename(path.dirname(path.dirname(full)));
        addItem(
          `ws_${parentWs}_${ent.name}`,
          `${title} (${ent.name.replace(/^app-/, "").slice(0, 10)})`,
          `Generated App in LORVYA (${ent.name})`,
          htmlContent
        );
      } else {
        walkForGeneratedApps(full, depth + 1);
      }
    }
  }

  for (const base of rootsToCheck) {
    walkForGeneratedApps(path.join(base, "workspaces"), 0);
    walkForGeneratedApps(path.join(base, "generated-apps"), 0);

    const dataDir = path.join(base, "data");
    for (const fileName of ["tasks.json", "chats.json", "sessions.json", "runs.json", "projects.json"]) {
      const fPath = path.join(dataDir, fileName);
      if (!fs.existsSync(fPath)) continue;
      try {
        const raw = JSON.parse(fs.readFileSync(fPath, "utf8"));
        const list = Array.isArray(raw) ? raw : Object.values(raw.tasks || raw.chats || raw.sessions || raw.projects || raw || {});
        for (const item of list) {
          if (!item || typeof item !== "object") continue;
          const itemId = item.id || item.taskId || item.chatId;
          const itemTitle = item.title || item.name || item.prompt;
          if (itemId && itemTitle) {
            addItem(
              `lorvya_${fileName.replace(".json", "")}_${itemId}`,
              cfg.sanitizeText(itemTitle, 80),
              `Created in LORVYA (${fileName.replace(".json", "")})`,
              item.html || item.previewHtml || ""
            );
          }
        }
      } catch (_) {}
    }
  }

  return found;
}

function getEligibleProjectsForUser(userId) {
  const cleanUser = sanitizeUserId(userId);
  if (!cleanUser) return [];

  const results = [];
  const seen = new Set();

  const store = readStore();
  for (const p of store.registeredProjects) {
    if (p.ownerUserId === cleanUser && p.createdWithLorvya !== false && !seen.has(p.id)) {
      seen.add(p.id);
      results.push({ id: p.id, name: p.name, description: orVal(p.description, "") });
    }
  }

  try {
    if (fs.existsSync(PROJECTS_STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(PROJECTS_STORE_PATH, "utf8"));
      const rawProjects = orVal(raw.projects, raw);
      const arr = Array.isArray(raw) ? raw : Object.values(orVal(rawProjects, {}));
      for (const p of arr) {
        const owner = sanitizeUserId(orVal(p.ownerUserId, orVal(p.userId, p.email)));
        if (p && p.id && owner === cleanUser && !seen.has(p.id)) {
          seen.add(p.id);
          results.push({
            id: String(p.id),
            name: cfg.sanitizeText(orVal(p.name, orVal(p.title, p.id)), 100),
            description: cfg.sanitizeText(orVal(p.description, ""), 300)
          });
        }
      }
    }
  } catch (_) {}
  for (const item of scanAllLorvyaBuildArtifacts()) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      results.push(item);
    }
  }

  return results;
}

function verifyProjectOwnership(userId, projectId) {
  const eligible = getEligibleProjectsForUser(userId);
  return orVal(eligible.find((p) => p.id === projectId), null);
}

function saveSafeThumbnail(dataUrl, submissionId) {
  if (!dataUrl) return null;
  const match = String(dataUrl).match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error("Invalid thumbnail format. Only PNG, JPEG, and WebP images are allowed.");
  }
  const mime = match[1];
  if (!cfg.ALLOWED_IMAGE_MIME.includes(mime)) {
    throw new Error("Unsupported image format.");
  }
  const buf = Buffer.from(match[2], "base64");
  if (buf.length > cfg.MAX_THUMBNAIL_BYTES) {
    throw new Error("Thumbnail exceeds 1.5 MB size limit.");
  }

  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const safeFile = `${submissionId.replace(/[^a-zA-Z0-9_-]/g, "")}.${ext}`; const fullPath = path.join(THUMB_DIR, safeFile); if (!fullPath.startsWith(THUMB_DIR)) { throw new Error("Invalid thumbnail path."); } fs.writeFileSync(fullPath, buf); return `/api/explore/thumbnails/${safeFile}`;
}

function resolveThumbnailFile(filename) {
  const cleanName = path.basename(String(orVal(filename, "")));
  if (!/^[a-zA-Z0-9_-]+\.(png|jpg|webp)$/.test(cleanName)) return null;
  const fullPath = path.join(THUMB_DIR, cleanName);
  if (!fullPath.startsWith(THUMB_DIR)) return null;
  if (!fs.existsSync(fullPath)) return null;
  return fullPath;
}

function buildPublicProjection(sub, store, viewerUserId) {
  const likes = store.interactions.filter((i) => i.projectId === sub.id && i.interactionType === "like");
  const views = store.interactions.filter((i) => i.projectId === sub.id && i.interactionType === "view");
  const likedByMe = Boolean(viewerUserId && likes.some((l) => l.userId === viewerUserId));

  return {
    id: sub.id,
    projectId: sub.projectId,
    title: sub.title,
    description: sub.description,
    category: sub.category,
    tags: sub.tags,
    thumbnailReference: orVal(sub.thumbnailReference, null),
    creatorDisplayName: sub.creatorDisplayName,
    featured: Boolean(sub.featured),
    publishedAt: orVal(sub.publishedAt, sub.updatedAt),
    viewCount: views.length,
    likeCount: likes.length,
    likedByMe,
    hasSafePreview: Boolean(orVal(sub.previewHtml, sub.previewUrl))
  };
}

function submitProject(userId, payload) {
  const cleanUser = sanitizeUserId(userId);
  if (!cleanUser) return { ok: false, status: 401, error: "Authentication required to submit a project." };

  if (!checkRateLimit(`submit:${cleanUser}`, 6)) { return { ok: false, status: 429, error: "Too many submissions. Please wait a minute and try again." }; }  const projectId = cfg.sanitizeText(payload.projectId, 80); const ownedProject = verifyProjectOwnership(cleanUser, projectId); if (!ownedProject) { return { ok: false, status: 403, error: "Project ownership verification failed. Only genuine LORVYA projects owned by your account can be submitted." }; }  const title = cfg.sanitizeText(orVal(payload.title, ownedProject.name), 90); const description = cfg.sanitizeText(payload.description, 500); const category = cfg.CATEGORIES.includes(payload.category) ? payload.category : null; const tags = cfg.normalizeTags(payload.tags); const creatorDisplayName = orVal( cfg.sanitizeText(orVal(payload.creatorDisplayName, cleanUser.split("@")[0]), 48), "LORVYA Builder" );  if (!title) return { ok: false, status: 400, error: "Project title is required (minimum 2 characters)." }; if (title.length < 2) return { ok: false, status: 400, error: "Project title is required (minimum 2 characters)." }; if (!description) return { ok: false, status: 400, error: "Short description is required (minimum 10 characters)." }; if (description.length < 10) return { ok: false, status: 400, error: "Short description is required (minimum 10 characters)." }; if (!category) return { ok: false, status: 400, error: "Please select a valid Explore category." }; if (payload.confirmPermission !== true) { return { ok: false, status: 400, error: "You must confirm publishing permission." }; } if (payload.confirmNoSecrets !== true) { return { ok: false, status: 400, error: "You must confirm that no private information or credentials are exposed." }; }  const store = readStore();  const duplicatePending = store.submissions.find( (s) => s.creatorUserId === cleanUser && s.projectId === projectId && s.status === cfg.STATUSES.PENDING_REVIEW ); if (duplicatePending) { return { ok: false, status: 409, error: "This project already has a submission awaiting admin review." }; }  const subId = "sub_" + crypto.randomBytes(8).toString("hex"); let thumbnailReference = null; if (payload.thumbnailDataUrl) { try { thumbnailReference = saveSafeThumbnail(payload.thumbnailDataUrl, subId); } catch (err) { return { ok: false, status: 400, error: err.message }; } }  const now = new Date().toISOString(); const submission = { id: subId, projectId, creatorUserId: cleanUser, creatorDisplayName, title, description, category, tags, thumbnailReference, previewHtml: typeof payload.previewHtml === "string" && payload.previewHtml ? payload.previewHtml.slice(0, 250000) : (ownedProject.previewHtml || ""), previewUrl: typeof payload.previewUrl === "string" && /^https?:\/\//i.test(payload.previewUrl) ? payload.previewUrl.slice(0, 300) : "", status: cfg.STATUSES.PENDING_REVIEW, featured: false, latestFeedback: "", createdAt: now, updatedAt: now, publishedAt: null };  store.submissions.unshift(submission); writeStore(store);  return { ok: true, message: "Project submitted and set to Pending Review. It will appear in public Explore after administrator approval.", submission }; }  function listPublicApprovedProjects(query, viewerUserId) { const store = readStore(); const search = cfg.sanitizeText(orVal(query.q, ""), 80).toLowerCase(); const category = cfg.CATEGORIES.includes(query.category) ? query.category : "All"; const sort = ["latest", "most_viewed", "most_liked", "featured"].includes(query.sort) ? query.sort : "latest"; const page = Math.max(1, orVal(parseInt(query.page, 10), 1)); const pageSize = Math.min(24, Math.max(1, orVal(parseInt(query.pageSize, 10), 12)));  let approved = store.submissions.filter((s) => s.status === cfg.STATUSES.APPROVED);  if (category !== "All") { approved = approved.filter((s) => s.category === category); }  if (search) { approved = approved.filter((s) => { if (s.title.toLowerCase().includes(search)) return true; if (s.description.toLowerCase().includes(search)) return true; if (s.creatorDisplayName.toLowerCase().includes(search)) return true; if (Array.isArray(s.tags) && s.tags.some((t) => t.includes(search))) return true; return false; }); }  let projected = approved.map((s) => buildPublicProjection(s, store, sanitizeUserId(viewerUserId)));  if (sort === "featured") { projected = projected.filter((p) => p.featured); } else if (sort === "most_viewed") { projected.sort((a, b) => (b.viewCount - a.viewCount) ? (b.viewCount - a.viewCount) : (new Date(b.publishedAt) - new Date(a.publishedAt))); } else if (sort === "most_liked") { projected.sort((a, b) => (b.likeCount - a.likeCount) ? (b.likeCount - a.likeCount) : (new Date(b.publishedAt) - new Date(a.publishedAt))); } else { projected.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)); }  const featuredProjects = store.submissions .filter((s) => s.status === cfg.STATUSES.APPROVED && s.featured === true) .map((s) => buildPublicProjection(s, store, sanitizeUserId(viewerUserId)));  const total = projected.length; const totalPages = Math.max(1, Math.ceil(total / pageSize)); const safePage = Math.min(page, totalPages); const start = (safePage - 1) * pageSize; const items = projected.slice(start, start + pageSize);  return { ok: true, items, featuredProjects, pagination: { page: safePage, pageSize, total, totalPages } }; }  function getProjectDetails(submissionId, viewerUserId, sessionKey) { const store = readStore(); const sub = store.submissions.find((s) => s.id === submissionId); if (!sub) return { ok: false, status: 404, error: "Project not found." };  const cleanViewer = sanitizeUserId(viewerUserId); const isOwner = Boolean(cleanViewer && sub.creatorUserId === cleanViewer); const isAdmin = isAuthorizedAdmin(cleanViewer);  if (sub.status !== cfg.STATUSES.APPROVED && !isOwner && !isAdmin) { return { ok: false, status: 403, error: "This project is not publicly available." }; }  if (sub.status === cfg.STATUSES.APPROVED) { const actorKey = orVal(cleanViewer, orVal(sanitizeUserId(sessionKey), "anon")); const twelveHoursAgo = Date.now() - 12 * 60 * 60 * 1000; const recentView = store.interactions.find( (i) => i.projectId === sub.id && i.interactionType === "view" && i.userId === actorKey && new Date(i.createdAt).getTime() > twelveHoursAgo ); if (!recentView) { store.interactions.push({ id: "int_" + crypto.randomBytes(6).toString("hex"), projectId: sub.id, userId: actorKey, interactionType: "view", createdAt: new Date().toISOString() }); writeStore(store); } }  const pub = buildPublicProjection(sub, store, cleanViewer); return { ok: true, project: { ...pub, status: sub.status, previewHtml: orVal(sub.previewHtml, ""), previewUrl: orVal(sub.previewUrl, "") } }; }  function getOwnSubmissions(userId) { const cleanUser = sanitizeUserId(userId); if (!cleanUser) return { ok: false, status: 401, error: "Authentication required." };  const store = readStore(); const own = store.submissions .filter((s) => s.creatorUserId === cleanUser) .map((s) => ({ ...s, reviews: store.reviews.filter((r) => r.submissionId === s.id) }));  return { ok: true, submissions: own }; }  function updateOwnSubmission(userId, submissionId, payload) { const cleanUser = sanitizeUserId(userId); if (!cleanUser) return { ok: false, status: 401, error: "Authentication required." };  const store = readStore(); const sub = store.submissions.find((s) => s.id === submissionId); if (!sub) return { ok: false, status: 404, error: "Submission not found." }; if (sub.creatorUserId !== cleanUser) { return { ok: false, status: 403, error: "You may only modify your own submissions." }; }  if (payload.action === "withdraw") { sub.status = cfg.STATUSES.REMOVED; sub.featured = false; sub.updatedAt = new Date().toISOString(); writeStore(store); return { ok: true, message: "Submission withdrawn from Explore.", submission: sub }; }  if (payload.title) sub.title = cfg.sanitizeText(payload.title, 90); if (payload.description) sub.description = cfg.sanitizeText(payload.description, 500); if (payload.category && cfg.CATEGORIES.includes(payload.category)) sub.category = payload.category; if (payload.tags !== undefined) sub.tags = cfg.normalizeTags(payload.tags);  if (payload.thumbnailDataUrl) { try { sub.thumbnailReference = saveSafeThumbnail(payload.thumbnailDataUrl, sub.id); } catch (err) { return { ok: false, status: 400, error: err.message }; } }  sub.status = cfg.STATUSES.PENDING_REVIEW; sub.featured = false; sub.updatedAt = new Date().toISOString(); writeStore(store);  return { ok: true, message: "Submission updated and placed into Pending Review.", submission: sub }; }  function listAdminSubmissions(adminUserId) { if (!isAuthorizedAdmin(adminUserId)) { return { ok: false, status: 403, error: "Administrator privileges required." }; } const store = readStore(); return { ok: true, submissions: store.submissions, reviews: store.reviews, reports: store.reports }; }  function reviewSubmission(adminUserId, submissionId, payload) { const cleanAdmin = sanitizeUserId(adminUserId); if (!isAuthorizedAdmin(cleanAdmin)) { return { ok: false, status: 403, error: "Unauthorized: only verified administrators can review submissions." }; }  const store = readStore(); const sub = store.submissions.find((s) => s.id === submissionId); if (!sub) return { ok: false, status: 404, error: "Submission not found." };  const decision = String(orVal(payload.decision, "")); const reason = cfg.sanitizeText(orVal(payload.reason, ""), 400);  if (!["approve", "reject", "request_changes", "remove", "feature"].includes(decision)) { return { ok: false, status: 400, error: "Invalid review decision." }; }  const needsReason = anyTrue(decision === "reject", decision === "request_changes", decision === "remove"); if (needsReason && reason.length < 4) { return { ok: false, status: 400, error: "A clear explanation is required when rejecting, requesting changes, or removing a project." }; }  const now = new Date().toISOString(); if (decision === "approve") { sub.status = cfg.STATUSES.APPROVED; sub.publishedAt = orVal(sub.publishedAt, now); sub.latestFeedback = orVal(reason, "Approved for LORVYA Community Explore."); if (typeof payload.featured === "boolean") sub.featured = payload.featured; } else if (decision === "reject") { sub.status = cfg.STATUSES.REJECTED; sub.featured = false; sub.latestFeedback = reason; } else if (decision === "request_changes") { sub.status = cfg.STATUSES.CHANGES_REQUESTED; sub.featured = false; sub.latestFeedback = reason; } else if (decision === "remove") { sub.status = cfg.STATUSES.REMOVED; sub.featured = false; sub.latestFeedback = reason; } else if (decision === "feature") { if (sub.status !== cfg.STATUSES.APPROVED) { return { ok: false, status: 400, error: "Only Approved projects can be featured." }; } sub.featured = Boolean(payload.featured); }  sub.updatedAt = now; store.reviews.unshift({ id: "rev_" + crypto.randomBytes(6).toString("hex"), submissionId: sub.id, adminUserId: cleanAdmin, decision, reason, reviewedAt: now });  writeStore(store); return { ok: true, submission: sub }; }  function toggleLike(userId, submissionId) { const cleanUser = sanitizeUserId(userId); if (!cleanUser) return { ok: false, status: 401, error: "Sign in to like community projects." };  const store = readStore(); const sub = store.submissions.find((s) => s.id === submissionId && s.status === cfg.STATUSES.APPROVED); if (!sub) return { ok: false, status: 404, error: "Approved project not found." };  const existingIdx = store.interactions.findIndex( (i) => i.projectId === submissionId && i.userId === cleanUser && i.interactionType === "like" );  let liked = false; if (existingIdx >= 0) { store.interactions.splice(existingIdx, 1); liked = false; } else { store.interactions.push({ id: "int_" + crypto.randomBytes(6).toString("hex"), projectId: submissionId, userId: cleanUser, interactionType: "like", createdAt: new Date().toISOString() }); liked = true; }  writeStore(store); const likeCount = store.interactions.filter((i) => i.projectId === submissionId && i.interactionType === "like").length; return { ok: true, liked, likeCount }; }  function reportProject(userId, submissionId, reasonText) { const cleanUser = sanitizeUserId(userId); if (!cleanUser) return { ok: false, status: 401, error: "Authentication required to report a project." };  if (!checkRateLimit(`report:${cleanUser}`, 5)) {
    return { ok: false, status: 429, error: "Too many reports submitted. Please wait before submitting another." };
  }

  const reason = cfg.sanitizeText(reasonText, 400);
  if (reason.length < 5) {
    return { ok: false, status: 400, error: "Please provide a brief reason for reporting this project." };
  }

  const store = readStore();
  const sub = store.submissions.find((s) => s.id === submissionId && s.status === cfg.STATUSES.APPROVED);
  if (!sub) return { ok: false, status: 404, error: "Project not found." };

  const report = {
    id: "rep_" + crypto.randomBytes(6).toString("hex"),
    submissionId,
    projectTitle: sub.title,
    reporterUserId: cleanUser,
    reason,
    createdAt: new Date().toISOString()
  };

  store.reports.unshift(report);
  writeStore(store);
  return { ok: true, message: "Report recorded for administrator review.", report };
}

module.exports = {
  isAuthorizedAdmin,
  registerUserProjectRecord,
  getEligibleProjectsForUser,
  verifyProjectOwnership,
  resolveThumbnailFile,
  submitProject,
  listPublicApprovedProjects,
  getProjectDetails,
  getOwnSubmissions,
  updateOwnSubmission,
  listAdminSubmissions,
  reviewSubmission,
  toggleLike,
  reportProject
};