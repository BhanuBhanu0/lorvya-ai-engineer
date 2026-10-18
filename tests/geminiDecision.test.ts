import { describe, it, expect } from "vitest";
import { createDecisionFromGemini } from "../src/ai/geminiDecision";
import { createAgentContext } from "../src/agent/agentContext";

describe("Gemini Decision Processor", () => {
  it("converts SCAN_PROJECT into a project scanner decision", () => {
    const context = createAgentContext(
      "Analyze the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    const decision = createDecisionFromGemini(
      context,
      "SCAN_PROJECT\n\nThe project structure needs to be discovered."
    );

    expect(decision.tool).toBe("projectScanner");
  });

  it("converts ANALYZE_CODE into a code analyzer decision", () => {
    const context = createAgentContext(
      "Analyze the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push(
      "src/agent/agent.ts"
    );

    const decision = createDecisionFromGemini(
      context,
      "ANALYZE_CODE\n\nThe source code should be analyzed."
    );

    expect(decision.tool).toBe("codeAnalyzer");
    expect(decision.targetFile).toBe(
      "src/agent/agent.ts"
    );
  });

  it("converts RUN_TESTS into a test runner decision", () => {
    const context = createAgentContext(
      "Test the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    const decision = createDecisionFromGemini(
      context,
      "RUN_TESTS\n\nRun the project tests."
    );

    expect(decision.tool).toBe("testRunner");
  });

  it("uses a safe file-reader fallback for an unknown action", () => {
    const context = createAgentContext(
      "Analyze the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push(
      "package.json"
    );

    const decision = createDecisionFromGemini(
      context,
      "UNKNOWN_ACTION\n\nNo recognized action was provided."
    );

    expect(decision.tool).toBe("fileReader");
    expect(decision.targetFile).toBe(
      "package.json"
    );
  });

  it("recognizes FINISH even when the explanation mentions another action", () => {
    const context = createAgentContext(
      "Finish the task",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push("package.json");

    const decision = createDecisionFromGemini(
      context,
      "FINISH\n\nThe next step might otherwise be to read a file."
    );

    expect(decision.tool).toBe("report");
  });

  it("handles an empty Gemini response safely", () => {
    const context = createAgentContext(
      "Analyze the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    const decision = createDecisionFromGemini(context, "");

    expect(decision).toBeDefined();
    expect(decision.tool).toBeDefined();
  });
});
