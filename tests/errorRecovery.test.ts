import { describe, it, expect } from "vitest";
import { analyzeFailure } from "../src/agent/errorRecovery";
import { createAgentContext } from "../src/agent/agentContext";

describe("Error Recovery", () => {
  it("detects a test failure", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.testResults.push(
      JSON.stringify({
        success: false,
        command: "npm test",
        exitCode: 1,
        stdout: "1 test failed",
        stderr: ""
      })
    );

    const result = analyzeFailure(context);

    expect(result.hasError).toBe(true);
    expect(result.recommendedTool).toBe("fileReader");
  });

  it("does not report an error when tests pass", () => {
    const context = createAgentContext(
      "Run the tests",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.testResults.push(
      JSON.stringify({
        success: true,
        command: "npm test",
        exitCode: 0,
        stdout: "10 tests passed",
        stderr: ""
      })
    );

    const result = analyzeFailure(context);

    expect(result.hasError).toBe(false);
    expect(result.recommendedTool).toBe("report");
  });

  it("does not treat the word error as a test failure when success is true", () => {
    const context = createAgentContext(
      "Run the tests",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.testResults.push(
      JSON.stringify({
        success: true,
        command: "npm test",
        exitCode: 0,
        stdout: "No error detected. All tests passed.",
        stderr: ""
      })
    );

    const result = analyzeFailure(context);

    expect(result.hasError).toBe(false);
    expect(result.recommendedTool).toBe("report");
  });
});
  it("detects an invalid test result", () => {
    const context = createAgentContext(
      "Investigate the test result",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.testResults.push(
      "invalid test result data"
    );

    const result = analyzeFailure(context);

    expect(result.hasError).toBe(true);
    expect(result.recommendedTool).toBe("fileReader");
    expect(result.nextAction).toBe(
      "Investigate the invalid test result."
    );
  });