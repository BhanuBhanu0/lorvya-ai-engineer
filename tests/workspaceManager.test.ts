
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("workspaceManager", () => {
  let tempRoot: string;
  let workspaceRoot: string;

  beforeEach(() => {
    tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "workspace-manager-test-")
    );

    workspaceRoot = path.join(tempRoot, "workspaces");

    vi.resetModules();
    vi.stubEnv("WORKSPACE_ROOT", workspaceRoot);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();

    fs.rmSync(tempRoot, {
      recursive: true,
      force: true,
    });
  });

  it("creates separate workspaces for different users", async () => {
    const { getUserWorkspace } = await import(
      "../src/server/workspaceManager.js"
    );

    const userA = "11111111-1111-4111-8111-111111111111";
    const userB = "22222222-2222-4222-8222-222222222222";

    const workspaceA = getUserWorkspace(userA);
    const workspaceB = getUserWorkspace(userB);

    expect(workspaceA).not.toBe(workspaceB);
    expect(fs.existsSync(workspaceA)).toBe(true);
    expect(fs.existsSync(workspaceB)).toBe(true);
    expect(fs.statSync(workspaceA).isDirectory()).toBe(true);
    expect(fs.statSync(workspaceB).isDirectory()).toBe(true);
  });

  it("rejects an invalid user ID", async () => {
    const { getUserWorkspace } = await import(
      "../src/server/workspaceManager.js"
    );

    expect(() => getUserWorkspace("invalid-user")).toThrow(
      "Invalid authenticated user ID."
    );
  });

  it("rejects a symbolic-link workspace", async () => {
    const { getUserWorkspace } = await import(
      "../src/server/workspaceManager.js"
    );

    const userId = "33333333-3333-4333-8333-333333333333";

    fs.mkdirSync(workspaceRoot, { recursive: true });

    const outsideDirectory = path.join(tempRoot, "outside");
    fs.mkdirSync(outsideDirectory);

    const workspacePath = path.join(workspaceRoot, userId);

    try {
      fs.symlinkSync(
        outsideDirectory,
        workspacePath,
        "junction"
      );
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "EPERM"
      ) {
        console.warn(
          "Skipping junction test because this Windows environment does not permit creating junctions."
        );
        return;
      }

      throw error;
    }

    expect(() => getUserWorkspace(userId)).toThrow(
      "Workspace must be a real directory."
    );
  });
});
