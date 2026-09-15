import { describe, it, expect, vi } from "vitest";
import { createAgentContext } from "../src/agent/agentContext";

const makeDecisionMock = vi.fn();
const executeToolMock = vi.fn();

vi.mock("../src/agent/decisionEngine", () => ({
  makeDecision: makeDecisionMock
}));

vi.mock("../src/agent/toolExecutor", () => ({
  executeTool: executeToolMock
}));

vi.mock("../src/agent/errorRecovery", () => ({
  analyzeFailure: vi.fn(() => ({
    hasError: false,
    nextAction: "none",
    recommendedTool: "none"
  }))
}));

describe("Agent Loop", () => {
  it("executes the selected tool and updates context", async () => {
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

    expect(result).toContain("src/agent/agent.ts");
  });
});
