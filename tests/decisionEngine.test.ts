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

describe("Decision Engine - Agent Memory", () => {
  it("uses known issues to continue investigating unresolved problems", () => {
    const context = createAgentContext(
      "Fix the failing test",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push(
      "src/agent/agentLoop.ts",
      "tests/agentLoop.test.ts"
    );

    context.toolHistory.push(
      "projectScanner"
    );

    context.knownIssues.push(
      "The agent loop still needs investigation."
    );

    const decision = makeDecision(context);

    expect(decision.tool).toBe("fileReader");
  });

  it("uses current observations when selecting the next plan action", () => {
    const context = createAgentContext(
      "Analyze the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push(
      "src/agent/agent.ts"
    );

    context.toolHistory.push(
      "projectScanner"
    );

    context.observations.push(
      "Project scanner discovered the project files."
    );

    const decision = makeDecision(context);

    expect(decision.tool).toBe("fileReader");
  });

  it("preserves decision history without changing normal planning", () => {
    const context = createAgentContext(
      "Analyze the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.decisionsMade.push(
      "Plan step 1: Inspect the project structure. -> projectScanner"
    );

    const decision = makeDecision(context);

    expect(decision.tool).toBe("projectScanner");
  });
});

describe("Decision Engine - Autonomous Verification", () => {
  it("chooses verification after analysis when no code change is required", () => {
    const context = createAgentContext(
      "Analyze the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push(
      "src/agent/agent.ts"
    );

    context.toolHistory.push(
      "projectScanner",
      "fileReader",
      "codeAnalyzer"
    );

    context.analysisRequests.push(
      "Analyze the project structure and code."
    );

    const decision = makeDecision(context);

    expect(decision.tool).toBe("testRunner");
  });
});

describe("Decision Engine - Autonomous Code Change", () => {
  it("chooses code editing when analysis is complete and a change is required", () => {
    const context = createAgentContext(
      "Fix the bug in the project",
      "F:\\Chrome\\files\\AI-Software-Engineer"
    );

    context.discoveredFiles.push(
      "src/agent/agent.ts"
    );

    context.toolHistory.push(
      "projectScanner",
      "fileReader",
      "codeAnalyzer"
    );

    context.analysisRequests.push(
      "Analyze the bug and determine the required code change."
    );

    context.currentFilePath =
      "src/agent/agent.ts";

    const decision = makeDecision(context);

    expect(decision.tool).toBe("fileEditor");
    expect(decision.targetFile).toBe(
      "src/agent/agent.ts"
    );
  });
});

describe("Decision Engine - Recovery Code Change", () => {
  it("chooses code editing after a failed test has already been investigated", () => {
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
      "codeAnalyzer"
    );

    context.currentFilePath =
      "tests/project.test.ts";

    context.currentFileContent =
      "const actualValue = 1;\nconst expectedValue = 2;";

    context.testResults.push(
      JSON.stringify({
        success: false,
        command: "npm test",
        exitCode: 1,
        stdout:
          "tests/project.test.ts: expected 2 to be 1",
        stderr: ""
      })
    );

    const decision = makeDecision(context);

    expect(decision.tool).toBe("fileEditor");
    expect(decision.targetFile).toBe(
      "tests/project.test.ts"
    );
  });
});
describe("Decision Engine - Recovery Verification", () => {
  it("chooses testRunner after a recovery fix has been applied", () => {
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

    context.currentFileContent =
      "const actualValue = 1;\nconst expectedValue = 1;";

    context.testResults.push(
      JSON.stringify({
        success: false,
        command: "npm test",
        exitCode: 1,
        stdout:
          "tests/project.test.ts: expected 2 to be 1",
        stderr: ""
      })
    );

    const decision = makeDecision(context);

    expect(decision.tool).toBe("testRunner");
  });
});