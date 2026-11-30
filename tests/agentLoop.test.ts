import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach
} from "vitest";

import fs from "fs";
import path from "path";

import { createAgentContext } from "../src/agent/agentContext";

const makeDecisionMock = vi.fn();
const executeToolMock = vi.fn();
const analyzeFailureMock = vi.fn();
const askAIMock = vi.fn();

vi.mock("../src/agent/decisionEngine", () => ({
  makeDecision: makeDecisionMock
}));

vi.mock("../src/agent/toolExecutor", () => ({
  executeTool: executeToolMock
}));

vi.mock("../src/agent/errorRecovery", () => ({
  analyzeFailure: analyzeFailureMock
}));

vi.mock("../src/ai/modelManager", () => ({
  askAI: askAIMock
}));

const projectPath =
  "F:\\Chrome\\files\\AI-Software-Engineer";

const memoryPath = path.join(
  projectPath,
  ".agent-memory.json"
);

beforeEach(() => {
  vi.clearAllMocks();

  if (fs.existsSync(memoryPath)) {
    fs.unlinkSync(memoryPath);
  }

  askAIMock.mockResolvedValue(
    Array.from(
      { length: 20 },
      (_, index) => ({
        step: index + 1,
        description:
          `Autonomous analysis step ${index + 1}.`
      })
    )
  );
});

afterEach(() => {
  if (fs.existsSync(memoryPath)) {
    fs.unlinkSync(memoryPath);
  }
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
      projectPath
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
      projectPath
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


  it("uses Gemini when Gemini is explicitly selected", async () => {

    makeDecisionMock.mockReturnValue({
      decision: "report",
      reasoning: "Generate the final report.",
      nextAction: "generate report",
      tool: "report"
    });

    executeToolMock.mockResolvedValue(
      JSON.stringify({
        task: "Analyze the project",
        status: "completed"
      })
    );

    const { runAgentLoop } =
      await import("../src/agent/agentLoop.js");

    const context = createAgentContext(
      "Analyze the project",
      projectPath
    );

    await runAgentLoop(
      context,
      "gemini"
    );

    expect(askAIMock)
      .toHaveBeenCalledTimes(1);

    expect(askAIMock)
      .toHaveBeenCalledWith(
        "gemini",
        expect.objectContaining({
          goal: "Analyze the project"
        })
      );
  });


  it("applies a fix and verifies it with a successful test run", async () => {

    makeDecisionMock
      .mockReturnValueOnce({
        decision: "fix",
        reasoning: "Apply the recovery fix.",
        nextAction: "edit the failing test",
        tool: "fileEditor",
        targetFile: "tests/project.test.ts"
      })
      .mockReturnValueOnce({
        decision: "verify",
        reasoning: "Run tests to verify the fix.",
        nextAction: "run tests",
        tool: "testRunner"
      })
      .mockReturnValueOnce({
        decision: "report",
        reasoning: "Fix verified successfully.",
        nextAction: "generate report",
        tool: "report"
      });

    analyzeFailureMock.mockReturnValue({
      hasError: false,
      nextAction: "none",
      recommendedTool: "none"
    });

    executeToolMock
      .mockResolvedValueOnce(
        "File successfully written: tests/project.test.ts"
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          success: true,
          command: "npm test",
          exitCode: 0,
          stdout: "Tests passed",
          stderr: ""
        })
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          task: "Fix failing test",
          status: "completed"
        })
      );

    const { runAgentLoop } =
      await import("../src/agent/agentLoop.js");

    const context = createAgentContext(
      "Fix the failing test",
      projectPath
    );

    const result =
      await runAgentLoop(context);

    expect(executeToolMock)
      .toHaveBeenCalledTimes(3);

    expect(context.toolHistory).toEqual([
      "fileEditor",
      "testRunner",
      "report"
    ]);

    expect(context.completedPlanSteps.length)
      .toBeGreaterThan(0);

    expect(result).toContain(
      "completed"
    );
  });


  it("stops after the maximum autonomous step limit", async () => {

    makeDecisionMock.mockReturnValue({
      decision: "analyze",
      reasoning:
        "Continue analyzing the project.",
      nextAction: "continue analysis",
      tool: "codeAnalyzer"
    });

    executeToolMock.mockResolvedValue(
      "Analysis completed."
    );

    analyzeFailureMock.mockReturnValue({
      hasError: false,
      nextAction: "continue",
      recommendedTool: "codeAnalyzer"
    });

    const { runAgentLoop } =
      await import("../src/agent/agentLoop.js");

    const context = createAgentContext(
      "Analyze the project continuously",
      projectPath
    );

    const result =
      await runAgentLoop(context);

    expect(executeToolMock)
      .toHaveBeenCalledTimes(10);

    expect(result).toBe(
      "Agent reached the maximum number of steps (10) without completing the task."
    );

    expect(context.knownIssues).toContain(
      "Agent reached the maximum autonomous step limit."
    );
  });


  it("resumes at the first incomplete plan step when completion order is inconsistent", async () => {
    makeDecisionMock
      .mockReturnValueOnce({
        decision: "analyze",
        reasoning: "Resume the unfinished step.",
        nextAction: "analyze",
        tool: "codeAnalyzer"
      })
      .mockReturnValueOnce({
        decision: "report",
        reasoning: "Generate the report.",
        nextAction: "report",
        tool: "report"
      });

    executeToolMock
      .mockResolvedValueOnce("Analysis completed.")
      .mockResolvedValueOnce(
        JSON.stringify({
          task: "Test plan progression",
          status: "completed"
        })
      );

    analyzeFailureMock.mockReturnValue({
      hasError: false,
      nextAction: "none",
      recommendedTool: "none"
    });

    const { runAgentLoop } =
      await import("../src/agent/agentLoop.js");

    const context = createAgentContext(
      "Test plan progression",
      projectPath
    );

    context.analysisRequests = [
      "Step one",
      "Step two",
      "Step three",
      "Step four"
    ];
    context.completedPlanSteps = [1, 3];
    context.currentPlanStep = 3;

    await runAgentLoop(context);

    expect(context.decisionsMade[0]).toContain(
      "Plan step 2:"
    );
    expect(context.decisionsMade[1]).toContain(
      "Plan step 4:"
    );
    expect(context.completedPlanSteps).toEqual(
      expect.arrayContaining([1, 2, 3, 4])
    );
  });
});