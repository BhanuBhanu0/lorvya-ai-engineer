import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const mocks = vi.hoisted(() => ({
  workspacePath: "",
  runTests: vi.fn(),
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

import app from "../src/server/server";
import { runTests } from "../src/tools/testRunner";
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
});