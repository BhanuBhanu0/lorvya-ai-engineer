import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("Command Runner - Symbolic Link Security", () => {
  let tempRoot: string;
  let workspaceRoot: string;
  let externalDirectory: string;

  beforeEach(() => {
    tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "command-runner-symlink-"),
    );
    workspaceRoot = path.join(tempRoot, "workspaces");
    externalDirectory = path.join(tempRoot, "external-project");

    fs.mkdirSync(workspaceRoot, { recursive: true });
    fs.mkdirSync(externalDirectory, { recursive: true });

    vi.stubEnv("WORKSPACE_ROOT", workspaceRoot);
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  it("rejects a symbolic link inside the workspace", async () => {
    const { runCommand } = await import("../src/tools/commandRunner.js");
    const linkPath = path.join(workspaceRoot, "linked-project");

    try {
      fs.symlinkSync(externalDirectory, linkPath, "junction");
    } catch (error) {
      if (
        process.platform === "win32" &&
        (error as NodeJS.ErrnoException).code === "EPERM"
      ) {
        console.warn("Symbolic-link creation is not permitted; test skipped.");
        return;
      }
      throw error;
    }

    await expect(
      runCommand("node --version", linkPath),
    ).rejects.toThrow("Symbolic links are not allowed in workspace paths.");
  });
});
