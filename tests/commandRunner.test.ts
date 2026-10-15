
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("Command Runner", () => {
  let tempRoot: string;
  let projectPath: string;

  beforeEach(async () => {
    tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "command-runner-test-"),
    );

    vi.stubEnv(
      "WORKSPACE_ROOT",
      path.join(tempRoot, "workspaces"),
    );
    vi.resetModules();

    const { getUserWorkspace } = await import(
      "../src/server/workspaceManager.js"
    );

    projectPath = getUserWorkspace(
      "11111111-1111-4111-8111-111111111111",
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();

    fs.rmSync(tempRoot, {
      recursive: true,
      force: true,
    });
  });

  it("can run a simple command", async () => {
    const { runCommand } = await import(
      "../src/tools/commandRunner.js"
    );

    const result = await runCommand(
      "node --version",
      projectPath,
    );

    expect(result).toMatch(/^v\d+/);
  }, 30000);

  it("rejects disallowed commands", async () => {
    const { runCommand } = await import(
      "../src/tools/commandRunner.js"
    );

    await expect(
      runCommand("del important-file.txt", projectPath),
    ).rejects.toThrow("Command is not allowed");
  });
});
