import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  scanProject: vi.fn(),
  readFile: vi.fn(),
  writeFile: vi.fn(),
  runCommand: vi.fn(),
  analyzeCodeFile: vi.fn(),
  runTests: vi.fn(),
  generateLocalFix: vi.fn(),
}));

vi.mock("../src/tools/projectScanner", () => ({
  scanProject: mocks.scanProject,
}));

vi.mock("../src/tools/fileReader", () => ({
  readFile: mocks.readFile,
}));

vi.mock("../src/tools/fileEditor", () => ({
  writeFile: mocks.writeFile,
}));

vi.mock("../src/tools/commandRunner", () => ({
  runCommand: mocks.runCommand,
}));

vi.mock("../src/tools/codeAnalyzer", () => ({
  analyzeCodeFile: mocks.analyzeCodeFile,
}));

vi.mock("../src/tools/testRunner", () => ({
  runTests: mocks.runTests,
}));

vi.mock("../src/agent/aiFixer", () => ({
  generateLocalFix: mocks.generateLocalFix,
}));

import { executeTool } from "../src/agent/toolExecutor";

const projectPath = "F:\\Chrome\\files\\AI-Software-Engineer";

afterEach(() => {
  vi.clearAllMocks();
});

describe("Tool Executor - Safety", () => {
  it("rejects file access outside the project directory", async () => {
    await expect(
      executeTool("fileReader", projectPath, "..\\package.json"),
    ).rejects.toThrow(
      "File access outside the project directory is not allowed.",
    );
  });

  it("rejects unknown tools", async () => {
    await expect(
      executeTool("unknownTool", projectPath),
    ).rejects.toThrow("Unknown tool: unknownTool");
  });

  it("rejects file editing without agent context", async () => {
    await expect(
      executeTool("fileEditor", projectPath),
    ).rejects.toThrow("Agent context is required for file editing.");
  });
});

describe("Tool Executor - Tool Dispatch", () => {
  it("runs the project scanner and returns JSON", async () => {
    mocks.scanProject.mockResolvedValue({ files: ["package.json"] });

    const result = await executeTool("projectScanner", projectPath);

    expect(JSON.parse(result)).toEqual({ files: ["package.json"] });
    expect(mocks.scanProject).toHaveBeenCalledWith(projectPath);
  });

  it("reads package.json by default", async () => {
    mocks.readFile.mockResolvedValue('{"name":"lorvya"}');

    const result = await executeTool("fileReader", projectPath);

    expect(result).toBe('{"name":"lorvya"}');
    expect(mocks.readFile).toHaveBeenCalledWith(
      projectPath,
      `${projectPath}\\package.json`,
    );
  });

  it("rejects absolute paths outside the project", async () => {
    await expect(
      executeTool("fileReader", projectPath, "C:\\Windows\\win.ini"),
    ).rejects.toThrow(
      "File access outside the project directory is not allowed.",
    );

    expect(mocks.readFile).not.toHaveBeenCalled();
  });

  it("analyzes the default agent file", async () => {
    mocks.analyzeCodeFile.mockResolvedValue({ issues: [] });

    const result = await executeTool("codeAnalyzer", projectPath);

    expect(JSON.parse(result)).toEqual({ issues: [] });
    expect(mocks.analyzeCodeFile).toHaveBeenCalledWith(
      `${projectPath}\\src\\agent\\agent.ts`,
    );
  });

  it("requires a target file before editing", async () => {
    const context = {
      currentFilePath: "",
      currentFileContent: "",
      changesMade: [],
    } as any;

    await expect(
      executeTool("fileEditor", projectPath, undefined, context),
    ).rejects.toThrow("No target file is available for editing.");

    expect(mocks.writeFile).not.toHaveBeenCalled();
  });

  it("runs the command runner with the expected command", async () => {
    mocks.runCommand.mockResolvedValue("v24.20.0");

    const result = await executeTool("commandRunner", projectPath);

    expect(result).toBe("v24.20.0");
    expect(mocks.runCommand).toHaveBeenCalledWith(
      "node --version",
      projectPath,
    );
  });

  it("runs tests and records results in the agent context", async () => {
    mocks.runTests.mockResolvedValue("All tests passed");
    const context = { testResults: [] } as any;

    const result = await executeTool(
      "testRunner",
      projectPath,
      undefined,
      context,
    );

    expect(result).toBe("All tests passed");
    expect(context.testResults).toEqual(["All tests passed"]);
  });

  it("returns a report when context is available", async () => {
    const context = {
      userRequest: "Fix a bug",
      taskGoal: "Pass tests",
      discoveredFiles: [],
      currentFilePath: "src/agent/agent.ts",
      selectedTools: [],
      toolHistory: [],
      changesMade: [],
      testResults: [],
      observations: [],
      decisionsMade: [],
      knownIssues: [],
      currentPlanStep: 0,
      completedPlanSteps: [],
    };

    const result = JSON.parse(
      await executeTool("report", projectPath, undefined, context as any),
    );

    expect(result.task).toBe("Fix a bug");
    expect(result.taskGoal).toBe("Pass tests");
    expect(result.currentFile).toBe("src/agent/agent.ts");
  });

  it("returns a message when a report has no context", async () => {
    await expect(
      executeTool("report", projectPath),
    ).resolves.toBe("No agent context available.");
  });
});
