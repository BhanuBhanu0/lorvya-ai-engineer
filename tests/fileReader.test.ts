
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

describe("File Reader", () => {
  let tempRoot: string;

  beforeEach(() => {
    tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "file-reader-test-"),
    );

    vi.stubEnv("WORKSPACE_ROOT", path.join(tempRoot, "workspaces"));
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();

    fs.rmSync(tempRoot, { recursive: true, force: true });
  });

  it("can read package.json inside an approved workspace", async () => {
    const { getUserWorkspace } = await import(
      "../src/server/workspaceManager.js"
    );
    const { readFile } = await import("../src/tools/fileReader.js");

    const userId = "11111111-1111-4111-8111-111111111111";
    const projectPath = getUserWorkspace(userId);
    const expectedContent = JSON.stringify({ name: "test-project" });

    fs.writeFileSync(
      path.join(projectPath, "package.json"),
      expectedContent,
      "utf8",
    );

    const content = await readFile(projectPath, "package.json");

    expect(content).toBe(expectedContent);
  });
});
