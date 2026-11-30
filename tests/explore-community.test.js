"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const exploreService = require("../src/server/explore-service");

const CREATOR_A = `creator_a_${Date.now()}@lorvya.local`;
const CREATOR_B = `creator_b_${Date.now()}@lorvya.local`;
const ADMIN_USER = `admin_${Date.now()}@lorvya.local`;
process.env.LORVYA_ADMIN_EMAILS = ADMIN_USER;

test("TEST 1 & 2: Authenticated owner submission starts as Pending Review and is hidden from public Explore", () => {
  const reg = exploreService.registerUserProjectRecord(CREATOR_A, {
    id: "proj_alpha_1",
    name: "Alpha AI Dashboard",
    description: "Built inside LORVYA workspace"
  });
  assert.equal(reg.ok, true);

  const sub = exploreService.submitProject(CREATOR_A, {
    projectId: "proj_alpha_1",
    title: "Alpha AI Dashboard",
    description: "Real-time metrics dashboard built with LORVYA AI.",
    category: "Dashboards",
    tags: ["dashboard", "ai"],
    confirmPermission: true,
    confirmNoSecrets: true
  });

  assert.equal(sub.ok, true);
  assert.equal(sub.submission.status, "Pending Review");

  const pubBefore = exploreService.listPublicApprovedProjects({}, CREATOR_B);
  assert.equal(pubBefore.items.some((i) => i.id === sub.submission.id), false);
});

test("TEST 7: User attempting to submit a project they do not own is rejected", () => {
  const hijack = exploreService.submitProject(CREATOR_B, {
    projectId: "proj_alpha_1",
    title: "Stolen Project",
    description: "Attempting unauthorized publish",
    category: "Websites",
    confirmPermission: true,
    confirmNoSecrets: true
  });
  assert.equal(hijack.ok, false);
  assert.equal(hijack.status, 403);
});

test("TEST 3 & 4: Ordinary user cannot approve, while verified admin approves and publishes to Explore", () => {
  const sub = exploreService.getOwnSubmissions(CREATOR_A).submissions[0];

  const nonAdminAttempt = exploreService.reviewSubmission(CREATOR_B, sub.id, { decision: "approve" });
  assert.equal(nonAdminAttempt.ok, false);
  assert.equal(nonAdminAttempt.status, 403);

  const adminApprove = exploreService.reviewSubmission(ADMIN_USER, sub.id, {
    decision: "approve",
    featured: true
  });
  assert.equal(adminApprove.ok, true);
  assert.equal(adminApprove.submission.status, "Approved");

  const pubAfter = exploreService.listPublicApprovedProjects({}, CREATOR_B);
  assert.equal(pubAfter.items.some((i) => i.id === sub.id), true);
});

test("TEST 5 & 6: Admin rejection records feedback, stays hidden, and another user cannot modify submission", () => {
  exploreService.registerUserProjectRecord(CREATOR_A, {
    id: "proj_beta_2",
    name: "Beta Tool",
    description: "Second project"
  });
  const sub2 = exploreService.submitProject(CREATOR_A, {
    projectId: "proj_beta_2",
    title: "Beta Tool",
    description: "Developer utility built with LORVYA.",
    category: "Developer Tools",
    confirmPermission: true,
    confirmNoSecrets: true
  }).submission;

  const crossModify = exploreService.updateOwnSubmission(CREATOR_B, sub2.id, { title: "Hacked" });
  assert.equal(crossModify.ok, false);
  assert.equal(crossModify.status, 403);

  const rejected = exploreService.reviewSubmission(ADMIN_USER, sub2.id, {
    decision: "reject",
    reason: "Please add clearer documentation before publishing."
  });
  assert.equal(rejected.ok, true);
  assert.equal(rejected.submission.status, "Rejected");

  const pub = exploreService.listPublicApprovedProjects({}, CREATOR_B);
  assert.equal(pub.items.some((i) => i.id === sub2.id), false);
});

test("TEST 8 & Likes deduplication: Approved project details and 1-like-per-user toggle work", () => {
  const sub = exploreService.getOwnSubmissions(CREATOR_A).submissions.find((s) => s.status === "Approved");
  const details = exploreService.getProjectDetails(sub.id, CREATOR_B, "sess_1");
  assert.equal(details.ok, true);
  assert.equal(details.project.title, "Alpha AI Dashboard");

  const like1 = exploreService.toggleLike(CREATOR_B, sub.id);
  assert.equal(like1.liked, true);
  assert.equal(like1.likeCount, 1);

  const unlike = exploreService.toggleLike(CREATOR_B, sub.id);
  assert.equal(unlike.liked, false);
  assert.equal(unlike.likeCount, 0);
});