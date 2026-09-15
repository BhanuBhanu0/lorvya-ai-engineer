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
  analyzeFailure: vi.fn()
}));

describe("Agent Loop - Failure Handling", () => {
  it("records a tool execution error and stops the loop", async () => {
    makeDecisionMock.mockReturnValue({
      decision: "scan",
      reasoning: "Scan the project.",
      nextAction: "scan project",
      tool: "projectScanner"
    });

    executeToolMock.mockRejectedValue(
      new Error("Scanner failed")
    );

    const { runAgentLoop } =
      await import("../src/agent/agentLoop.js");

    const context = createAgentContext(
      "Scan project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    const result =
      await runAgentLoop(context);

    expect(result).toBe(
      "Tool execution failed."
    );

    expect(
      context.testResults
    ).toContain(
      "Tool execution error: Scanner failed"
    );

    expect(
      context.toolHistory
    ).toEqual([]);

    expect(
      context.selectedTools
    ).toEqual([]);
  });
});
