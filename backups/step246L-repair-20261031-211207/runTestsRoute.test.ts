import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const mocks = vi.hoisted(() => ({
  workspacePath: "",
  runTests: vi.fn(),
  runLocalProjectTests: vi.fn(),
}));

vi.mock("../src/agent/agent", () => ({
  runAgent: vi.fn().mockResolvedValue("Agent test result"),
}));

vi.mock("../src/server/workspaceManager", () => ({
  getUserWorkspace: vi.fn(() => mocks.workspacePath),
}));

vi.mock("../src/tools/testRunner", () => ({
  runTests: mocks.runTests,
}));

vi.mock("../src/tools/localProjectTestRunner", () => ({
  runLocalProjectTests: mocks.runLocalProjectTests,
}));

import app from "../src/server/server";
import { runTests } from "../src/tools/testRunner";
import { runLocalProjectTests } from "../src/tools/localProjectTestRunner";
import { createSession, deleteSession } from "../src/auth/authSession";

describe("Run Tests API route", () => {
  let workspacePath = "";
  const tokens: string[] = [];

  afterEach(() => {
    for (const token of tokens.splice(0)) {
      deleteSession(token);
    }

    if (workspacePath && fs.existsSync(workspacePath)) {
      fs.rmSync(workspacePath, { recursive: true, force: true });
    }

    workspacePath = "";
    mocks.workspacePath = "";
    vi.clearAllMocks();
  });

  function createWorkspace(): string {
    workspacePath = fs.mkdtempSync(
      path.join(os.tmpdir(), "lorvya-run-tests-"),
    );
    mocks.workspacePath = workspacePath;
    return workspacePath;
  }

  function createToken(userId: string): string {
    const token = createSession(userId);
    tokens.push(token);
    return token;
  }

  it("rejects requests without authentication", async () => {
    const response = await request(app).post("/api/tools/run-tests");

    expect(response.status).toBe(401);
    expect(runTests).not.toHaveBeenCalled();
  });

  it("returns 400 when the user's workspace has no package.json", async () => {
    createWorkspace();
    const token = createToken("55555555-5555-4555-8555-555555555555");

    const response = await request(app)
      .post("/api/tools/run-tests")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(runTests).not.toHaveBeenCalled();
  });

  it("returns mocked test results for the authenticated user's workspace", async () => {
    createWorkspace();
    fs.writeFileSync(
      path.join(workspacePath, "package.json"),
      JSON.stringify({ name: "route-test", scripts: { "test:unit": "vitest run" } }),
    );

    const userId = "66666666-6666-4666-8666-666666666666";
    const token = createToken(userId);

    vi.mocked(runTests).mockResolvedValue(JSON.stringify({
      success: true,
      command: "npm run test:unit",
      exitCode: 0,
      stdout: "1 test passed",
      stderr: "",
    }));

    const response = await request(app)
      .post("/api/tools/run-tests")
      .set("Authorization", `Bearer ${token}`)
      .send({ projectPath: "C:/untrusted-client-path" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.result.stdout).toBe("1 test passed");
    expect(runTests).toHaveBeenCalledWith(workspacePath);
  });

  it("runs local project tests through the separate local endpoint", async () => {
    vi.mocked(runLocalProjectTests).mockResolvedValue({
      success: true,
      command: "npm run test:unit",
      exitCode: 0,
      stdout: "Local tests passed",
      stderr: "",
    });

    const response = await request(app)
      .post("/api/local-project/run-tests");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.result.stdout).toBe("Local tests passed");
    expect(runLocalProjectTests).toHaveBeenCalledTimes(1);
    expect(runTests).not.toHaveBeenCalled();
  });

  it("returns the local development project file listing", async () => {
    const response = await request(app).get("/api/local-project/files");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.project).toBe(path.basename(process.cwd()));
    expect(Array.isArray(response.body.files)).toBe(true);
    expect(response.body.files.length).toBeGreaterThan(0);

    for (const item of response.body.files) {
      expect(item).toEqual({
        name: expect.any(String),
        path: expect.any(String),
        type: expect.stringMatching(/^(file|directory)$/),
      });
      expect(path.isAbsolute(item.path)).toBe(false);
    }

    expect(response.body.files.some(
      (item: { path: string }) => item.path.includes(".env"),
    )).toBe(false);
  });

  it("returns a read-only preview for a local project file", async () => {
    const response = await request(app)
      .get("/api/local-project/read")
      .query({ path: "package.json" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.path).toBe("package.json");
    expect(response.body.name).toBe("package.json");
    expect(response.body.content).toContain('"name"');
    expect(response.body.readOnly).toBe(true);
    expect(response.body.size).toBeGreaterThan(0);
  });

  it("rejects path traversal in local project previews", async () => {
    const response = await request(app)
      .get("/api/local-project/read")
      .query({ path: "../package.json" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("blocks sensitive files from local project previews", async () => {
    const response = await request(app)
      .get("/api/local-project/read")
      .query({ path: ".env" });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("rejects local preview requests with an invalid Host header", async () => {
    const response = await request(app)
      .get("/api/local-project/read")
      .set("Host", "example.com")
      .query({ path: "package.json" });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });
  it("returns a read-only preview for a local project file", async () => {
    const response = await request(app)
      .get("/api/local-project/read")
      .query({ path: "package.json" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.path).toBe("package.json");
    expect(response.body.name).toBe("package.json");
    expect(response.body.content).toContain('"name"');
    expect(response.body.readOnly).toBe(true);
    expect(response.body.size).toBeGreaterThan(0);
  });

  it("rejects path traversal in local project previews", async () => {
    const response = await request(app)
      .get("/api/local-project/read")
      .query({ path: "../package.json" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("blocks sensitive files from local project previews", async () => {
    const response = await request(app)
      .get("/api/local-project/read")
      .query({ path: ".env" });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("rejects local preview requests with an invalid Host header", async () => {
    const response = await request(app)
      .get("/api/local-project/read")
      .set("Host", "example.com")
      .query({ path: "package.json" });

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });
  it("rejects local project file requests with an invalid Host header", async () => {
    const response = await request(app)
      .get("/api/local-project/files")
      .set("Host", "example.com");

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });
  it("rejects local test requests with an invalid Host header", async () => {
    const response = await request(app)
      .post("/api/local-project/run-tests")
      .set("Host", "example.com");

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(runLocalProjectTests).not.toHaveBeenCalled();
  });
});
