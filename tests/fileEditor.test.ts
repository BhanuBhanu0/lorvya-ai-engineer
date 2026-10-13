import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  afterEach,
  describe,
  it,
  expect,
} from "vitest";
import { writeFile } from "../src/tools/fileEditor";

describe("LORVYA File Editor", () => {
  let tempRoot = "";
  let workspaceRoot = "";
  let projectPath = "";
  let previousWorkspaceRoot: string | undefined;

  function setupWorkspace(): void {
    previousWorkspaceRoot = process.env.WORKSPACE_ROOT;

    tempRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "lorvya-file-editor-"),
    );

    workspaceRoot = path.join(tempRoot, "workspaces");
    projectPath = path.join(workspaceRoot, "test-project");

    fs.mkdirSync(projectPath, { recursive: true });
    process.env.WORKSPACE_ROOT = workspaceRoot;
  }

  afterEach(() => {
    if (previousWorkspaceRoot === undefined) {
      delete process.env.WORKSPACE_ROOT;
    } else {
      process.env.WORKSPACE_ROOT = previousWorkspaceRoot;
    }

    if (tempRoot && fs.existsSync(tempRoot)) {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it("writes a file inside an approved workspace", () => {
    setupWorkspace();

    const content = "LORVYA File Editor is working.";

    const result = writeFile(
      projectPath,
      "editor-test.txt",
      content,
    );

    const filePath = path.join(projectPath, "editor-test.txt");

    expect(result).toContain("File successfully written:");
    expect(fs.existsSync(filePath)).toBe(true);
    expect(fs.readFileSync(filePath, "utf8")).toBe(content);
  });

  it("rejects writing outside the project directory", () => {
    setupWorkspace();

    expect(() =>
      writeFile(projectPath, "../outside.txt", "unsafe"),
    ).toThrow(
      "File editing outside the project directory is not allowed.",
    );

    expect(
      fs.existsSync(path.join(workspaceRoot, "outside.txt")),
    ).toBe(false);
  });

  it("rejects projects outside the approved workspace", () => {
    setupWorkspace();

    const outsideProject = path.join(tempRoot, "outside-project");
    fs.mkdirSync(outsideProject);

    expect(() =>
      writeFile(outsideProject, "test.txt", "unsafe"),
    ).toThrow(
      "Project path must be inside an approved user workspace.",
    );
  });
});
