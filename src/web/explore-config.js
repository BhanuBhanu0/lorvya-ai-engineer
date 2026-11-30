(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.LORVYA_EXPLORE_CONFIG = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const CATEGORIES = [
    "Websites",
    "Web Applications",
    "AI Tools",
    "Dashboards",
    "Productivity",
    "E-Commerce",
    "Developer Tools",
    "Other"
  ];

  const STATUSES = {
    PENDING_REVIEW: "Pending Review",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    CHANGES_REQUESTED: "Changes Requested",
    REMOVED: "Removed"
  };

  const ALLOWED_IMAGE_MIME = [
    "image/png",
    "image/jpeg",
    "image/webp"
  ];

  const MAX_THUMBNAIL_BYTES = 1.5 * 1024 * 1024; // 1.5 MB max

  function sanitizeText(val, maxLen) {
    return String(val || "")
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLen || 240);
  }

  function normalizeTags(rawTags) {
    const arr = Array.isArray(rawTags)
      ? rawTags
      : String(rawTags || "").split(",");
    const cleaned = [];
    const seen = new Set();
    for (const item of arr) {
      const tag = sanitizeText(item, 28).toLowerCase().replace(/[^a-z0-9-_]/g, "");
      if (tag && !seen.has(tag)) {
        seen.add(tag);
        cleaned.push(tag);
      }
      if (cleaned.length >= 8) break;
    }
    return cleaned;
  }

  return {
    CATEGORIES,
    STATUSES,
    ALLOWED_IMAGE_MIME,
    MAX_THUMBNAIL_BYTES,
    sanitizeText,
    normalizeTags
  };
});