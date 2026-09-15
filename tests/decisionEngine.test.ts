import { describe, it, expect } from "vitest";
import { makeDecision } from "../src/agent/decisionEngine";
import { createAgentContext } from "../src/agent/agentContext";

describe("Decision Engine - Error Recovery", () => {
  it("uses Error Recovery after a failed test run", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push(
      "tests/project.test.ts"
    );

    context.toolHistory.push(
      "projectScanner",
      "fileReader",
      "codeAnalyzer",
      "fileEditor"
    );

    context.currentFilePath =
      "tests/project.test.ts";

    context.testResults.push(
      JSON.stringify({
        success: false,
        command: "npm test",
        exitCode: 1,
        stdout:
          "tests/project.test.ts: 1 test failed",
        stderr: ""
      })
    );

    const decision = makeDecision(context);

    expect(decision.tool).toBe("fileReader");
    expect(decision.targetFile).toBe(
      "tests/project.test.ts"
    );
  });
});
