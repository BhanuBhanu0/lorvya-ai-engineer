import {
  describe,
  it,
  expect,
  vi,
  beforeEach
} from "vitest";

import { createAgentContext } from "../src/agent/agentContext";

const makeDecisionMock = vi.fn();
const executeToolMock = vi.fn();
const analyzeFailureMock = vi.fn();

vi.mock("../src/agent/decisionEngine", () => ({
  makeDecision: makeDecisionMock
}));

vi.mock("../src/agent/toolExecutor", () => ({
  executeTool: executeToolMock
}));

vi.mock("../src/agent/errorRecovery", () => ({
  analyzeFailure: analyzeFailureMock
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Agent Loop", () => {

  it("executes the selected tool and updates context", async () => {

    analyzeFailureMock.mockReturnValue({
      hasError: false,
      nextAction: "none",
      recommendedTool: "none"
    });

    makeDecisionMock
      .mockReturnValueOnce({
        decision: "scan",
        reasoning: "Scan the project first.",
        nextAction: "scan project",
        tool: "projectScanner"
      })
      .mockReturnValueOnce({
        decision: "report",
        reasoning: "Project scan completed.",
        nextAction: "generate report",
        tool: "report"
      });

    executeToolMock
      .mockResolvedValueOnce(
        JSON.stringify([
          "src/agent/agent.ts",
          "package.json"
        ])
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          task: "Scan project",
          discoveredFiles: [
            "src/agent/agent.ts",
            "package.json"
          ]
        })
      );

    const { runAgentLoop } =
      await import("../src/agent/agentLoop.js");

    const context = createAgentContext(
      "Scan project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    const result =
      await runAgentLoop(context);

    expect(executeToolMock).toHaveBeenCalledTimes(2);

    expect(context.toolHistory).toEqual([
      "projectScanner",
      "report"
    ]);

    expect(context.selectedTools).toEqual([
      "projectScanner",
      "report"
    ]);

    expect(context.discoveredFiles).toEqual([
      "src/agent/agent.ts",
      "package.json"
    ]);

    expect(result).toContain(
      "src/agent/agent.ts"
    );
  });


  it("stops after maximum retry attempts when tests keep failing", async () => {

    makeDecisionMock.mockReturnValue({
      decision: "test",
      reasoning:
        "Run tests to verify the changes.",
      nextAction: "run tests",
      tool: "testRunner"
    });

    const failedTestResult =
      JSON.stringify({
        success: false,
        command: "npm test",
        exitCode: 1,
        stdout: "Test failed",
        stderr: "AssertionError"
      });

    executeToolMock.mockImplementation(
      async (
        tool,
        projectPath,
        targetFile,
        context
      ) => {

        if (
          tool === "testRunner" &&
          context
        ) {
          context.testResults.push(
            failedTestResult
          );
        }

        return failedTestResult;
      }
    );

    analyzeFailureMock.mockReturnValue({
      hasError: true,
      errorMessage: failedTestResult,
      nextAction:
        "Investigate the test failure and identify the source of the problem.",
      recommendedTool: "fileReader"
    });

    const { runAgentLoop } =
      await import("../src/agent/agentLoop.js");

    const context = createAgentContext(
      "Run tests and fix failures",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    const result =
      await runAgentLoop(context);

    expect(executeToolMock).toHaveBeenCalledTimes(3);

    expect(context.toolHistory).toEqual([
      "testRunner",
      "testRunner",
      "testRunner"
    ]);

    expect(context.testResults).toHaveLength(3);

    expect(result).toBe(
      "Agent stopped after reaching the maximum retry attempts."
    );
  });

});