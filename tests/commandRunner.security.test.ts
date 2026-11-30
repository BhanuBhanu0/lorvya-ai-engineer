import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("Command Runner - Path Security", () => {
  let tempRoot: string;
  let workspaceRoot: string;
  let projectPath: string;

  beforeEach(() => {
    tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "command-runner-security-"),
    );
    workspaceRoot = path.join(tempRoot, "workspaces");
    projectPath = path.join(workspaceRoot, "test-project");

    fs.mkdirSync(projectPath, { recursive: true });
    vi.stubEnv("WORKSPACE_ROOT", workspaceRoot);
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  it("rejects test commands when package.json is missing", async () => {
    const { runCommand } = await import("../src/tools/commandRunner.js");

    await expect(
      runCommand("npm run test:unit", projectPath),
    ).rejects.toThrow(
      "No package.json found in the project workspace.",
    );
  });

  it("rejects an empty project path", async () => {
    const { runCommand } = await import("../src/tools/commandRunner.js");

    await expect(
      runCommand("node --version", ""),
    ).rejects.toThrow("Project path must be a valid directory.");
  });

  it("rejects a nonexistent project directory", async () => {
    const { runCommand } = await import("../src/tools/commandRunner.js");

    await expect(
      runCommand("node --version", path.join(workspaceRoot, "missing")),
    ).rejects.toThrow("Project directory does not exist.");
  });

  it("rejects a project path outside the workspace", async () => {
    const { runCommand } = await import("../src/tools/commandRunner.js");
    const outsidePath = path.join(tempRoot, "outside");
    fs.mkdirSync(outsidePath);

    await expect(
      runCommand("node --version", outsidePath),
    ).rejects.toThrow("Project path must be inside an approved user workspace.");
  });

  it("rejects the workspace root itself", async () => {
    const { runCommand } = await import("../src/tools/commandRunner.js");

    await expect(
      runCommand("node --version", workspaceRoot),
    ).rejects.toThrow("Project path must be inside an approved user workspace.");
  });

  it("rejects a regular file as the project path", async () => {
    const { runCommand } = await import("../src/tools/commandRunner.js");
    const filePath = path.join(projectPath, "not-a-directory.txt");
    fs.writeFileSync(filePath, "test");

    await expect(
      runCommand("node --version", filePath),
    ).rejects.toThrow("Project path must be a directory.");
  });
});
